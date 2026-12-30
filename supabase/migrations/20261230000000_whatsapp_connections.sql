CREATE TABLE IF NOT EXISTS public.whatsapp_connections (
    user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
    twilio_account_sid text NOT NULL,
    phone_number text NOT NULL UNIQUE,
    auth_token_encrypted text NOT NULL,
    enabled boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.whatsapp_connections ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.whatsapp_connections FROM anon, authenticated;
GRANT ALL ON TABLE public.whatsapp_connections TO service_role;

ALTER TABLE public.messages
    ADD COLUMN IF NOT EXISTS provider_message_sid text;

CREATE UNIQUE INDEX IF NOT EXISTS messages_provider_message_sid_key
    ON public.messages (provider_message_sid);

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM pg_publication
        WHERE pubname = 'supabase_realtime'
    ) AND NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'messages'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
    END IF;
END;
$$;
