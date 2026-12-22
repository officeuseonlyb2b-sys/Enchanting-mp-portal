import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseBrowserUrl, getSupabaseClientBoundary } from './supabaseClient';

/** Separate, browser-safe auth client. Never uses a service-role key. */
let agentClient: SupabaseClient | undefined;

export function getPortalAgentAuthClient(): SupabaseClient | undefined {
  if (agentClient) return agentClient;
  const boundary = getSupabaseClientBoundary();
  const url = getSupabaseBrowserUrl();
  if (!boundary || !url) return undefined;
  agentClient = createClient(url, boundary.publishableKey, {
    auth: {
      storageKey: 'enchanting-mp-portal-agent-auth-v1',
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
    global: { headers: { 'X-Client-Info': 'enchanting-agent-portal/1.0' } },
  });
  return agentClient;
}

/** The server-side portal_b2b_agents.active check is the sole approval authority. */
export async function verifyAgentApproval(client: SupabaseClient): Promise<boolean> {
  const { data: sessionData } = await client.auth.getSession();
  if (!sessionData.session?.access_token) return false;
  try {
    const { data, error } = await client.functions.invoke('portal-price-options', {
      body: { action: 'verify-agent' },
    });
    return !error && data?.approved === true;
  } catch {
    return false;
  }
}
