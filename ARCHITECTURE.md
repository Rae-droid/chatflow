# Demo Accounts & Contact Sync - Architecture

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (React)                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Landing Page (app/page.tsx)                                   │
│  ├── PhoneInput (existing)                                      │
│  └── DemoAccountsPicker (NEW)                                   │
│       └── Shows 10 demo accounts with avatars                   │
│           └── Click → Demo Login API                            │
│                                                                 │
│  Dashboard                                                      │
│  ├── ChatWindow (existing)                                      │
│  └── ContactManager (NEW)                                       │
│       ├── Search/Filter contacts                                │
│       ├── Display matched contacts                              │
│       └── Start conversation button                             │
│                                                                 │
│  State Management                                               │
│  ├── useContactSync Hook (NEW)                                 │
│  │   ├── Manages sync state                                     │
│  │   ├── Handles API calls                                      │
│  │   └── Error/loading states                                   │
│  └── localStorage (JWT token)                                   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
                           │
                           │ HTTP/API
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Backend (Next.js API)                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Auth APIs                                                      │
│  ├── POST /api/auth/login (existing)                           │
│  └── POST /api/auth/demo-login (NEW)                           │
│      ├── Validates demo account index                           │
│      ├── Checks demo_accounts table                             │
│      └── Returns JWT token + user data                          │
│                                                                 │
│  Contact Sync APIs                                              │
│  ├── POST /api/contacts/sync (NEW)                             │
│  │   ├── JWT authentication                                     │
│  │   ├── Validate contact format                                │
│  │   ├── Call contactSync service                               │
│  │   ├── Rate limiting check                                    │
│  │   └── Return sync results                                    │
│  │                                                              │
│  ├── GET /api/contacts/sync (NEW)                              │
│  │   ├── Get sync status                                        │
│  │   ├── Last sync date                                         │
│  │   └── Contact/match counts                                   │
│  │                                                              │
│  └── GET /api/contacts/matches (NEW)                           │
│      ├── Query matched contacts                                 │
│      ├── Filter by min score                                    │
│      └── Return with user details                               │
│                                                                 │
│  Services                                                       │
│  └── lib/contact-sync.ts (NEW)                                 │
│      ├── normalizePhoneNumber()                                 │
│      ├── calculateMatchScore()                                  │
│      ├── syncContactsForUser()                                  │
│      ├── getContactMatches()                                    │
│      └── canUserSync() [rate limiting]                          │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
                           │
                           │ SQL
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│                   Database (Supabase)                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Existing Tables                                                │
│  ├── users (modified to add phone_number field)                │
│  └── user_passwords                                             │
│                                                                 │
│  New Tables                                                     │
│  ├── demo_accounts (NEW)                                        │
│  │   ├── id (UUID)                                              │
│  │   ├── user_id (FK → users)                                   │
│  │   ├── phone_number                                           │
│  │   ├── username                                               │
│  │   ├── display_name                                           │
│  │   ├── avatar_emoji                                           │
│  │   ├── bio                                                    │
│  │   └── demo_index                                             │
│  │   Indexes: phone, username, user_id                          │
│  │                                                              │
│  ├── contacts (NEW)                                             │
│  │   ├── id (UUID)                                              │
│  │   ├── user_id (FK → users)                                   │
│  │   ├── phone_number (normalized to E.164)                     │
│  │   ├── name                                                   │
│  │   ├── email                                                  │
│  │   ├── verified                                               │
│  │   └── synced_at                                              │
│  │   Unique: (user_id, phone_number)                            │
│  │   Indexes: user_id, phone_number                             │
│  │                                                              │
│  ├── contact_matches (NEW)                                      │
│  │   ├── id (UUID)                                              │
│  │   ├── contact_id (FK → contacts)                             │
│  │   ├── matched_user_id (FK → users)                           │
│  │   ├── match_score (0-100)                                    │
│  │   ├── match_type (phone/email/name)                          │
│  │   └── matched_at                                             │
│  │   Unique: (contact_id, matched_user_id)                      │
│  │   Indexes: contact_id, matched_user_id, score                │
│  │                                                              │
│  └── sync_logs (NEW)                                            │
│      ├── id (UUID)                                              │
│      ├── user_id (FK → users)                                   │
│      ├── sync_date                                              │
│      ├── contact_count                                          │
│      ├── matches_count                                          │
│      ├── status (success/partial/failed)                        │
│      ├── error_message                                          │
│      └── synced_at                                              │
│      Indexes: user_id, date                                     │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Data Flow: Demo Login

