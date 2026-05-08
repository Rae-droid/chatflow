#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');
const bcrypt = require('bcryptjs');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Error: Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Demo accounts to seed
const demoAccounts = [
  {
    index: 0,
    phone: '+15550101',
    username: 'alice_demo',
    displayName: 'Alice',
    avatar: '👩',
    bio: 'Testing the app',
  },
  {
    index: 1,
    phone: '+15550102',
    username: 'bob_demo',
    displayName: 'Bob',
    avatar: '👨',
    bio: 'Trying out Connect',
  },
  {
    index: 2,
    phone: '+15550103',
    username: 'charlie_demo',
    displayName: 'Charlie',
    avatar: '🧑',
    bio: 'Exploring the features',
  },
  {
    index: 3,
    phone: '+15550104',
    username: 'diana_demo',
    displayName: 'Diana',
    avatar: '👩‍🦰',
    bio: 'Testing conversations',
  },
  {
    index: 4,
    phone: '+15550105',
    username: 'eve_demo',
    displayName: 'Eve',
    avatar: '👩‍🦱',
    bio: 'Testing the app',
  },
  {
    index: 5,
    phone: '+15550106',
    username: 'frank_demo',
    displayName: 'Frank',
    avatar: '👨‍💼',
    bio: 'Demo user',
  },
  {
    index: 6,
    phone: '+15550107',
    username: 'grace_demo',
    displayName: 'Grace',
    avatar: '👩‍💻',
    bio: 'Testing messaging',
  },
  {
    index: 7,
    phone: '+15550108',
    username: 'henry_demo',
    displayName: 'Henry',
    avatar: '🧔',
    bio: 'Exploring features',
  },
  {
    index: 8,
    phone: '+15550109',
    username: 'iris_demo',
    displayName: 'Iris',
    avatar: '👩‍🚀',
    bio: 'Testing Connect',
  },
  {
    index: 9,
    phone: '+15550110',
    username: 'jack_demo',
    displayName: 'Jack',
    avatar: '🧑‍🎨',
    bio: 'Demo account',
  },
];

async function seedDemoAccounts() {
  console.log('Starting demo account seeding...');

  try {
    for (const account of demoAccounts) {
      try {
        // Hash the password (using phone as password for demo)
        const hashedPassword = await bcrypt.hash(account.phone, 10);

        // Create user in users table
        const { data: user, error: userError } = await supabase
          .from('users')
          .insert({
            email: `${account.username}@demo.local`,
            username: account.username,
            display_name: account.displayName,
            phone_number: account.phone,
            avatar_emoji: account.avatar,
            bio: account.bio,
            is_online: false,
            last_seen_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (userError) {
          // User might already exist, try to fetch it
          const { data: existingUser, error: fetchError } = await supabase
            .from('users')
            .select('*')
            .eq('username', account.username)
            .single();

          if (fetchError) {
            console.error(`Error seeding ${account.username}:`, userError);
            continue;
          }

          console.log(`User ${account.username} already exists, skipping...`);
          continue;
        }

        // Store password hash
        const { error: passwordError } = await supabase
          .from('user_passwords')
          .insert({
            user_id: user.id,
            password_hash: hashedPassword,
          });

        if (passwordError) {
          console.error(`Error storing password for ${account.username}:`, passwordError);
          continue;
        }

        // Add to demo_accounts table
        const { error: demoError } = await supabase
          .from('demo_accounts')
          .insert({
            user_id: user.id,
            phone_number: account.phone,
            username: account.username,
            display_name: account.displayName,
            avatar_emoji: account.avatar,
            bio: account.bio,
            demo_index: account.index,
          });

        if (demoError) {
          console.error(`Error adding ${account.username} to demo_accounts:`, demoError);
          continue;
        }

        console.log(`✓ Created demo account: ${account.displayName} (${account.phone})`);
      } catch (error) {
        console.error(`Error processing ${account.username}:`, error.message);
      }
    }

    console.log('\nDemo account seeding completed!');
    console.log('\nYou can now test with these accounts:');
    demoAccounts.forEach((acc) => {
      console.log(`  • ${acc.displayName}: Phone: ${acc.phone}`);
    });
  } catch (error) {
    console.error('Fatal error during seeding:', error);
    process.exit(1);
  }
}

seedDemoAccounts();
