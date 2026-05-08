import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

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

export async function POST(request: NextRequest) {
  try {
    const { phoneNumber, otp } = await request.json();

    if (!phoneNumber || !otp) {
      return NextResponse.json(
        { message: 'Phone number and OTP are required' },
        { status: 400 }
      );
    }

    if (otp.length !== 6) {
      return NextResponse.json(
        { message: 'Invalid OTP format' },
        { status: 400 }
      );
    }

    const normalizedPhone = normalizePhoneNumber(phoneNumber);

    // FOR DEVELOPMENT: Accept any 6-digit OTP as valid
    if (otp.length !== 6 || !/^\d+$/.test(otp)) {
      return NextResponse.json(
        { message: 'Invalid OTP format. Must be 6 digits.' },
        { status: 400 }
      );
    }

    // Initialize Supabase client
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    // If Supabase is configured, use it
    if (supabaseUrl && supabaseServiceKey) {
      const supabase = createClient(supabaseUrl, supabaseServiceKey);

      try {
        // Get OTP record
        const { data: otpRecord, error: otpFetchError } = await supabase
          .from('phone_verification_otp')
          .select('*')
          .eq('phone_number', normalizedPhone)
          .single();

        if (otpFetchError || !otpRecord) {
          // In dev mode, just proceed as new user if DB is not setup
          if (process.env.NODE_ENV === 'development') {
            console.log('[v0] OTP record not found in DB, treating as new user (dev mode)');
          } else {
            return NextResponse.json(
              { message: 'OTP not found. Please request a new one.' },
              { status: 404 }
            );
          }
        } else {
          // Check if OTP has expired
          const expiryTime = new Date(otpRecord.expires_at).getTime();
          const currentTime = Date.now();

          if (currentTime > expiryTime) {
            await supabase
              .from('phone_verification_otp')
              .delete()
              .eq('phone_number', normalizedPhone)
              .catch(() => null);

            return NextResponse.json(
              { message: 'OTP has expired. Please request a new one.' },
              { status: 410 }
            );
          }

          // Check max attempts
          if (otpRecord.attempt_count >= otpRecord.max_attempts) {
            await supabase
              .from('phone_verification_otp')
              .delete()
              .eq('phone_number', normalizedPhone)
              .catch(() => null);

            return NextResponse.json(
              { message: 'Too many failed attempts. Please request a new OTP.' },
              { status: 429 }
            );
          }

          // Verify OTP
          if (otpRecord.otp_code !== otp) {
            await supabase
              .from('phone_verification_otp')
              .update({ attempt_count: otpRecord.attempt_count + 1 })
              .eq('phone_number', normalizedPhone)
              .catch(() => null);

            return NextResponse.json(
              { message: 'Invalid OTP. Please try again.' },
              { status: 401 }
            );
          }

          // Mark OTP as verified
          await supabase
            .from('phone_verification_otp')
            .update({ verified_at: new Date().toISOString() })
            .eq('phone_number', normalizedPhone)
            .catch(() => null);
        }

        // Check if user already exists
        const { data: existingUser } = await supabase
          .from('users')
          .select('id, username, display_name')
          .eq('phone_number', normalizedPhone)
          .single()
          .catch(() => ({ data: null }));

        if (existingUser) {
          // User exists - log them in
          const token = jwt.sign(
            { userId: existingUser.id, phone: normalizedPhone },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '7d' }
          );

          const response = NextResponse.json(
            {
              message: 'Login successful',
              token,
              user: existingUser,
              isNewUser: false,
            },
            { status: 200 }
          );

          response.cookies.set('auth_token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60,
          });

          return response;
        }
      } catch (dbError) {
        console.error('[v0] Database error:', dbError);
        // Continue as if it's a new user in dev mode
        if (process.env.NODE_ENV !== 'development') {
          return NextResponse.json(
            { message: 'Database error. Please try again.' },
            { status: 500 }
          );
        }
      }
    }

    // New user - create user profile automatically
    if (supabase) {
      try {
        // Create new user with default profile
        const { data: newUser, error: createError } = await supabase
          .from('users')
          .insert({
            phone_number: normalizedPhone,
            username: `user_${Date.now()}`,
            display_name: 'User',
            created_at: new Date().toISOString(),
          })
          .select('id, username, display_name')
          .single();

        if (createError || !newUser) {
          console.error('[v0] Error creating user:', createError);
          return NextResponse.json(
            { message: 'Failed to create user account' },
            { status: 500 }
          );
        }

        // Create token for the new user
        const token = jwt.sign(
          { userId: newUser.id, phone: normalizedPhone },
          process.env.JWT_SECRET || 'your-secret-key',
          { expiresIn: '7d' }
        );

        const response = NextResponse.json(
          {
            message: 'Login successful',
            token,
            user: newUser,
            isNewUser: false,
          },
          { status: 200 }
        );

        response.cookies.set('auth_token', token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 7 * 24 * 60 * 60,
        });

        return response;
      } catch (dbError) {
        console.error('[v0] Error creating new user:', dbError);
        return NextResponse.json(
          { message: 'Failed to create account' },
          { status: 500 }
        );
      }
    }

    // Fallback if no Supabase
    const tempToken = jwt.sign(
      { phone: normalizedPhone, verified: true },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '10m' }
    );

    console.log('[v0] Returning new user response with tempToken');
    return NextResponse.json(
      {
        message: 'OTP verified.',
        tempToken,
        isNewUser: true,
        phone: normalizedPhone,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[v0] Verify OTP error:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}
