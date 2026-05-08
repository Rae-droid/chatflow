# Quick Start: Demo Accounts & Contact Sync

Get up and running with demo accounts and contact sync in 5 minutes.

## 1. Enable Demo Mode (30 seconds)

Add to `.env.local`:
```env
NEXT_PUBLIC_DEMO_MODE=true
```

Restart dev server: `pnpm dev`

## 2. Create Database Schema (2 minutes)

### Option A: Supabase Dashboard (Easiest)

1. Go to [Supabase Dashboard](https://supabase.com) → Your Project → SQL Editor
2. Click "New Query" 
3. Copy-paste contents of `scripts/05-demo-accounts.sql` 
4. Click "Run" (play button)
5. Repeat for `scripts/06-contact-sync.sql`

### Option B: Command Line

```bash
# Copy the SQL files to your Supabase SQL editor and run them
```

## 3. Seed Demo Accounts (1 minute)

```bash
node scripts/seed-demo-accounts.js
```

You should see:
```
✓ Created demo account: Alice (+15550101)
✓ Created demo account: Bob (+15550102)
... etc
```

## 4. Test Demo Login (1 minute)

1. Go to `http://localhost:3000`
2. After 3 seconds, scroll down
3. See "Demo Accounts" section with 10 account cards
4. Click any card to instantly login

Congrats! Demo accounts working.

## 5. Test Contact Sync (1 minute)

### Browser Console Method (Fastest)

1. Login as Alice (from demo accounts)
2. Open Developer Console: `F12` → Console tab
3. Paste this:

```javascript
// Get auth token
const token = localStorage.getItem('auth_token');

// Test contacts (demo phone numbers)
const contacts = [
  { name: 'Bob', phone_number: '+15550102' },
  { name: 'Charlie', phone_number: '+15550103' },
  { name: 'Diana', phone_number: '+15550104' },
];

// Sync contacts
fetch('/api/contacts/sync', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({ contacts })
})
.then(r => r.json())
.then(d => {
  console.log('Sync Result:', d);
  // Get matches
  return fetch('/api/contacts/matches', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
})
.then(r => r.json())
.then(d => console.log('Matches:', d.matches));
```

You should see in console:
```javascript
Sync Result: {
  success: true,
  message: "Synced 3 contacts and found 3 matches",
  contactsProcessed: 3,
  matchesFound: 3
}

Matches: [
  {
    contact: { name: 'Bob', phone_number: '+15550102' },
    matched_user: { display_name: 'Bob', avatar_emoji: '👨' },
    match_score: 100,
    match_type: 'phone'
  },
  ...
]
```

Success! Contact sync working.

## Available Demo Accounts

```
Alice    👩  +1 555 0101
Bob      👨  +1 555 0102
Charlie  🧑  +1 555 0103
Diana    👩‍🦰 +1 555 0104
Eve      👩‍🦱 +1 555 0105
Frank    👨‍💼 +1 555 0106
Grace    👩‍💻 +1 555 0107
Henry    🧔  +1 555 0108
Iris     👩‍🚀 +1 555 0109
Jack     🧑‍🎨 +1 555 0110
```

## What's Working

✅ Demo account login (one-click)  
✅ Contact sync API (POST /api/contacts/sync)  
✅ Contact matching (100% for exact phone match)  
✅ Get matches API (GET /api/contacts/matches)  
✅ Rate limiting (unlimited for demo, 1/24h for real users)  
✅ Phone number normalization  
✅ Match scoring  

## Next Steps

1. **Integrate UI**: Add ContactManager component to dashboard
2. **Test with real users**: Create an account and sync
3. **Import contacts**: Connect device contact list
4. **Real-time updates**: Add WebSocket support

## Troubleshooting

**Demo accounts not showing?**
- Check `NEXT_PUBLIC_DEMO_MODE=true` in `.env.local`
- Restart dev server
- Hard refresh browser

**Contact sync returns error?**
- Check token is valid: `localStorage.getItem('auth_token')`
- Verify schema created: Supabase SQL Editor → query tables
- Check browser console for error: `F12`

**No matches found?**
- Verify phone numbers are exact match: +15550102 for Bob
- Lower score filter: `minScore=30` instead of 50

## API Reference

### Demo Login
```bash
curl -X POST http://localhost:3000/api/auth/demo-login \
  -H "Content-Type: application/json" \
  -d '{"demoAccountIndex": 0}'
```

### Contact Sync
```bash
curl -X POST http://localhost:3000/api/contacts/sync \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "contacts": [
      {"name": "Bob", "phone_number": "+15550102"}
    ]
  }'
```

### Get Matches
```bash
curl http://localhost:3000/api/contacts/matches \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Files Created

- `scripts/05-demo-accounts.sql` - Demo accounts schema
- `scripts/06-contact-sync.sql` - Contact sync schema
- `scripts/seed-demo-accounts.js` - Seeding script
- `app/api/auth/demo-login/route.ts` - Demo login API
- `app/api/contacts/sync/route.ts` - Contact sync API
- `app/api/contacts/matches/route.ts` - Get matches API
- `lib/contact-sync.ts` - Core sync service
- `hooks/use-contact-sync.ts` - React hook
- `components/auth/demo-accounts-picker.tsx` - Demo picker UI
- `components/chat/contact-manager.tsx` - Contact manager UI

## Environment Variables

```env
# Required
NEXT_PUBLIC_DEMO_MODE=true
NEXT_PUBLIC_SUPABASE_URL=your_url
SUPABASE_SERVICE_ROLE_KEY=your_key

# Optional
CONTACT_SYNC_MAX_CONTACTS=1000          # Max contacts per sync
CONTACT_SYNC_BATCH_SIZE=50              # DB batch size
CONTACT_MATCHING_MIN_SCORE=50           # Min match score threshold
```

## Performance Tips

- Demo accounts: Use for quick testing
- Contact limits: Don't sync more than 1000 contacts at once
- Match score: Use 50+ for relevant matches, lower for discovery
- Caching: Matches are cached between syncs

That's it! You have working demo accounts and contact sync.
