import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

export async function POST(request: NextRequest) {
  try {
    const { phoneNumber, displayName, username, tempToken } = await request.json();

    if (!phoneNumber || !displayName || !username || !tempToken) {
      return NextResponse.json(
        { message: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Verify temp token
    let decoded;
    try {
      decoded = jwt.verify(
        tempToken,
        process.env.JWT_SECRET || 'your-secret-key'
      ) as any;
    } catch (err) {
      return NextResponse.json(
        { message: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    if (!decoded.verified || decoded.phone !== phoneNumber) {
      return NextResponse.json(
        { message: 'Token verification failed' },
        { status: 401 }
      );
    }

    // Initialize Supabase client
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

    // Check if username already exists
    const { data: existingUsername } = await supabase
      .from('users')
      .select('id')
      .eq('username', username)
      .single();

    if (existingUsername) {
      return NextResponse.json(
        { message: 'Username already taken' },
        { status: 409 }
      );
    }

    // Create new user
    const userId = crypto.randomUUID();
    const { data: newUser, error: userError } = await supabase
      .from('users')
      .insert({
        id: userId,
        phone_number: phoneNumber,
        username,
        display_name: displayName,
        avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
        status: 'online',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (userError) {
      console.error('[v0] Error creating user:', userError);
      // Check if it's a unique constraint error
      if (userError.message.includes('duplicate')) {
        return NextResponse.json(
          { message: 'Phone number or username already registered' },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { message: 'Failed to create account' },
        { status: 500 }
      );
    }

    // Create JWT token
    const authToken = jwt.sign(
      { userId: newUser.id, phone: phoneNumber },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );

    // Clean up OTP record
    await supabase
      .from('phone_verification_otp')
      .delete()
      .eq('phone_number', phoneNumber);

    const response = NextResponse.json(
      {
        message: 'Account created successfully',
        token: authToken,
        user: newUser,
      },
      { status: 201 }
    );

    // Set auth cookie
    response.cookies.set('auth_token', authToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;
  } catch (error) {
    console.error('[v0] Complete phone signup error:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}
