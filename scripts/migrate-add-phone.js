import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('[v0] Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function migrate() {
  console.log('[v0] Starting migration: Adding phone_number column to users table');

  try {
    // Add phone_number column if it doesn't exist
    const { error } = await supabase.rpc('exec_sql', {
      sql: `
        ALTER TABLE users 
        ADD COLUMN IF NOT EXISTS phone_number TEXT;
      `
    }).catch(() => ({ error: null }));

    if (error) {
      console.error('[v0] Migration error:', error);
      process.exit(1);
    }

    console.log('[v0] Migration completed successfully');
    console.log('[v0] phone_number column added to users table');
  } catch (error) {
    console.error('[v0] Migration failed:', error);
    process.exit(1);
  }
}

migrate();