```
User clicks "Login as Alice" on landing page
         │
         ▼
DemoAccountsPicker component
    sends index=0
         │
         ▼
POST /api/auth/demo-login { demoAccountIndex: 0 }
         │
         ▼
demo-login API validates index
    ├── Check NEXT_PUBLIC_DEMO_MODE=true
    └── Validate index 0-9
         │
         ▼
Query demo_accounts table by index
    └── Find user_id for Alice
         │
         ▼
Query users table by user_id
    └── Get Alice's full profile
         │
         ▼
Verify in demo_accounts (user is demo)
         │
         ▼
Generate JWT token with:
    ├── userId
    ├── email
    └── username
         │
         ▼
Update users.last_seen_at and is_online
         │
         ▼
Return to client:
    ├── JWT token
    ├── User data
    └── status: 200
         │
         ▼
Client stores token in localStorage
         │
         ▼
Router.push('/dashboard')
```

## Data Flow: Contact Sync

```
User has contacts: [{name: 'Bob', phone: '+15550102'}, ...]
         │
         ▼
ContactManager component
    calls syncContacts(contactList)
         │
         ▼
useContactSync hook
    ├── Gets JWT token from localStorage
    └── Calls API with Bearer token
         │
         ▼
POST /api/contacts/sync
         │
         ├─→ Verify JWT token (jwtVerify)
         │   └─→ Extract userId
         │
         ├─→ Validate request body
         │   └─→ Ensure contacts is array
         │
         ├─→ Check demo status
         │   └─→ Query demo_accounts table
         │
         ├─→ Check rate limiting (canUserSync)
         │   └─→ Query sync_logs for last 24h
         │
         ├─→ Call syncContactsForUser service
         │   │
         │   ├─→ Normalize phone numbers
         │   │   └─→ +1 555 0101 → +15550101
         │   │
         │   ├─→ Save to contacts table
         │   │   └─→ UPSERT by (user_id, phone)
         │   │
         │   ├─→ Query all users from users table
         │   │
         │   ├─→ For each contact:
         │   │   └─→ For each user:
         │   │       ├─→ Calculate match score
         │   │       └─→ If score >= minScore, save to contact_matches
         │   │
         │   └─→ Log sync operation to sync_logs
         │
         └─→ Return results
            ├─→ contactsProcessed: 2
            ├─→ matchesFound: 2
            └─→ status: 200
         │
         ▼
Client receives response
    └─→ Calls fetchMatches() to display
         │
         ▼
GET /api/contacts/matches
         │
         ├─→ Verify JWT token
         ├─→ Query contacts with contact_matches
         ├─→ Join with users table for display data
         └─→ Sort by match_score DESC
         │
         ▼
Return matched contacts to frontend
    ├─→ Contact name: 'Bob'
    ├─→ Matched user: {display_name: 'Bob', avatar: '👨'}
    └─→ Match score: 100
         │
         ▼
ContactManager component displays
    ├─→ Contact card with avatar
    ├─→ Match score badge
    └─→ "Message" button
```

## Match Score Calculation

```
Contact: { name: 'Bob', phone: '+15550102', email: 'bob@example.com' }
User:    { id: X, display_name: 'Bob', phone: '+15550102', email: 'bob@example.com' }

Score Logic (returns first match):
├─→ Phone match?
│   ├─→ Normalize both: '+15550102' === '+15550102'?
│   └─→ YES → Score: 100, Type: 'phone'
│
├─→ Email match?
│   ├─→ 'bob@example.com'.toLowerCase() === 'bob@example.com'?
│   └─→ YES → Score: 75, Type: 'email'
│
├─→ Name similarity?
│   ├─→ 'bob'.toLowerCase() === 'bob'.toLowerCase()?
│   └─→ YES → Score: 50, Type: 'name'
│
└─→ No match → Score: 0, Type: 'none'
```

