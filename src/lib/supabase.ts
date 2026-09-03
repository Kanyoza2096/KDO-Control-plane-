// src/lib/supabase.ts
// Lightweight Supabase client using REST API

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://kfgutijhrywnxpsjjacd.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

// Simple auth using Supabase REST API
export const supabase = {
  auth: {
    signInWithPassword: async (email: string, password: string) => {
      if (!isSupabaseConfigured) {
        return { data: null, error: new Error('Supabase not configured') };
      }

      try {
        const response = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': supabaseAnonKey,
          },
          body: JSON.stringify({ email, password }),
        });

        const data = await response.json();

        if (!response.ok) {
          return { data: null, error: new Error(data.error_description || data.msg || 'Login failed') };
        }

        return {
          data: {
            session: {
              access_token: data.access_token,
              refresh_token: data.refresh_token,
              user: data.user,
            },
          },
          error: null,
        };
      } catch (error) {
        return { data: null, error };
      }
    },

    signOut: async () => {
      // Clear local session
      return { error: null };
    },

    getUser: async () => {
      return { data: { user: null }, error: null };
    },

    getSession: async () => {
      return { data: { session: null }, error: null };
    },

    onAuthStateChange: () => ({
      data: {
        subscription: {
          unsubscribe: () => {},
        },
      },
    }),
  },

  from: (table: string) => ({
    select: (columns: string = '*') => ({
      eq: (column: string, value: any) => ({
        single: async () => {
          const response = await fetch(`${supabaseUrl}/rest/v1/${table}?select=${columns}&${column}=eq.${value}`, {
            headers: {
              'apikey': supabaseAnonKey,
              'Authorization': `Bearer ${supabaseAnonKey}`,
            },
          });
          const data = await response.json();
          return { data: data[0] || null, error: null };
        },
      }),
      order: (column: string) => ({
        limit: async (limit: number) => {
          const response = await fetch(`${supabaseUrl}/rest/v1/${table}?select=${columns}&order=${column}&limit=${limit}`, {
            headers: {
              'apikey': supabaseAnonKey,
              'Authorization': `Bearer ${supabaseAnonKey}`,
            },
          });
          const data = await response.json();
          return { data, error: null };
        },
      }),
    }),
  }),
};

export default supabase;
