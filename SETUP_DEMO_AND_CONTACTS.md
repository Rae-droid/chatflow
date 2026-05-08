# Demo Accounts & Contact Sync Setup Guide

This guide explains how to set up and use the demo accounts and contact sync features.

## Table of Contents
1. [Demo Accounts Setup](#demo-accounts-setup)
2. [Contact Sync Setup](#contact-sync-setup)
3. [Testing](#testing)
4. [Troubleshooting](#troubleshooting)

---

## Demo Accounts Setup

### What are Demo Accounts?

Demo accounts are pre-configured test users that allow you to quickly test the application without creating real accounts. Perfect for development and testing.

### Prerequisites

- Supabase project configured
- Environment variables set up (NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
- Node.js and pnpm installed

### Step 1: Set Up Demo Mode Environment Variable

Add to your `.env.local`:

```env
NEXT_PUBLIC_DEMO_MODE=true
```

### Step 2: Run Database Schema Migration

The demo accounts schema has already been created in `scripts/05-demo-accounts.sql`.

To run it manually in Supabase:
1. Go to Supabase Dashboard → SQL Editor
2. Create a new query and paste the contents of `scripts/05-demo-accounts.sql`
3. Run the query

Or via CLI:
```bash
psql -h db.supabase.co -U postgres -d postgres < scripts/05-demo-accounts.sql
```

### Step 3: Seed Demo Accounts

Run the seeding script:

```bash
node scripts/seed-demo-accounts.js
```

This creates 10 demo accounts with the following details:

| Name | Phone | Avatar | Username |
|------|-------|--------|----------|
| Alice | +1 555 0101 | 👩 | alice_demo |
| Bob | +1 555 0102 | 👨 | bob_demo |
| Charlie | +1 555 0103 | 🧑 | charlie_demo |
| Diana | +1 555 0104 | 👩‍🦰 | diana_demo |
| Eve | +1 555 0105 | 👩‍🦱 | eve_demo |
| Frank | +1 555 0106 | 👨‍💼 | frank_demo |
| Grace | +1 555 0107 | 👩‍💻 | grace_demo |
| Henry | +1 555 0108 | 🧔 | henry_demo |
| Iris | +1 555 0109 | 👩‍🚀 | iris_demo |
| Jack | +1 555 0110 | 🧑‍🎨 | jack_demo |

### Step 4: Access Demo Accounts

1. Start the development server: `pnpm dev`
2. Go to the landing page (`/`)
3. After 3 seconds, a "Demo Accounts" section appears below the login form
4. Click any demo account card to instantly log in

### Demo Account Features

- **Instant Login**: One-click login without entering phone numbers
- **Pre-populated Conversations**: Some demo accounts have pre-existing conversations
- **Full Access**: Demo accounts have full access to all app features
- **No Restrictions**: Demo accounts can sync contacts unlimited times

---

## Contact Sync Setup

### What is Contact Sync?

Contact Sync allows users to import their phone contacts and automatically match them with other users in the app by phone number.

### Prerequisites

- Demo accounts set up (or regular users created)
- Contact sync schema migrated

### Step 1: Run Contact Sync Schema Migration

The schema is defined in `scripts/06-contact-sync.sql`.

To run it:
1. Go to Supabase Dashboard → SQL Editor
2. Create a new query and paste the contents of `scripts/06-contact-sync.sql`
3. Run the query

This creates three tables:
- `contacts`: Imported phone contacts
- `contact_matches`: Matched users from contacts
- `sync_logs`: Sync operation history

### Step 2: Configure Environment Variables

Add to `.env.local`:

```env
NEXT_PUBLIC_CONTACT_SYNC=true
CONTACT_SYNC_MAX_CONTACTS=1000
CONTACT_SYNC_BATCH_SIZE=50
CONTACT_MATCHING_MIN_SCORE=50
```

### Step 3: Understanding Contact Matching

The system calculates match scores (0-100):

| Score | Criteria | Example |
|-------|----------|---------|
| 100 | Exact phone number match | Contact: +1 555 0101 → User: +1 555 0101 |
| 75 | Email address match | Contact: alice@email.com → User: alice@email.com |
| 50 | Name similarity | Contact: John Smith → User: John Smith |
| 0 | No match | No matching criteria met |

### Step 4: Testing Contact Sync

#### Option A: Manual Testing with Demo Accounts

1. **Login** as Alice (+1 555 0101)
2. **Open Developer Console** (F12)
3. **Prepare test contacts** - Create a JSON array in console:

```javascript
const testContacts = [
  { name: 'Bob', phone_number: '+15550102', email: 'bob@example.com' },
  { name: 'Charlie', phone_number: '+15550103' },
  { name: 'Diana', phone_number: '+15550104' },
  { name: 'Unknown Person', phone_number: '+14155552671' }
];
```

4. **Get auth token** from localStorage:

```javascript
const token = localStorage.getItem('auth_token');
```

5. **Call sync API**:

```javascript
fetch('/api/contacts/sync', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({ contacts: testContacts })
})
.then(r => r.json())
.then(d => console.log('Sync Result:', d));
```

Expected response:
```json
{
  "success": true,
  "message": "Synced 4 contacts and found 3 matches",
  "contactsProcessed": 4,
  "matchesFound": 3
}
```

#### Option B: Get Contact Matches

1. **Get auth token**:

```javascript
const token = localStorage.getItem('auth_token');
```

2. **Fetch matches**:

```javascript
fetch('/api/contacts/matches?minScore=50', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
})
.then(r => r.json())
.then(d => console.log('Matches:', d.matches));
```

Expected response shows matched contacts with match scores:
```json
{
  "matches": [
    {
      "id": "match-id",
      "contact": { "name": "Bob", "phone_number": "+15550102" },
      "matched_user": { "display_name": "Bob", "avatar_emoji": "👨" },
      "match_score": 100,
      "match_type": "phone"
    }
  ]
}
```

---

## Testing

### Test Scenarios

#### Scenario 1: Demo Account Login
- **Expected**: One-click login works, dashboard loads with user data
- **How to test**: Click any demo account card on home page

#### Scenario 2: Contact Sync with Exact Phone Match
- **Expected**: Contacts with exact phone number matches show 100% score
- **How to test**: Sync Bob's number (+15550102) while logged in as Alice

#### Scenario 3: Rate Limiting
- **Expected**: Regular users can only sync once per 24 hours
- **How to test**: 
  1. Login with regular user
  2. Sync contacts (succeeds)
  3. Try to sync again immediately (shows rate limit error)
  4. Demo users can sync multiple times

#### Scenario 4: Contact Search
- **Expected**: Filter contacts by name or phone number
- **How to test**: In Contacts tab, type a name or number in search box

#### Scenario 5: Start Conversation from Contact
- **Expected**: Clicking "Message" on a contact starts a conversation
- **How to test**: Click "Message" button on any matched contact

### Test Data Preset

Demo accounts can communicate with each other:
- Alice ↔ Bob
- Alice ↔ Charlie
- Bob ↔ Diana
- etc.

This allows testing conversations and real-time messaging between demo users.

---

## Troubleshooting

### Demo Accounts Not Showing

**Problem**: Demo accounts section doesn't appear on landing page

**Solutions**:
1. Check `NEXT_PUBLIC_DEMO_MODE=true` is set in `.env.local`
2. Restart dev server: `pnpm dev`
3. Hard refresh browser: `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac)
4. Check browser console for errors: `F12`

### Demo Login Fails

**Problem**: "Demo account not found" error when trying to login

**Solutions**:
1. Verify seeding script ran successfully:
   ```bash
   node scripts/seed-demo-accounts.js
   ```
2. Check Supabase database - run in SQL Editor:
   ```sql
   SELECT * FROM demo_accounts;
   ```
3. If empty, re-run seeding script
4. Check environment variables are correctly set

### Contact Sync Returns No Matches

**Problem**: Contacts synced but no matches found

**Solutions**:
1. Verify contact phone numbers are in correct format (with country code)
2. Check Supabase database for synced contacts:
   ```sql
   SELECT * FROM contacts WHERE user_id = 'USER_ID';
   ```
3. Lower the minimum match score:
   ```javascript
   fetch('/api/contacts/matches?minScore=30', ...)
   ```
4. Check console for error messages: `F12`

### Contact Sync API Returns 429 (Too Many Requests)

**Problem**: "Rate limit exceeded" error

**Solutions**:
1. If testing with regular account, wait 24 hours
2. Use demo accounts (unlimited syncs)
3. To reset for testing, delete last sync record:
   ```sql
   DELETE FROM sync_logs WHERE user_id = 'USER_ID' ORDER BY synced_at DESC LIMIT 1;
   ```

### Database Tables Not Created

**Problem**: Migrations ran but tables don't exist

**Solutions**:
1. Verify migrations were applied:
   ```sql
   SELECT * FROM information_schema.tables WHERE table_name IN ('demo_accounts', 'contacts', 'contact_matches', 'sync_logs');
   ```
2. Re-run migrations manually through Supabase SQL editor
3. Check for error messages in Supabase dashboard

---

## Advanced Configuration

### Adjust Matching Thresholds

Edit `lib/contact-sync.ts` function `calculateMatchScore()` to change scoring:

```typescript
// Example: Make name matching worth more
if (contactFirstName === userFirstName && contactFirstName.length > 2) {
  return { score: 65, type: 'name' }; // Changed from 50 to 65
}
```

### Change Rate Limiting

Edit `lib/contact-sync.ts` function `canUserSync()`:

```typescript
// Example: Allow 2 syncs per 24 hours
const syncsSince24Hours = ...; // Count recent syncs
return syncsSince24Hours < 2;
```

### Add More Demo Accounts

Edit `scripts/seed-demo-accounts.js` and add to `demoAccounts` array:

```javascript
{
  index: 10,
  phone: '+15550111',
  username: 'kate_demo',
  displayName: 'Kate',
  avatar: '👩‍⚕️',
  bio: 'Testing the app',
}
```

Then re-run: `node scripts/seed-demo-accounts.js`

---

## API Reference

### Demo Login API

**Endpoint**: `POST /api/auth/demo-login`

**Request**:
```json
{
  "demoAccountIndex": 0
}
```

**Response**:
```json
{
  "message": "Demo login successful",
  "user": {
    "id": "uuid",
    "username": "alice_demo",
    "display_name": "Alice",
    "avatar_emoji": "👩"
  },
  "token": "jwt_token",
  "demoIndex": 0
}
```

### Contact Sync API

**Endpoint**: `POST /api/contacts/sync`

**Headers**: `Authorization: Bearer <jwt_token>`

**Request**:
```json
{
  "contacts": [
    { "name": "Bob", "phone_number": "+15550102" },
    { "name": "Charlie", "phone_number": "+15550103", "email": "charlie@example.com" }
  ]
}
```

**Response**:
```json
{
  "success": true,
  "message": "Synced 2 contacts and found 2 matches",
  "contactsProcessed": 2,
  "matchesFound": 2
}
```

### Get Contact Matches API

**Endpoint**: `GET /api/contacts/matches?minScore=50&limit=100`

**Headers**: `Authorization: Bearer <jwt_token>`

**Response**:
```json
{
  "matches": [...],
  "total": 5,
  "offset": 0,
  "limit": 100,
  "lastSyncAt": "2024-01-15T10:30:00Z"
}
```

---

## Success Checklist

- [ ] `NEXT_PUBLIC_DEMO_MODE=true` set in .env.local
- [ ] Demo accounts schema migrated (scripts/05-demo-accounts.sql)
- [ ] Demo accounts seeded (node scripts/seed-demo-accounts.js)
- [ ] Contact sync schema migrated (scripts/06-contact-sync.sql)
- [ ] Can login with demo account from home page
- [ ] Can sync contacts via API
- [ ] Contact matches API returns results
- [ ] Rate limiting works (regular users limited to 1 sync/24h)
- [ ] Contact matching produces correct scores

---

## Next Steps

1. **Integrate Contact Manager UI**: Add to dashboard sidebar
2. **Mobile Contact Import**: Implement native contact list import
3. **Real-time Sync**: Update contacts in real-time when users update profiles
4. **Batch Operations**: Support importing multiple contact lists
5. **Privacy Settings**: Let users control who can see their contact info

---

For questions or issues, check the console logs (`F12` → Console tab) for detailed error messages.