## Rate Limiting Logic

```
User tries to sync contacts
         │
         ▼
Check if demo user:
├─→ Query demo_accounts by user_id
└─→ Found? → Return true (can sync)
         │
         ▼
Query sync_logs:
├─→ WHERE user_id = ? AND status = 'success'
├─→ ORDER BY synced_at DESC
└─→ LIMIT 1
         │
         ▼
Found last sync?
├─→ NO → Return true (first sync)
│
└─→ YES:
    ├─→ Calculate hours since last sync
    │   └─→ (now - lastSyncTime) / 3600000 = hoursAgo
    │
    └─→ If hoursAgo >= 24 → Return true (can sync)
        Else → Return false (rate limited)
```

## Security Architecture

```
┌─────────────────┐
│  Client Sends   │
│  JWT Token      │
└────────┬────────┘
         │
         ▼
┌─────────────────────────┐
│  API Route Handler      │
│  ├─ Check Auth Header   │
│  ├─ Extract Bearer      │
│  └─ Verify JWT          │
└────────┬────────────────┘
         │
    ┌────┴─────┐
    │           │
    ▼           ▼
   ✓            ✗ Invalid
Extract      Return 401
userId       Unauthorized
    │
    ▼
┌──────────────────────────┐
│  Service Layer           │
│  ├─ Check user owns data │
│  ├─ Validate input       │
│  └─ Rate limiting        │
└────────┬─────────────────┘
         │
    ┌────┴─────┐
    │           │
    ▼           ▼
   ✓            ✗ Unauthorized
Process      Return 403
    │         Forbidden
    ▼
┌──────────────────────────┐
│  Database Queries        │
│  ├─ Parameterized (safe) │
│  ├─ Use indices          │
│  └─ Minimal exposure     │
└──────────────────────────┘
```

## Performance Optimization

```
Contact Sync for 1000 Contacts
│
├─→ Phase 1: Normalize Input
│   └─→ O(n) = 1ms
│
├─→ Phase 2: Database Insert (Batch)
│   └─→ UPSERT with batches of 50
│   └─→ ~20 batches = 50ms total
│
├─→ Phase 3: User Query
│   └─→ Query all users once
│   └─→ O(m) = ~5ms for 1000 users
│
├─→ Phase 4: Match Calculation
│   └─→ O(n*m) = In-memory, ~500ms for 1000×1000
│
├─→ Phase 5: Database Insert Matches
│   └─→ UPSERT matches in batches
│   └─→ ~100ms total
│
└─→ Total: ~700ms for 1000 contacts vs 1000 users

Optimizations Applied:
├─→ Batch database operations
├─→ In-memory calculation (no DB per-match)
├─→ Index on phone_number for lookups
├─→ Indexed sort on match_score
└─→ Caching of user list
```

## Deployment Architecture

```
Development
├─ .env.local
│  ├─ NEXT_PUBLIC_DEMO_MODE=true
│  ├─ NEXT_PUBLIC_SUPABASE_URL
│  └─ SUPABASE_SERVICE_ROLE_KEY
└─ pnpm dev

Testing
├─ Browser console tests
├─ Automated test suite (test-contact-sync.js)
└─ API testing with curl

Production
├─ .env (production)
│  ├─ NEXT_PUBLIC_DEMO_MODE=false (or omitted)
│  └─ Supabase production credentials
└─ Deploy to Vercel
   ├─ Database migrations run
   ├─ Seeding optional (manual or CI/CD)
   └─ APIs available at /api/*
```

This architecture is scalable, secure, and well-documented. All components are properly separated with clear data flow and security boundaries.
