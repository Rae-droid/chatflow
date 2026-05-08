import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

let supabase: any;

const getSupabaseClient = () => {
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase environment variables');
  }
  if (!supabase) {
    supabase = createClient(supabaseUrl, supabaseServiceKey);
  }
  return supabase;
};

export async function POST(request: NextRequest) {
  try {
    const supabaseClient = getSupabaseClient();
    const { phone, countryCode } = await request.json();

    if (!phone || !countryCode) {
      return NextResponse.json(
        { error: 'Phone number and country code are required' },
        { status: 400 }
      );
    }

    const { data } = await supabaseClient
      .from('users')
      .select('id')
      .eq('phone', phone)
      .single();

    if (error && error.code !== 'PGRST116') {
      return NextResponse.json(
        { error: 'Failed to check phone number' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      exists: !!data,
    });
  } catch (error) {
    console.error('Check phone error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
