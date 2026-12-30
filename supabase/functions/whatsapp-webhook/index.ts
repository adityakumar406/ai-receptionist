import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import twilio from "npm:twilio@5.4.4";
import { generateWhatsAppReply } from "../_shared/whatsapp-ai.ts";

type Connection = {
  user_id: string;
  auth_token_encrypted: string;
};

function xmlResponse(content: string, status = 200) {
  return new Response(content, {
    status,
    headers: {
      "Content-Type": "text/xml; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function xmlEscape(value: string) {
  return value.replace(/[<>&'"]/g, (character) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    "'": "&apos;",
    '"': "&quot;",
  })[character]!);
}

async function decryptToken(encrypted: string) {
  const encodedKey = Deno.env.get("WHATSAPP_TOKEN_ENCRYPTION_KEY");
  if (!encodedKey) throw new Error("WhatsApp encryption is not configured.");

  const keyBytes = Uint8Array.from(atob(encodedKey), (character) =>
    character.charCodeAt(0)
  );
  if (keyBytes.length !== 32) throw new Error("Invalid WhatsApp encryption key.");

  const [version, encodedIv, encodedCiphertext] = encrypted.split(":");
  if (version !== "v1" || !encodedIv || !encodedCiphertext) {
    throw new Error("Stored WhatsApp credentials cannot be decrypted.");
  }

  const key = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    "AES-GCM",
    false,
    ["decrypt"],
  );
  const iv = Uint8Array.from(atob(encodedIv), (character) =>
    character.charCodeAt(0)
  );
  const ciphertext = Uint8Array.from(atob(encodedCiphertext), (character) =>
    character.charCodeAt(0)
  );
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    ciphertext,
  );

  return new TextDecoder().decode(plaintext);
}

function normalizeWhatsAppAddress(value: string) {
  const address = value.replace(/^whatsapp:/i, "");
  return /^\+[1-9]\d{7,14}$/.test(address) ? address : null;
}

function formParamsToRecord(form: URLSearchParams) {
  const params: Record<string, string | string[]> = {};
  for (const [key, value] of form.entries()) {
    const current = params[key];
    if (current === undefined) {
      params[key] = value;
    } else if (Array.isArray(current)) {
      current.push(value);
    } else {
      params[key] = [current, value];
    }
  }
  return params;
}

serve(async (req) => {
  if (req.method !== "POST") {
    return xmlResponse("<Response></Response>", 405);
  }

  const contentLength = Number(req.headers.get("content-length") || 0);
  if (contentLength > 65536) {
    return xmlResponse("<Response></Response>", 413);
  }

  const webhookUrl = Deno.env.get("TWILIO_WEBHOOK_URL");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!webhookUrl || !supabaseUrl || !serviceRoleKey) {
    console.error("WhatsApp webhook configuration is missing.");
    return xmlResponse("<Response></Response>", 500);
  }

  let form: URLSearchParams;
  try {
    const rawBody = await req.text();
    if (rawBody.length > 65536) {
      return xmlResponse("<Response></Response>", 413);
    }
    form = new URLSearchParams(rawBody);
  } catch {
    return xmlResponse("<Response></Response>", 400);
  }

  const from = form.get("From") || "";
  const to = form.get("To") || "";
  const senderPhone = normalizeWhatsAppAddress(from);
  const recipientPhone = normalizeWhatsAppAddress(to);
  const messageSid = form.get("MessageSid") || "";
  const message = form.get("Body") || "";

  if (!senderPhone || !recipientPhone || !/^SM[a-fA-F0-9]{32}$/.test(messageSid)) {
    return xmlResponse("<Response></Response>", 400);
  }
  if (message.length > 2000) {
    return xmlResponse("<Response></Response>", 413);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: connection, error: connectionError } = await supabase
    .from("whatsapp_connections")
    .select("user_id, auth_token_encrypted")
    .eq("phone_number", recipientPhone)
    .eq("enabled", true)
    .maybeSingle();

  if (connectionError) {
    console.error("WhatsApp connection lookup failed:", connectionError.message);
    return xmlResponse("<Response></Response>", 500);
  }
  if (!connection) return xmlResponse("<Response></Response>", 403);

  const signature = req.headers.get("X-Twilio-Signature") || "";
  if (!signature) return xmlResponse("<Response></Response>", 403);

  let authToken: string;
  try {
    authToken = await decryptToken(
      (connection as Connection).auth_token_encrypted,
    );
  } catch (error) {
    console.error(
      "WhatsApp credential decryption failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return xmlResponse("<Response></Response>", 500);
  }

  const validSignature = twilio.validateRequest(
    authToken,
    signature,
    webhookUrl,
    formParamsToRecord(form),
  );
  if (!validSignature) return xmlResponse("<Response></Response>", 403);

  let reply: string | null = null;
  if (message.trim()) {
    try {
      reply = await generateWhatsAppReply(
        supabase,
        (connection as Connection).user_id,
        senderPhone,
        message.trim(),
      );
    } catch (error) {
      console.error(
        "WhatsApp AI reply failed:",
        error instanceof Error ? error.message : "Unknown error",
      );
      return xmlResponse("<Response></Response>", 502);
    }
  }

  const senderName = (form.get("ProfileName") || senderPhone).slice(0, 150);
  const row = {
    user_id: (connection as Connection).user_id,
    sender_name: senderName,
    sender_phone: senderPhone,
    platform: "WhatsApp",
    message: message.trim() || "[Media message]",
    ai_reply: reply,
    intent: null,
    is_urgent: false,
    status: "unread",
    provider_message_sid: messageSid,
  };

  const { error: saveError } = await supabase
    .from("messages")
    .upsert(row, {
      onConflict: "provider_message_sid",
      ignoreDuplicates: true,
    });

  if (saveError) {
    console.error("WhatsApp message save failed:", saveError.message);
    return xmlResponse("<Response></Response>", 500);
  }

  const { data: savedMessage, error: loadError } = await supabase
    .from("messages")
    .select("user_id, ai_reply")
    .eq("provider_message_sid", messageSid)
    .maybeSingle();

  if (loadError || !savedMessage ||
    savedMessage.user_id !== (connection as Connection).user_id) {
    console.error("WhatsApp message confirmation failed:", loadError?.message);
    return xmlResponse("<Response></Response>", 500);
  }

  const savedReply = savedMessage.ai_reply;
  const twiml = savedReply
    ? `<Response><Message>${xmlEscape(savedReply)}</Message></Response>`
    : "<Response></Response>";

  return xmlResponse(twiml);
});
