import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Supabase is used only for establishing the human identity.
 * All Command Center data access and commands remain Gateway-only.
 */
let client: SupabaseClient | null = null;
let gatewayCredential: string | null = null;

export interface IdentityProviderConfigStatus {
  configured: boolean;
  missing: string[];
  problem: string | null;
}

function isPlaceholder(value: string): boolean {
  return /your-project|your-public-anon-key|placeholder|replace[-_ ]?me|changeme|example\.com/i.test(value);
}

/**
 * Vite embeds VITE_* values at build time. This status is intentionally safe to
 * display: it names missing variables but never returns or logs the public key.
 */
export function getIdentityProviderConfigStatus(): IdentityProviderConfigStatus {
  const url = (import.meta.env.VITE_SUPABASE_URL || '').trim();
  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
  const missing: string[] = [];
  if (!url || isPlaceholder(url)) missing.push('VITE_SUPABASE_URL');
  if (!anonKey || isPlaceholder(anonKey)) missing.push('VITE_SUPABASE_ANON_KEY');

  if (missing.length) {
    return {
      configured: false,
      missing,
      problem: `Identity provider configuration is incomplete. Set ${missing.join(' and ')} in the frontend build environment, then rebuild and redeploy the frontend. Use only the project's public anon/publishable key, never a service-role key.`,
    };
  }

  try {
    const parsed = new URL(url);
    if (!['https:', 'http:'].includes(parsed.protocol)) throw new Error('unsupported protocol');
    if (parsed.username || parsed.password) throw new Error('credentials in URL');
  } catch {
    return {
      configured: false,
      missing: [],
      problem: 'VITE_SUPABASE_URL is not a valid HTTP(S) identity-provider URL. Correct the frontend build variable and rebuild/redeploy.',
    };
  }

  return { configured: true, missing: [], problem: null };
}

export function getSupabaseClient(): SupabaseClient {
  const url = (import.meta.env.VITE_SUPABASE_URL || '').trim();
  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
  const status = getIdentityProviderConfigStatus();
  if (!status.configured || !url || !anonKey) {
    throw new Error(status.problem || 'Identity provider configuration is invalid');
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
