import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://ylbtvaexkgdomserxyop.supabase.co';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlsYnR2YWV4a2dkb21zZXJ4eW9wIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU5ODQ2MDcsImV4cCI6MjEwMTU2MDYwN30.kgwIEYDFIScyxmab4qibQO1DpQlS4EvfPmZXZQXoXEo';

// Always returns true since credentials are embedded
export const isSupabaseConfigured = () => true;

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});
