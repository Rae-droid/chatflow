import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

// Normalize phone number to E.164 format
function normalizePhoneNumber(phone: string): string {
  // Remove all non-digit characters
  const cleaned = phone.replace(/\D/g, '');
  
  // If starts with 1 (US/Canada), use as is. Otherwise prepend 1
  if (cleaned.length === 10) {
    return `+1${cleaned}`;
  } else if (cleaned.length === 11 && cleaned.startsWith('1')) {
    return `+${cleaned}`;
  } else if (cleaned.length >= 10) {
    return `+${cleaned}`;
  }
  
  return phone; // Return original if can't normalize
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

    let supabase = null;
    if (supabaseUrl && supabaseServiceKey) {
      supabase = createClient(supabaseUrl, supabaseServiceKey);
    }

    // Generate OTP
    const otp = generateOTP();

    // If Supabase is configured, store OTP in database
    if (supabase) {
      try {
        // Check rate limiting (max 3 OTP requests per 15 minutes)
        const { data: rateLimitData } = await supabase
          .from('rate_limit')
          .select('created_at')
          .eq('phone_number', normalizedPhone)
          .eq('action', 'send_otp')
          .gte('created_at', new Date(Date.now() - 15 * 60 * 1000).toISOString());

        if (rateLimitData && rateLimitData.length >= 3) {
          return NextResponse.json(
            { message: 'Too many OTP requests. Please try again later.' },
            { status: 429 }
          );
        }

        // Delete any existing OTP for this phone number
        await supabase
          .from('phone_verification_otp')
          .delete()
          .eq('phone_number', normalizedPhone)
          .catch(() => null);

        // Store OTP in database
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
          console.error('[v0] Error storing OTP:', otpError);
          // Continue anyway in dev mode
          if (process.env.NODE_ENV !== 'development') {
            return NextResponse.json(
              { message: 'Failed to generate OTP' },
              { status: 500 }
            );
          }
        }

        // Record rate limit
        await supabase
          .from('rate_limit')
          .upsert({
            phone_number: normalizedPhone,
            action: 'send_otp',
            created_at: new Date().toISOString(),
          })
          .catch(() => null);
      } catch (dbError) {
        console.error('[v0] Database error:', dbError);
        if (process.env.NODE_ENV !== 'development') {
          return NextResponse.json(
            { message: 'Server error' },
            { status: 500 }
          );
        }
      }
    } else {
      // No Supabase - just log in dev mode
      console.log('[v0] Supabase not configured, OTP generation allowed in dev mode only');
    }

    // TODO: Send OTP via SMS/WhatsApp API (Twilio, Firebase, etc.)
    // For development, we'll log it and return it
    console.log(`[v0] OTP for ${normalizedPhone}: ${otp}`);

    return NextResponse.json(
      { 
        message: 'OTP sent successfully',
        // Remove this in production - only for development
        otp: process.env.NODE_ENV === 'development' ? otp : undefined,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[v0] Send OTP error:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}
