import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

function getEncryptionKey() {
  const encoded = Deno.env.get("WHATSAPP_TOKEN_ENCRYPTION_KEY");
  if (!encoded) throw new Error("WhatsApp encryption is not configured.");

  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(atob(encoded), (character) =>
      character.charCodeAt(0)
    );
  } catch {
    throw new Error("WhatsApp encryption key must be base64 encoded.");
  }

  if (bytes.length !== 32) {
    throw new Error("WhatsApp encryption key must decode to 32 bytes.");
  }

  return crypto.subtle.importKey("raw", bytes, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}

async function encryptToken(token: string) {
  const key = await getEncryptionKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await key,
    new TextEncoder().encode(token),
  );
  const toBase64 = (bytes: Uint8Array) =>
    btoa(String.fromCharCode(...bytes));

  return `v1:${toBase64(iv)}:${toBase64(new Uint8Array(ciphertext))}`;
}

async function verifyTwilioCredentials(accountSid: string, authToken: string) {
  const authorization = btoa(`${accountSid}:${authToken}`);
  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${accountSid}.json`,
    {
      headers: { Authorization: `Basic ${authorization}` },
      signal: AbortSignal.timeout(10000),
    },
  );

  if (response.status === 401 || response.status === 403) {
    return false;
  }

  if (!response.ok) {
    console.error("Twilio credential check failed:", response.status);
    throw new Error("Twilio could not verify this account right now.");
  }

  const account = await response.json();
  return account.sid === accountSid && account.status === "active";
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return jsonResponse({ error: "Authentication required." }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
    console.error("Supabase connection settings are missing.");
    return jsonResponse({ error: "WhatsApp connection service is unavailable." }, 500);
  }

  const accessToken = authHeader.slice("Bearer ".length).trim();
  const authClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } =
    await authClient.auth.getUser(accessToken);

  if (authError || !authData.user) {
    return jsonResponse({ error: "Your session is invalid or expired." }, 401);
  }

  const contentLength = Number(req.headers.get("content-length") || 0);
  if (contentLength > 4096) {
    return jsonResponse({ error: "Request body is too large." }, 413);
  }

  let body: Record<string, unknown>;
  try {
    const rawBody = await req.text();
    if (rawBody.length > 4096) {
      return jsonResponse({ error: "Request body is too large." }, 413);
    }
    const parsed: unknown = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return jsonResponse({ error: "Invalid request body." }, 400);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: "Invalid JSON request body." }, 400);
  }

  const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (body.action === "get") {
    const { data, error } = await serviceClient
      .from("whatsapp_connections")
      .select("twilio_account_sid, phone_number, enabled, created_at")
      .eq("user_id", authData.user.id)
      .maybeSingle();

    if (error) {
      console.error("WhatsApp connection lookup failed:", error.message);
      return jsonResponse({ error: "Could not load the WhatsApp connection." }, 500);
    }

    return jsonResponse({ connection: data });
  }

  if (body.action === "disconnect") {
    const { error } = await serviceClient
      .from("whatsapp_connections")
      .delete()
      .eq("user_id", authData.user.id);

    if (error) {
      console.error("WhatsApp disconnect failed:", error.message);
      return jsonResponse({ error: "Could not disconnect WhatsApp." }, 500);
    }

    return jsonResponse({ connection: null });
  }

  if (body.action !== "save") {
    return jsonResponse({ error: "Unsupported connection action." }, 400);
  }

  const accountSid =
    typeof body.accountSid === "string" ? body.accountSid.trim() : "";
  const authToken =
    typeof body.authToken === "string" ? body.authToken.trim() : "";
  const phoneInput =
    typeof body.phoneNumber === "string" ? body.phoneNumber.trim() : "";
  const phoneNumber = phoneInput.replace(/^whatsapp:/i, "");

  if (!/^AC[a-fA-F0-9]{32}$/.test(accountSid)) {
    return jsonResponse({ error: "Enter a valid Twilio Account SID." }, 400);
  }
  if (authToken.length < 20 || authToken.length > 200) {
    return jsonResponse({ error: "Enter a valid Twilio Auth Token." }, 400);
  }
  if (!/^\+[1-9]\d{7,14}$/.test(phoneNumber)) {
    return jsonResponse({
      error: "Enter the WhatsApp-enabled Twilio number in E.164 format, including + and country code.",
    }, 400);
  }

  try {
    if (!await verifyTwilioCredentials(accountSid, authToken)) {
      return jsonResponse({
        error: "Twilio rejected these credentials or the account is not active.",
      }, 400);
    }

    const encryptedToken = await encryptToken(authToken);
    const { error } = await serviceClient
      .from("whatsapp_connections")
      .upsert(
        {
          user_id: authData.user.id,
          twilio_account_sid: accountSid,
          phone_number: phoneNumber,
          auth_token_encrypted: encryptedToken,
          enabled: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );

    if (error) {
      if (error.code === "23505") {
        return jsonResponse({
          error: "This WhatsApp number is already connected to another account.",
        }, 409);
      }
      console.error("WhatsApp connection save failed:", error.message);
      return jsonResponse({ error: "Could not save the WhatsApp connection." }, 500);
    }

    return jsonResponse({
      connection: {
        twilio_account_sid: accountSid,
        phone_number: phoneNumber,
        enabled: true,
      },
    });
  } catch (error) {
    console.error(
      "WhatsApp connection setup failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return jsonResponse({
      error: error instanceof Error
        ? error.message
        : "Could not connect the Twilio account.",
    }, 500);
  }
});
