import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://nujoywvljxblehxwoxwf.supabase.co';
// WARNING: In a production app, use environment variables.
// For this specific request, we are using the provided key.
const supabaseKey = 'sb_publishable_BCRq0ANk-NKqEQXF3HHlkg_m2fobJiT';

export const supabase = createClient(supabaseUrl, supabaseKey);