# Phone Auth Deployment Checklist

## ✅ Pre-Launch Checklist

### Database
- [ ] Applied migration from `scripts/03-phone-auth.sql`
- [ ] Verified tables created: `phone_verification_otp`, `rate_limit`
- [ ] Verified `users.phone_number` column exists
- [ ] Tested database connections
- [ ] Set up backup strategy

### API Endpoints
- [ ] Tested `/api/auth/send-otp` endpoint
- [ ] Tested `/api/auth/verify-otp` endpoint  
- [ ] Tested `/api/auth/resend-otp` endpoint
- [ ] Tested `/api/auth/complete-phone-signup` endpoint
- [ ] Verified rate limiting works (>3 requests blocked)
- [ ] Verified OTP expiration (5 minutes)
- [ ] Verified attempt limiting (3 tries)

### Frontend Pages
- [ ] Tested `/auth/phone-signup` flow
- [ ] Tested `/auth/phone-login` flow
- [ ] Tested phone number formatting
- [ ] Tested OTP input (paste, keyboard, etc)
- [ ] Tested error messages
- [ ] Tested responsive design (mobile)
- [ ] Tested dark mode (if applicable)

### Security
- [ ] No OTP returned in API response (production)
- [ ] HTTP-only cookies enabled
- [ ] HTTPS enforced (production)
- [ ] JWT secrets configured
- [ ] Database RLS policies verified
- [ ] Phone numbers normalized to E.164

### Documentation
- [ ] Updated README with phone auth info
- [ ] Created PHONE_AUTH_SETUP.md
- [ ] Created docs/PHONE_AUTH.md
- [ ] Created PHONE_AUTH_QUICK_REF.md
- [ ] Created IMPLEMENTATION_SUMMARY.md
- [ ] Added inline code comments

## 📱 SMS Provider Setup

Choose one:

### ☐ Twilio
- [ ] Create Twilio account
- [ ] Get Account SID, Auth Token, Phone Number
- [ ] Add to environment variables:
  ```
  TWILIO_ACCOUNT_SID=...
  TWILIO_AUTH_TOKEN=...
  TWILIO_PHONE_NUMBER=...
  ```
- [ ] Install: `npm install twilio`
- [ ] Update `/api/auth/send-otp/route.ts`
- [ ] Test SMS delivery

### ☐ Firebase
- [ ] Create Firebase project
- [ ] Enable phone authentication
- [ ] Get service account key
- [ ] Add to environment variables
- [ ] Install: `npm install firebase-admin`
- [ ] Update `/api/auth/send-otp/route.ts`
- [ ] Test SMS delivery

### ☐ AWS SNS
- [ ] Create AWS account
- [ ] Set up SNS
- [ ] Get Access Key ID, Secret Access Key
- [ ] Add to environment variables:
  ```
  AWS_ACCESS_KEY_ID=...
  AWS_SECRET_ACCESS_KEY=...
  AWS_REGION=...
  ```
- [ ] Install: `npm install @aws-sdk/client-sns`
- [ ] Update `/api/auth/send-otp/route.ts`
- [ ] Test SMS delivery

## 🔍 Testing

### Functional Testing
- [ ] Signup with new phone number
- [ ] Login with existing phone number
- [ ] Verify phone number formatting works
- [ ] Verify OTP validation
- [ ] Verify rate limiting
- [ ] Verify resend functionality
- [ ] Verify profile creation

### Security Testing
- [ ] Attempt wrong OTP (should fail)
- [ ] Try 4 OTP attempts (should be blocked)
- [ ] Send OTP 4 times in 15 min (should be blocked)
- [ ] Try to use expired OTP (should fail)
- [ ] Verify tokens are in HTTP-only cookies
- [ ] Verify no sensitive data in localStorage

### Edge Cases
- [ ] Different phone number formats
- [ ] International phone numbers
- [ ] Duplicate phone registrations (should fail)
- [ ] Duplicate usernames (should fail)
- [ ] Unicode in display name
- [ ] Very long usernames

### Performance
- [ ] OTP generation < 100ms
- [ ] Database queries optimized
- [ ] No N+1 queries
- [ ] Load testing (100+ concurrent requests)

## 🌍 Deployment Steps

### 1. Environment Variables
Add to your hosting platform (Vercel, etc.):
```
NEXT_PUBLIC_SUPABASE_URL=your_url
SUPABASE_SERVICE_ROLE_KEY=your_key
JWT_SECRET=your_random_secret
TWILIO_ACCOUNT_SID=your_sid
TWILIO_AUTH_TOKEN=your_token
TWILIO_PHONE_NUMBER=your_number
NODE_ENV=production
```

### 2. Database Migration
```bash
# In Supabase SQL Editor:
# 1. Copy entire content from scripts/03-phone-auth.sql
# 2. Paste into SQL Editor
# 3. Execute query
```

### 3. Build & Test
```bash
npm run build
npm run dev
# Test locally before deploying
```

### 4. Deploy
```bash
# Using Vercel
vercel deploy

# Or your preferred platform
```

### 5. Post-Deployment
- [ ] Verify all endpoints working in production
- [ ] Test SMS delivery
- [ ] Monitor error logs
- [ ] Check database logs
- [ ] Verify rate limiting works
- [ ] Monitor performance

## 📊 Monitoring

### Metrics to Track
- OTP generation latency
- OTP verification success rate
- Failed login attempts
- Rate limiting triggers
- Database query performance
- Error rates by endpoint

### Logs to Monitor
- Failed OTP verifications
- Rate limit blocks
- Database errors
- JWT validation failures
- SMS delivery failures

### Alerts to Set Up
- High error rate (>5%)
- Database connection failures
- SMS delivery failures
- Unusual rate limiting
- Spike in failed attempts

## 🔄 Ongoing Maintenance

### Daily
- [ ] Check error logs
- [ ] Monitor SMS delivery rate
- [ ] Check database performance

### Weekly
- [ ] Review OTP generation metrics
- [ ] Check user signup rates
- [ ] Review security logs

### Monthly
- [ ] Review rate limiting effectiveness
- [ ] Audit user accounts
- [ ] Update dependencies
- [ ] Review database backups

## 🆘 Rollback Plan

If issues occur:

1. **Disable phone auth** 
   - Keep email auth working
   - Remove phone links from UI

2. **Revert SMS provider**
   - Stop sending SMS
   - Use logging instead

3. **Restore database**
   - Use backup snapshots
   - Restart migrations

4. **Contact platform support**
   - Supabase support
   - SMS provider support

## 📋 Launch Checklist Summary

| Category | Status |
|----------|--------|
| Database | ☐ |
| APIs | ☐ |
| Frontend | ☐ |
| Security | ☐ |
| SMS Provider | ☐ |
| Testing | ☐ |
| Documentation | ☐ |
| Environment | ☐ |
| Deployment | ☐ |
| Monitoring | ☐ |

**Ready to launch when all items checked! 🚀**

---

## Quick Emergency Fix

If something breaks:

```bash
# 1. Check logs
tail -f logs/auth.log

# 2. Verify database
SELECT COUNT(*) FROM phone_verification_otp;

# 3. Check API health
curl http://localhost:3000/api/auth/send-otp

# 4. Test in console
console.log('Auth system status:', authStatus);
```

## Questions?

See:
- **Setup:** `PHONE_AUTH_SETUP.md`
- **Documentation:** `docs/PHONE_AUTH.md`
- **Quick Reference:** `PHONE_AUTH_QUICK_REF.md`
