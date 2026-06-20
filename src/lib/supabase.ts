import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://jqzelbanmcxkuevcvjhx.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpxemVsYmFubWN4a3VldmN2amh4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE4MDIwMTEsImV4cCI6MjA5NzM3ODAxMX0.3LHP0o1ZsDhVpvpETSvTFKjZ2tyX_vfDHwb7eJwt3Fs';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
