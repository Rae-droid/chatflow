import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

// Normalize phone number to E.164 format
function normalizePhoneNumber(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `+1${cleaned}`;
  } else if (cleaned.length === 11 && cleaned.startsWith('1')) {
    return `+${cleaned}`;
  } else if (cleaned.length >= 10) {
    return `+${cleaned}`;
  }
  return phone;
}

// Generate 6-digit OTP
function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function POST(request: NextRequest) {
  try {
    const { phoneNumber } = await request.json();

    if (!phoneNumber) {
      return NextResponse.json(
        { message: 'Phone number is required' },
        { status: 400 }
      );
    }

    const normalizedPhone = normalizePhoneNumber(phoneNumber);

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

    // Check if an OTP exists for this number
    const { data: existingOtp } = await supabase
      .from('phone_verification_otp')
      .select('created_at')
      .eq('phone_number', normalizedPhone)
      .single();

    if (existingOtp) {
      // Check if we can resend (minimum 30 seconds between requests)
      const lastRequestTime = new Date(existingOtp.created_at).getTime();
      const timeSinceLastRequest = Date.now() - lastRequestTime;

      if (timeSinceLastRequest < 30 * 1000) {
        return NextResponse.json(
          { 
            message: 'Please wait before requesting another OTP',
            retryAfter: Math.ceil((30 * 1000 - timeSinceLastRequest) / 1000),
          },
          { status: 429 }
        );
      }
    }

    // Generate new OTP
    const otp = generateOTP();

    // Delete existing OTP and create new one
    await supabase
      .from('phone_verification_otp')
      .delete()
      .eq('phone_number', normalizedPhone);

    const { error: otpError } = await supabase
      .from('phone_verification_otp')
      .insert({
        phone_number: normalizedPhone,
        otp_code: otp,
        attempt_count: 0,
        created_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
      });

    if (otpError) {
      console.error('[v0] Error resending OTP:', otpError);
      return NextResponse.json(
        { message: 'Failed to resend OTP' },
        { status: 500 }
      );
    }

    // TODO: Send OTP via SMS/WhatsApp
    console.log(`[v0] Resent OTP for ${normalizedPhone}: ${otp}`);

    return NextResponse.json(
      {
        message: 'OTP resent successfully',
        // Remove this in production
        otp: process.env.NODE_ENV === 'development' ? otp : undefined,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[v0] Resend OTP error:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}
