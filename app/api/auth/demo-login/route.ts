import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { jwtSign } from '@/lib/auth/jwt';

// Demo accounts data (must match seed-demo-accounts.js)
const DEMO_ACCOUNTS = [
  { index: 0, phone: '+15550101' },
  { index: 1, phone: '+15550102' },
  { index: 2, phone: '+15550103' },
  { index: 3, phone: '+15550104' },
  { index: 4, phone: '+15550105' },
  { index: 5, phone: '+15550106' },
  { index: 6, phone: '+15550107' },
  { index: 7, phone: '+15550108' },
  { index: 8, phone: '+15550109' },
  { index: 9, phone: '+15550110' },
];

export async function POST(request: NextRequest) {
  try {
    // Check if demo mode is enabled
    const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
    if (!demoMode) {
      return NextResponse.json(
        { message: 'Demo login is not enabled' },
        { status: 403 }
      );
    }

    const { demoAccountIndex } = await request.json();

    // Validate index
    if (typeof demoAccountIndex !== 'number' || demoAccountIndex < 0 || demoAccountIndex >= DEMO_ACCOUNTS.length) {
      return NextResponse.json(
        { message: 'Invalid demo account index' },
        { status: 400 }
      );
    }

    const demoAccount = DEMO_ACCOUNTS[demoAccountIndex];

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

    // Find demo account by phone
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('phone_number', demoAccount.phone)
      .single();

    if (userError || !user) {
      console.error('[v0] Demo account not found:', demoAccount.phone);
      return NextResponse.json(
        { message: 'Demo account not found. Please seed demo accounts first.' },
        { status: 404 }
      );
    }

    // Verify this is actually a demo account
    const { data: demoAccountRecord, error: demoError } = await supabase
      .from('demo_accounts')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (demoError || !demoAccountRecord) {
      return NextResponse.json(
        { message: 'Account is not a demo account' },
        { status: 401 }
      );
    }

    // Create JWT token
    const token = jwtSign({
      userId: user.id,
      email: user.email,
      username: user.username,
    });

    // Update last seen
    await supabase
      .from('users')
      .update({ last_seen_at: new Date().toISOString(), is_online: true })
      .eq('id', user.id);

    const response = NextResponse.json(
      {
        message: 'Demo login successful',
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          display_name: user.display_name,
          phone_number: user.phone_number,
          avatar_emoji: user.avatar_emoji,
          bio: user.bio,
        },
        token,
        demoIndex: demoAccountIndex,
        isDemoUser: true,
      },
      { status: 200 }
    );

    // Set secure HTTP-only cookie
    response.cookies.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    // Set demo user flag in localStorage via response
    response.cookies.set('is_demo_user', 'true', {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (error) {
    console.error('[v0] Demo login error:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}
