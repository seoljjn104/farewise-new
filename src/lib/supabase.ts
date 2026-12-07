import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

// When env vars are missing (local/demo mode), use a harmless placeholder client
// so the app can still render. Auth/data calls are guarded by isSupabaseConfigured.
export const supabase = createClient(
  supabaseUrl || "https://placeholder.supabase.co",
  supabaseAnonKey || "placeholder-anon-key",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
);

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; name: string | null; email: string | null; created_at: string };
        Insert: { id: string; name?: string | null; email?: string | null };
        Update: { name?: string | null; email?: string | null };
      };
      trips: {
        Row: {
          id: string; user_id: string; created_at: string; origin: string; destination: string;
          distance_km: number; vehicle_type: string; passenger_type: string; fare: number;
          amount_paid: number; route_code: string | null; route_name: string | null;
        };
        Insert: {
          id: string; user_id: string; origin: string; destination: string; distance_km: number;
          vehicle_type: string; passenger_type: string; fare: number; amount_paid: number;
          route_code?: string | null; route_name?: string | null;
        };
        Update: Partial<
          { origin: string; destination: string; distance_km: number; vehicle_type: string;
            passenger_type: string; fare: number; amount_paid: number; route_code: string | null;
            route_name: string | null }
        >;
      };
      budgets: {
        Row: { id: string; user_id: string; period: string; amount: number; updated_at: string };
        Insert: { id: string; user_id: string; period: string; amount: number };
        Update: { period?: string; amount?: number };
      };
    };
  };
};
