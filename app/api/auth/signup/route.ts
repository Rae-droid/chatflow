import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';

export async function POST(request: NextRequest) {
  try {
    const { email, password, username, phoneNumber } = await request.json();

    // Validate input
    if (!email || !password || !username || !phoneNumber) {
      return NextResponse.json(
        { message: 'Email, password, username, and phone number are required' },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { message: 'Password must be at least 8 characters' },
        { status: 400 }
      );
    }

    // Initialize Supabase admin client
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('[v0] Missing Supabase credentials');
      return NextResponse.json(
        { message: 'Server configuration error' },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Check if user already exists
    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .or(`email.eq.${email},username.eq.${username}`)
      .single();

    if (existingUser) {
      return NextResponse.json(
        { message: 'Email or username already in use' },
        { status: 409 }
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user in our users table
    const { data: newUser, error: userError } = await supabase
      .from('users')
      .insert({
        email,
        username,
        phone_number: phoneNumber,
        avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
      })
      .select()
      .single();

    if (userError) {
      console.error('[v0] Error creating user:', userError);
      return NextResponse.json(
        { message: 'Failed to create user' },
        { status: 500 }
      );
    }

    // Store password hash in a separate table (passwords table)
    const { error: passwordError } = await supabase
      .from('user_passwords')
      .insert({
        user_id: newUser.id,
        password_hash: hashedPassword,
      });

    if (passwordError) {
      // Clean up user if password creation fails
      await supabase.from('users').delete().eq('id', newUser.id);
      console.error('[v0] Error storing password:', passwordError);
      return NextResponse.json(
        { message: 'Failed to create account' },
        { status: 500 }
      );
    }

    // Create session/JWT token
    const response = NextResponse.json(
      { message: 'Account created successfully', user: newUser },
      { status: 201 }
    );

    return response;
  } catch (error) {
    console.error('[v0] Signup error:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}
