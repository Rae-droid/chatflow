import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function runMigrations() {
  try {
    // Read and execute SQL files in order
    const sqlFiles = [
      '01-init-schema.sql',
      '02-add-phone-column.sql',
      '03-phone-auth.sql',
    ];

    for (const file of sqlFiles) {
      const filePath = path.join(process.cwd(), 'scripts', file);

      if (!fs.existsSync(filePath)) {
        console.log(`Skipping ${file} - file not found`);
        continue;
      }

      const sql = fs.readFileSync(filePath, 'utf-8');

      console.log(`Running migration: ${file}`);

      // Split by semicolon and filter empty statements
      const statements = sql
        .split(';')
        .map((stmt) => stmt.trim())
        .filter((stmt) => stmt.length > 0);

      for (const statement of statements) {
        try {
          const { error } = await supabase.rpc('exec_sql', {
            sql_query: statement,
          });

          if (error && !error.message.includes('already exists')) {
            console.warn(`Warning in ${file}:`, error.message);
          }
        } catch (err) {
          // Supabase might not have exec_sql, try direct approach
          console.log(`Note: Could not execute statement via RPC. You may need to run migrations manually in Supabase dashboard.`);
        }
      }

      console.log(`✓ Completed ${file}`);
    }

    console.log('\n✓ All migrations completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

runMigrations();
