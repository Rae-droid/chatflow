# Phone Authentication Setup Guide

## Quick Start

### 1. Database Setup

You have two options:

#### Option A: Manual Setup (Recommended for Supabase)
1. Go to your Supabase project SQL Editor
2. Copy and paste the SQL from `scripts/03-phone-auth.sql`
3. Execute the SQL

#### Option B: Automated Setup (Node.js)
```bash
npm run migrate:phone-auth
```

Add this to `package.json` scripts:
```json
{
  "scripts": {
    "migrate:phone-auth": "node scripts/run-migrations.js"
  }
}
```

### 2. Verify Installation

Test the phone authentication endpoints:

```bash
# Test Send OTP
curl -X POST http://localhost:3000/api/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber": "5551234567"}'

# Response (development):
# {
#   "message": "OTP sent successfully",
#   "otp": "123456"
# }
```

### 3. Test the UI

1. Navigate to `http://localhost:3000`
2. Click "Phone Sign Up"
3. Enter your phone number (any format works: `5551234567`, `(555) 123-4567`, `+1 (555) 123-4567`)
4. Check your browser console for the OTP (development mode only)
5. Enter the OTP
6. Fill in display name and username
7. Account created! 🎉

## Features Included

✅ Phone number sign up with OTP verification
✅ Phone number login
✅ WhatsApp-style 2-step authentication (phone → OTP → profile)
✅ Automatic phone number formatting
✅ 6-digit OTP input component with auto-focus
✅ Rate limiting (3 requests per 15 minutes)
✅ OTP expiration (5 minutes)
✅ Attempt limiting (3 tries per OTP)
✅ Resend OTP with cooldown (30 seconds)
✅ JWT token authentication
✅ HTTP-only secure cookies
✅ E.164 phone number normalization
✅ Auto-generated avatars

## Testing Locally

In development mode, the OTP is returned in the API response and logged to console:

1. When you request an OTP, check your browser console
2. Look for: `[v0] OTP for +1234567890: 123456`
3. Copy the 6-digit code and paste into the OTP input

## Environment Setup

Make sure you have these variables in your `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
JWT_SECRET=your_jwt_secret_key (optional, uses default if not set)
```

## SMS Integration (Production)

For production, integrate with an SMS provider:

### Twilio Example
1. Install Twilio: `npm install twilio`
2. Add to environment:
   ```
   TWILIO_ACCOUNT_SID=your_account_sid
   TWILIO_AUTH_TOKEN=your_auth_token
   TWILIO_PHONE_NUMBER=your_twilio_number
   ```
3. Update `/api/auth/send-otp/route.ts`:
   ```typescript
   import twilio from 'twilio';
   
   const client = twilio(
     process.env.TWILIO_ACCOUNT_SID,
     process.env.TWILIO_AUTH_TOKEN
   );
   
   await client.messages.create({
     body: `Your verification code is: ${otp}`,
     from: process.env.TWILIO_PHONE_NUMBER,
     to: normalizedPhone,
   });
   ```

## File Overview

| File | Purpose |
|------|---------|
| `app/auth/phone-signup/page.tsx` | Phone signup UI (3-step flow) |
| `app/auth/phone-login/page.tsx` | Phone login UI |
| `components/auth/phone-input.tsx` | Phone number input component |
| `components/auth/otp-input.tsx` | OTP input component (6 fields) |
| `app/api/auth/send-otp/route.ts` | Generate and send OTP |
| `app/api/auth/verify-otp/route.ts` | Verify OTP and create/login user |
| `app/api/auth/resend-otp/route.ts` | Resend OTP with rate limiting |
| `app/api/auth/complete-phone-signup/route.ts` | Complete profile creation |
| `lib/phone-utils.ts` | Phone formatting and validation utilities |
| `scripts/03-phone-auth.sql` | Database schema migration |
| `docs/PHONE_AUTH.md` | Complete documentation |

## Common Issues & Solutions

### Issue: OTP Not Showing
**Solution:** 
- Check browser console (F12 → Console tab)
- Make sure you're in development mode
- Restart dev server

### Issue: "Too many OTP requests"
**Solution:**
- Wait 15 minutes for rate limit to reset
- Or change phone number for testing

### Issue: "Username already taken"
**Solution:**
- Username must be unique
- Choose a different username

### Issue: Database tables not created
**Solution:**
1. Go to Supabase dashboard
2. Navigate to SQL Editor
3. Paste content from `scripts/03-phone-auth.sql`
4. Click "Run"

## Next Steps

1. ✅ Database migration: `scripts/03-phone-auth.sql`
2. ✅ API endpoints: `/api/auth/*`
3. ✅ UI components: `/components/auth/*`
4. ✅ Pages: `/auth/phone-signup` and `/auth/phone-login`
5. 🔄 **TODO:** Configure SMS provider (Twilio, Firebase, AWS SNS)
6. 🔄 **TODO:** Update OTP sending logic in `/api/auth/send-otp/route.ts`
7. 🔄 **TODO:** Add phone number to user profile UI
8. 🔄 **TODO:** Add profile picture upload

## Support

For detailed API documentation, see `docs/PHONE_AUTH.md`

Happy authenticating! 📱✨
