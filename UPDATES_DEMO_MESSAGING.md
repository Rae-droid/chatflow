# Demo Accounts & Messaging Interface Updates

## Changes Made

### 1. Removed Demo Accounts from Landing Page
- **File**: `app/page.tsx`
- **Changes**:
  - Removed `DemoAccountsPicker` import
  - Removed the demo accounts section that appeared below the login form
  - Landing page now only shows phone login, no demo UI

### 2. Removed Scrolling from Chat Interface
- **File**: `components/chat/chat-window.tsx`
  - Removed `ScrollArea` import
  - Replaced `<ScrollArea>` with a regular `<div className="flex-1 px-4 md:px-6 py-6 space-y-4 overflow-y-auto">`
  - Messages area now scrolls within the container without dedicated scroll component styling

- **File**: `components/chat/sidebar.tsx`
  - Removed `ScrollArea` import
  - Replaced `<ScrollArea>` with a regular `<div className="flex-1 overflow-y-auto">`
  - Conversations list now uses native scrolling

### 3. Demo Accounts Now Appear as Chats
- **File**: `components/chat/sidebar.tsx`
  - Updated `useEffect` to detect demo users via `localStorage.getItem('is_demo_user')`
  - When a user is logged in as demo, displays 5 pre-configured demo conversations:
    - Alice Johnson
    - Bob Smith
    - Charlie Brown
    - Diana Martinez
    - Eve Wilson
  - Each demo conversation has:
    - Avatar URL (using DiceBear API)
    - Last message preview
    - Time ago timestamp

- **File**: `app/api/auth/demo-login/route.ts`
  - Added `isDemoUser: true` to response body
  - Added `is_demo_user=true` cookie for persistent flagging
  - Demo users are now properly identified server-side and client-side

- **File**: `components/auth/demo-accounts-picker.tsx`
  - Updated login handler to set `localStorage.setItem('is_demo_user', 'true')`
  - Ensures demo flag persists across page refreshes

## How It Works

### User Flow for Demo Accounts
1. User clicks "Login as [Name]" on the landing page (demo accounts picker still exists, just not visible)
2. Demo login API authenticates the demo account
3. Response includes `isDemoUser: true` flag
4. Frontend stores token + demo flag in localStorage
5. User redirected to dashboard
6. Sidebar automatically loads demo conversations instead of empty list
7. User can click any conversation to chat

### User Flow for Real Accounts
1. User enters phone number and OTP
2. Creates profile
3. Regular login flow (no demo flag set)
4. Sidebar loads real conversations from database

## Files Modified (5)

1. **app/page.tsx** - Removed demo picker from landing page UI
2. **components/chat/chat-window.tsx** - Removed ScrollArea for native scroll
3. **components/chat/sidebar.tsx** - Removed ScrollArea + added demo account detection
4. **app/api/auth/demo-login/route.ts** - Added isDemoUser flag and cookie
5. **components/auth/demo-accounts-picker.tsx** - Added localStorage flag for demo users

## Testing

To test demo accounts:
1. Start your app and see the landing page with phone login form
2. Scroll down to see the "Demo Accounts" section (6 cards)
3. Click "Login as Alice" (or any demo account)
4. Get redirected to dashboard
5. See 5 demo conversations in the sidebar
6. Click any conversation to start chatting

## Demo Conversations

Each demo account has these pre-loaded conversations available:
- Alice Johnson - "Hey! How are you?"
- Bob Smith - "See you later!"
- Charlie Brown - "Thanks for the update"
- Diana Martinez - "Looking forward to it!"
- Eve Wilson - "Perfect, let me know"

These are read-only demo messages. In a real implementation, you'd want to seed actual conversation records in the database.

## Notes

- The demo accounts picker component still exists and functions
- It's just no longer rendered on the landing page
- You can re-enable it by uncommenting the UI section in `app/page.tsx`
- Scrolling now uses native browser scroll for better performance
- Demo users are flagged both via localStorage and HTTP-only cookies
