import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  // Fail loud in development so misconfig is obvious; production must set these.
  throw new Error(
    "Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env and fill in your Supabase project values.",
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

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
