# WhatsApp-Style Phone Number Authentication

This document explains the phone number-based authentication system implemented in this chat application.

## Overview

The authentication system follows a WhatsApp-like flow where users can sign up and log in using only their phone number and a 6-digit OTP (One-Time Password).

## Authentication Flow

### Sign Up Flow

1. **Phone Number Entry**
   - User enters their phone number
   - Number is normalized to E.164 format (e.g., +1234567890)
   - Rate limiting: Max 3 OTP requests per 15 minutes

2. **OTP Verification**
   - 6-digit OTP is generated and sent
   - OTP valid for 5 minutes
   - User has 3 attempts to enter correct OTP
   - Can request resend after 30 seconds

3. **Profile Creation** (New Users Only)
   - Display name
   - Username (must be unique, 3+ characters)
   - Auto-generated avatar based on username

4. **Token Generation**
   - JWT token issued for session management
   - Token stored in HTTP-only cookie + localStorage
   - Token valid for 7 days

### Login Flow

1. **Phone Number Entry** → OTP Verification
2. **Direct Dashboard Access** (No profile setup for existing users)

## Database Schema

### Tables Created

#### `phone_verification_otp`
```sql
- id: UUID (Primary Key)
- phone_number: VARCHAR(20) (Unique)
- otp_code: VARCHAR(6)
- attempt_count: INTEGER
- max_attempts: INTEGER (default: 3)
- created_at: TIMESTAMP
- expires_at: TIMESTAMP (5 minutes from creation)
- verified_at: TIMESTAMP
```

#### `rate_limit`
```sql
- id: UUID (Primary Key)
- phone_number: VARCHAR(20)
- action: VARCHAR(50) (send_otp, verify_otp)
- created_at: TIMESTAMP
```

#### Users Table (Modified)
```sql
Added column:
- phone_number: VARCHAR(20) (Unique)
```

## API Endpoints

### 1. Send OTP
**POST** `/api/auth/send-otp`

```json
Request:
{
  "phoneNumber": "+1 (555) 123-4567"
}

Response (200):
{
  "message": "OTP sent successfully",
  "otp": "123456" // Only in development
}

Response (429):
{
  "message": "Too many OTP requests. Please try again later."
}
```

### 2. Verify OTP
**POST** `/api/auth/verify-otp`

```json
Request:
{
  "phoneNumber": "+1 (555) 123-4567",
  "otp": "123456"
}

Response (200) - Existing User:
{
  "message": "Login successful",
  "token": "eyJhbGc...",
  "user": {
    "id": "uuid",
    "username": "john_doe",
    "display_name": "John Doe"
  },
  "isNewUser": false
}

Response (200) - New User:
{
  "message": "OTP verified. Complete your profile to continue.",
  "tempToken": "eyJhbGc...",
  "isNewUser": true,
  "phone": "+1 (555) 123-4567"
}

Response (410):
{
  "message": "OTP has expired. Please request a new one."
}

Response (429):
{
  "message": "Too many failed attempts. Please request a new OTP."
}
```

### 3. Resend OTP
**POST** `/api/auth/resend-otp`

```json
Request:
{
  "phoneNumber": "+1 (555) 123-4567"
}

Response (200):
{
  "message": "OTP resent successfully",
  "otp": "123456" // Only in development
}

Response (429):
{
  "message": "Please wait before requesting another OTP",
  "retryAfter": 25 // seconds
}
```

### 4. Complete Phone Signup
**POST** `/api/auth/complete-phone-signup`

```json
Request:
{
  "phoneNumber": "+1 (555) 123-4567",
  "displayName": "John Doe",
  "username": "john_doe",
  "tempToken": "eyJhbGc..."
}

Response (201):
{
  "message": "Account created successfully",
  "token": "eyJhbGc...",
  "user": {
    "id": "uuid",
    "phone_number": "+1 (555) 123-4567",
    "username": "john_doe",
    "display_name": "John Doe",
    "avatar_url": "https://api.dicebear.com/7.x/avataaars/svg?seed=john_doe"
  }
}

Response (409):
{
  "message": "Phone number or username already registered"
}
```

## Frontend Components

