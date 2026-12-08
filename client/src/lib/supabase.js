import { createClient } from '@supabase/supabase-js';


// Set VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY in .env.local to use a local Supabase.
// Without them the app talks to the production project.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://ncoygncrxzrkubyshkyk.supabase.co';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5jb3lnbmNyeHpya3VieXNoa3lrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTU0NjI2NTAsImV4cCI6MjA3MTAzODY1MH0.q5xkMSKowhqOyJdkYM1H5gvuwIhkdkIYvDanbzGqlw4';

export const supabase = createClient(supabaseUrl, supabaseKey); 

