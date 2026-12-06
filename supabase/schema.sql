-- Run this once in Supabase Dashboard -> SQL Editor
-- Creates the persistent JSONB state table used by the Nuxt 4 Server API on Cloudflare Workers

CREATE TABLE IF NOT EXISTS public.app_state (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Allow server API key (service_role or anon if RLS disabled) to read & write
ALTER TABLE public.app_state DISABLE ROW LEVEL SECURITY;