### PhoneInput
Located at `components/auth/phone-input.tsx`

```tsx
<PhoneInput
  value={phone}
  onChange={setPhone}
  placeholder="+1 (555) 000-0000"
  disabled={loading}
/>
```

Features:
- Auto-formatting as user types
- Phone icon indicator
- Validates input to digits and +

### OtpInput
Located at `components/auth/otp-input.tsx`

```tsx
<OtpInput
  value={otp}
  onChange={setOtp}
  length={6}
  disabled={loading}
/>
```

Features:
- 6 separate input fields
- Auto-focus to next field
- Backspace navigation
- Paste support
- Arrow key navigation

## Security Features

1. **OTP Expiration**: 5 minutes
2. **Attempt Limiting**: 3 attempts per OTP
3. **Rate Limiting**: Max 3 OTP requests per 15 minutes per phone
4. **Resend Delay**: Minimum 30 seconds between resends
5. **Temp Token**: 10-minute expiration for profile creation
6. **JWT Tokens**: 7-day expiration with HS256 signing
7. **HTTP-Only Cookies**: Prevents XSS attacks
8. **Phone Normalization**: E.164 format prevents duplicate accounts

## SMS/WhatsApp Integration (TODO)

Currently, OTPs are logged to console in development mode. To integrate with real SMS/WhatsApp:

### Option 1: Twilio
```typescript
import twilio from 'twilio';

const client = twilio(accountSid, authToken);
await client.messages.create({
  body: `Your verification code is: ${otp}`,
  from: '+1234567890',
  to: phoneNumber,
});
```

### Option 2: Firebase
```typescript
import { FirebaseAuth } from 'firebase/auth';
await signInWithPhoneNumber(auth, phoneNumber, verifier);
```

### Option 3: AWS SNS
```typescript
import AWS from 'aws-sdk';
const sns = new AWS.SNS();
await sns.publish({
  Message: `Your code: ${otp}`,
  PhoneNumber: phoneNumber,
}).promise();
```

## Testing

### Manual Testing
1. Visit `/auth/phone-signup`
2. Enter any phone number format: `5551234567`, `(555) 123-4567`, `+1 (555) 123-4567`
3. Check browser console for generated OTP (development only)
4. Enter OTP and complete profile

### Automated Testing
```javascript
// Send OTP
const sendResponse = await fetch('/api/auth/send-otp', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ phoneNumber: '+15551234567' })
});

// Get OTP from response (development mode)
const { otp } = await sendResponse.json();

// Verify OTP
const verifyResponse = await fetch('/api/auth/verify-otp', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ phoneNumber: '+15551234567', otp })
});
```

## Environment Variables

No additional environment variables required beyond existing Supabase setup:
- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `JWT_SECRET` (for token signing, will use default if not set)

## Migration Instructions

1. The database schema is automatically created in `scripts/03-phone-auth.sql`
2. Tables are created with `IF NOT EXISTS` to be idempotent
3. Run migrations via Supabase SQL Editor or the Node.js script

## File Structure

```
app/
├── api/auth/
│   ├── send-otp/route.ts
│   ├── verify-otp/route.ts
│   ├── resend-otp/route.ts
│   └── complete-phone-signup/route.ts
├── auth/
│   ├── phone-signup/page.tsx
│   └── phone-login/page.tsx
components/
├── auth/
│   ├── phone-input.tsx
│   └── otp-input.tsx
lib/
└── phone-utils.ts
scripts/
└── 03-phone-auth.sql
docs/
└── PHONE_AUTH.md
```

## Troubleshooting

### OTP Not Received
- Check browser console (development mode) for OTP
- Verify rate limiting hasn't blocked requests
- Ensure phone number is formatted correctly

### "Too many attempts" Error
- Wait for new OTP request
- The previous OTP has expired (5 minutes)

### Username Already Taken
- Choose a different username
- Username must be unique across all users

### Token Expired
- Use token refresh endpoint
- Log in again to get new token

## Future Enhancements

1. SMS/WhatsApp integration for real OTP delivery
2. Phone number country-based formatting
3. International phone number support
4. Two-factor authentication
5. Account recovery via phone number
6. Multiple phone numbers per account
