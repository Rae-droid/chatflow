# Phone Auth Quick Reference

## 🎯 Entry Points

| Page | URL | Purpose |
|------|-----|---------|
| Landing | `/` | Choose signup method |
| Phone Signup | `/auth/phone-signup` | Create account with phone |
| Phone Login | `/auth/phone-login` | Login with phone |

## 📱 Phone Number Formats Accepted

All of these work:
```
5551234567              → +15551234567
(555) 123-4567          → +15551234567
+1 (555) 123-4567       → +15551234567
1-555-123-4567          → +15551234567
+15551234567            → +15551234567
```

## 🔐 OTP Details

| Property | Value |
|----------|-------|
| Length | 6 digits |
| Validity | 5 minutes |
| Max Attempts | 3 |
| Resend Cooldown | 30 seconds |

## 📊 API Summary

```
POST /api/auth/send-otp
├─ Input: { phoneNumber: string }
└─ Output: { message, otp? } // otp in dev only

POST /api/auth/verify-otp
├─ Input: { phoneNumber: string, otp: string }
└─ Output: 
    ├─ Existing: { message, token, user, isNewUser: false }
    └─ New: { message, tempToken, isNewUser: true, phone }

POST /api/auth/resend-otp
├─ Input: { phoneNumber: string }
└─ Output: { message, otp? }

POST /api/auth/complete-phone-signup
├─ Input: { phoneNumber, displayName, username, tempToken }
└─ Output: { message, token, user }
```

## 🔌 Components

```tsx
// Phone Input - Auto-formats as user types
<PhoneInput value={phone} onChange={setPhone} />

// OTP Input - 6 separate fields with smart navigation
<OtpInput value={otp} onChange={setOtp} length={6} />
```

## 💾 Database Tables

```sql
-- OTP Storage
phone_verification_otp
├─ id: UUID
├─ phone_number: VARCHAR(20) UNIQUE
├─ otp_code: VARCHAR(6)
├─ attempt_count: INTEGER
├─ created_at: TIMESTAMP
├─ expires_at: TIMESTAMP (NOW + 5m)
└─ verified_at: TIMESTAMP

-- Rate Limiting
rate_limit
├─ id: UUID
├─ phone_number: VARCHAR(20)
├─ action: VARCHAR(50) // send_otp, verify_otp
└─ created_at: TIMESTAMP

-- Users (Extended)
users
└─ phone_number: VARCHAR(20) UNIQUE (NEW)
```

## 🛠️ Setup Steps

1. **Apply Migration**
   ```sql
   -- Copy from scripts/03-phone-auth.sql
   -- Paste into Supabase SQL Editor
   -- Execute
   ```

2. **Test**
   ```javascript
   // Send OTP
   fetch('/api/auth/send-otp', {
     method: 'POST',
     body: JSON.stringify({ phoneNumber: '5551234567' })
   })
   
   // OTP appears in console!
   ```

3. **Use UI**
   ```
   http://localhost:3000 → Click "Phone Sign Up" → Follow flow
   ```

## 🔒 Security Features

| Feature | Details |
|---------|---------|
| OTP Expiry | 5 minutes |
| Attempt Limit | 3 tries |
| Rate Limit | 3/15min |
| Token Type | JWT HS256 |
| Token Expiry | 7 days |
| Cookie Security | HTTP-only, Secure, SameSite=Lax |
| Phone Format | E.164 (prevents duplicates) |

## 📝 Token Structure

```javascript
// Verified User (Login)
{
  token: "eyJhbGc...",
  user: { id, username, display_name },
  isNewUser: false
}

// New User (Signup)
{
  tempToken: "eyJhbGc...",
  phone: "+15551234567",
  isNewUser: true
}
```

## 🧪 Testing Commands

```bash
# Send OTP
curl -X POST http://localhost:3000/api/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber":"5551234567"}'

# Verify OTP (replace 123456 with actual OTP)
curl -X POST http://localhost:3000/api/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber":"5551234567","otp":"123456"}'

# Resend OTP
curl -X POST http://localhost:3000/api/auth/resend-otp \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber":"5551234567"}'
```

## 🔄 User Flows

### New User Signup
```
Phone # → Send OTP → Verify OTP → Create Profile → Dashboard
```

### Existing User Login
```
Phone # → Send OTP → Verify OTP → Dashboard
```

## 📁 Key Files

```
├── app/auth/
│   ├── phone-signup/page.tsx      ← 3-step signup
│   └── phone-login/page.tsx       ← 2-step login
├── app/api/auth/
│   ├── send-otp/route.ts          ← Generate OTP
│   ├── verify-otp/route.ts        ← Verify & login
│   ├── resend-otp/route.ts        ← Resend OTP
│   └── complete-phone-signup/...  ← Finish signup
├── components/auth/
│   ├── phone-input.tsx            ← Phone field
│   └── otp-input.tsx              ← OTP field
├── lib/
│   ├── phone-utils.ts             ← Phone formatting
│   └── auth-helpers.ts            ← Auth helpers
├── scripts/
│   └── 03-phone-auth.sql          ← DB schema
└── docs/
    └── PHONE_AUTH.md              ← Full docs
```

## ⚠️ Development vs Production

### Development
- OTP returned in API response
- OTP logged to console
- No SMS sent

### Production
- OTP NOT returned in API
- Integrate SMS provider (Twilio/Firebase/AWS)
- Real SMS sent to user

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| No OTP in console | Check dev tools (F12 → Console) |
| "Too many requests" | Wait 15 min or change phone |
| "Username taken" | Choose different username |
| Tables missing | Run migration: `scripts/03-phone-auth.sql` |
| Token invalid | User session expired, login again |

## 🚀 One-Line Summary

**WhatsApp-style phone auth: Phone # → 6-digit OTP → Signup/Login**

---

For detailed info, see:
- **Setup:** `PHONE_AUTH_SETUP.md`
- **Full Docs:** `docs/PHONE_AUTH.md`
- **Implementation:** `IMPLEMENTATION_SUMMARY.md`
