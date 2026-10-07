import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Supabase is used only for establishing the human identity.
 * All Command Center data access and commands remain Gateway-only.
 */
let client: SupabaseClient | null = null;
let gatewayCredential: string | null = null;

export function getSupabaseClient(): SupabaseClient {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (!url || !anonKey) {
    throw new Error('Command Center identity provider is not configured');
  }
  if (!client) client = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return client;
}

export async function signInForGateway(email: string, password: string): Promise<string> {
  const { data, error } = await getSupabaseClient().auth.signInWithPassword({ email, password });
  if (error || !data.session?.access_token) throw new Error(error?.message || 'Authentication failed');
  gatewayCredential = data.session.access_token;
  return gatewayCredential;
}

export function getGatewayCredential(): string {
  if (!gatewayCredential) throw new Error('Identity session is not available; please sign in again');
  return gatewayCredential;
}

export function clearGatewayCredential(): void {
  gatewayCredential = null;
}
