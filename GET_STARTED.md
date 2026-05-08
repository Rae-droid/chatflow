# Get Started - Demo Accounts & Contact Sync

Complete implementation is ready to use. Follow these steps to activate it.

## Step 1: Enable Demo Mode (30 seconds)

Open `.env.local` and add:
```env
NEXT_PUBLIC_DEMO_MODE=true
```

Save and restart dev server:
```bash
pnpm dev
```

## Step 2: Create Database Tables (2 minutes)

### Option A: Using Supabase Dashboard (Easiest)

1. Go to [Supabase Console](https://supabase.com/dashboard)
2. Select your project
3. Go to **SQL Editor** → Click **New Query**
4. Copy everything from `scripts/05-demo-accounts.sql` 
5. Paste it in the query editor
6. Click the **RUN** button (play icon)
7. Wait for "Success" message

Repeat steps 3-7 with `scripts/06-contact-sync.sql`

### Option B: Using psql

```bash
psql -h db.your-project.supabase.co -U postgres < scripts/05-demo-accounts.sql
psql -h db.your-project.supabase.co -U postgres < scripts/06-contact-sync.sql
```

## Step 3: Seed Demo Accounts (1 minute)

Run the seeding script:
```bash
node scripts/seed-demo-accounts.js
```

You should see output like:
```
Starting demo account seeding...
✓ Created demo account: Alice (+15550101)
✓ Created demo account: Bob (+15550102)
✓ Created demo account: Charlie (+15550103)
... etc
Demo account seeding completed!
```

## Step 4: Test Demo Login (30 seconds)

1. Open `http://localhost:3000` in your browser
2. Wait 3 seconds for the splash screen to fade
3. Scroll down and see **"Demo Accounts"** section
4. Click any account card (e.g., "Alice")
5. You should be instantly logged in and redirected to the dashboard

**Success!** Demo accounts are working.

## Step 5: Test Contact Sync (1 minute)

1. Stay logged in as Alice (or login again)
2. Open Developer Console: **F12** → **Console** tab
3. Paste this code and press Enter:

```javascript
// Get your auth token
const token = localStorage.getItem('auth_token');
console.log('Token:', token.substring(0, 20) + '...');

// Create test contacts (using demo phone numbers)
const contacts = [
  { name: 'Bob', phone_number: '+15550102' },
  { name: 'Charlie', phone_number: '+15550103' },
  { name: 'Diana', phone_number: '+15550104' }
];

// Sync the contacts
fetch('/api/contacts/sync', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({ contacts })
})
.then(r => r.json())
.then(data => {
  console.log('✓ Sync Result:');
  console.log('  Processed:', data.contactsProcessed);
  console.log('  Matches:', data.matchesFound);
  console.log('  Success:', data.success);
  return data;
})
.catch(e => console.error('✗ Error:', e));
```

4. You should see in console:
```
✓ Sync Result:
  Processed: 3
  Matches: 3
  Success: true
```

**Success!** Contact sync is working.

## Step 6: Get Matched Contacts (30 seconds)

Continue in the same console:

```javascript
const token = localStorage.getItem('auth_token');

// Get contacts that matched with app users
fetch('/api/contacts/matches', {
  headers: { 'Authorization': `Bearer ${token}` }
})
.then(r => r.json())
.then(data => {
  console.log('✓ Found', data.total, 'matches:');
  data.matches.forEach(match => {
    console.log(`  - ${match.contact.name} → ${match.matched_user.display_name} (${match.match_score}%)`);
  });
})
.catch(e => console.error('✗ Error:', e));
```

You should see:
```
✓ Found 3 matches:
  - Bob → Bob (100%)
  - Charlie → Charlie (100%)
  - Diana → Diana (100%)
```

**Perfect!** Everything is working.

## Demo Accounts Available

You can test with any of these 10 pre-created accounts:

| Account | Phone | Emoji | Status |
|---------|-------|-------|--------|
| Alice | +1 555 0101 | 👩 | Ready |
| Bob | +1 555 0102 | 👨 | Ready |
| Charlie | +1 555 0103 | 🧑 | Ready |
| Diana | +1 555 0104 | 👩‍🦰 | Ready |
| Eve | +1 555 0105 | 👩‍🦱 | Ready |
| Frank | +1 555 0106 | 👨‍💼 | Ready |
| Grace | +1 555 0107 | 👩‍💻 | Ready |
| Henry | +1 555 0108 | 🧔 | Ready |
| Iris | +1 555 0109 | 👩‍🚀 | Ready |
| Jack | +1 555 0110 | 🧑‍🎨 | Ready |

## Testing Multi-User Conversations

To test conversations between demo accounts:

1. **Login as Alice** → Note the interface
2. **Open new private window** (Ctrl+Shift+N / Cmd+Shift+N)
3. **Login as Bob** in the new window
4. **Go back to Alice** and start a conversation with Bob
5. **Switch to Bob's window** and see the message appear in real-time
6. **Bob can reply** and Alice sees it instantly

This demonstrates the real-time messaging working between different users.

## What You Can Do Now

✅ **One-click demo login** - No phone numbers needed  
✅ **Contact sync** - Import phone contacts and match with users  
✅ **Match scoring** - See which contacts match (100% for exact phone)  
✅ **Rate limiting** - Regular users limited to 1 sync per 24h  
✅ **Real-time messaging** - Between any users (demo or real)  
✅ **Status updates** - See who's online  
✅ **Voice messages** - Send and receive voice notes  

## API Endpoints Available

### Demo Login
```bash
curl -X POST http://localhost:3000/api/auth/demo-login \
  -H "Content-Type: application/json" \
  -d '{"demoAccountIndex": 0}'
```

### Sync Contacts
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

## Troubleshooting

**Q: Demo accounts section not showing?**  
A: Check `NEXT_PUBLIC_DEMO_MODE=true` in `.env.local`, restart server (pnpm dev)

**Q: Demo login button shows error?**  
A: Run seeding script: `node scripts/seed-demo-accounts.js`

**Q: Contact sync returns error?**  
A: Verify SQL migrations ran. Check Supabase → SQL Editor for tables created

**Q: No matches found when syncing?**  
A: Use exact demo phone numbers (+15550101, +15550102, etc.)

**Q: Forgot a phone number?**  
A: See "Demo Accounts Available" table above

## Next Steps

### Short Term
- [ ] Try each demo account
- [ ] Test multi-user conversations
- [ ] Sync contacts between accounts
- [ ] Check match scoring

### Medium Term
- [ ] Integrate ContactManager component into dashboard
- [ ] Add "Contacts" tab to sidebar
- [ ] Create conversations from matched contacts

### Long Term
- [ ] Mobile contact list import
- [ ] Advanced matching (fuzzy names)
- [ ] Contact privacy settings
- [ ] Batch operations

## Files Changed/Created

### New Files (15)
- `scripts/05-demo-accounts.sql` - Demo DB schema
- `scripts/06-contact-sync.sql` - Contact sync DB schema
- `scripts/seed-demo-accounts.js` - Seed demo users
- `scripts/test-contact-sync.js` - Test utility
- `app/api/auth/demo-login/route.ts` - Demo login API
- `app/api/contacts/sync/route.ts` - Sync API
- `app/api/contacts/matches/route.ts` - Matches API
- `lib/contact-sync.ts` - Sync service
- `hooks/use-contact-sync.ts` - React hook
- `components/auth/demo-accounts-picker.tsx` - UI component
- `components/chat/contact-manager.tsx` - Contact manager UI
- `QUICK_START_DEMO.md` - 5-min quick start
- `SETUP_DEMO_AND_CONTACTS.md` - Full setup guide
- `IMPLEMENTATION_COMPLETE.md` - What was built
- `ARCHITECTURE.md` - System architecture

### Modified Files (1)
- `app/page.tsx` - Added demo accounts section

## Documentation

- **QUICK_START_DEMO.md** - Fast 5-minute setup
- **SETUP_DEMO_AND_CONTACTS.md** - Comprehensive 468-line guide with troubleshooting
- **ARCHITECTURE.md** - Technical architecture and data flows
- **IMPLEMENTATION_COMPLETE.md** - Full feature list and metrics
- **This file** - Quick reference for getting started

## Support

For detailed information:
- See `QUICK_START_DEMO.md` for 5-minute setup
- See `SETUP_DEMO_AND_CONTACTS.md` for comprehensive guide
- See `ARCHITECTURE.md` for technical details
- Check browser console (F12) for error messages

Everything is ready to use. Start with Step 1 and you'll have a working demo system in under 5 minutes!
