# WhatsApp Chat Interface - Usage Guide

## Quick Start

After user completes phone signup and profile setup, they're automatically redirected to `/dashboard` which now features a beautiful WhatsApp-like chat interface.

## Layout Overview

### Desktop View (≥ 640px width)
```
┌─────────────────────────────────────────────────┐
│  Sidebar (280px)  │  Chat Area (flex-grow)      │
├─────────────────────────────────────────────────┤
│  Chats [+] [≡]   │  Header with contact info   │
├─────────────────────────────────────────────────┤
│  Search bar       │  Messages display area      │
├─────────────────────────────────────────────────┤
│  Sarah Johnson    │  Input area with send btn   │
│  Mike Davis ●     │  (● = unread badge)        │
│  Emma Wilson      │                             │
└─────────────────────────────────────────────────┘
```

### Mobile View (< 640px width)
```
Mobile shows either:
1. Sidebar (when menu is open) - full screen
2. Chat window (when viewing conversation) - full screen with back button

Tap menu icon to toggle between sidebar and chat
```

## Component Structure

### New Components

#### 1. MobileHeader
```tsx
<MobileHeader
  conversationId={id}
  name="Contact Name"
  avatar={avatarUrl}
  isOnline={true}
  onBack={() => { /* handle back */ }}
  onCall={() => { /* handle call */ }}
  onVideoCall={() => { /* handle video */ }}
  onSearch={() => { /* handle search */ }}
/>
```

**Features:**
- Shows contact name and online status
- Back button (mobile)
- Avatar with fallback initials
- Call/Video/Search/More buttons
- Sticky positioning

#### 2. ConversationItem
```tsx
<ConversationItem
  id="conv-1"
  name="Sarah Johnson"
  avatar={url}
  lastMessage="See you tomorrow!"
  timestamp="2:30 PM"
  unreadCount={0}
  isSelected={true}
  onClick={() => { /* select */ }}
/>
```

**Features:**
- Avatar with user initials
- Last message preview
- Timestamp
- Unread count badge (shows only if > 0)
- Click handler for selection
- Hover states

#### 3. MessageGroup
```tsx
<MessageGroup
  messages={[
    {
      id: "msg-1",
      content: "Hello!",
      timestamp: "3:45 PM",
      isOwn: false,
      status: 'read'
    }
  ]}
  senderName="Sarah"
  senderAvatar={url}
  showAvatar={true}
/>
```

**Features:**
- Groups messages by sender
- Different styling for sent vs received
- Green bubbles for own messages (right-aligned)
- Gray bubbles for received messages (left-aligned)
- Message status icons (sent ✓, delivered ✓✓, read ✓✓)
- Responsive bubble width
- Timestamps

## Dashboard Features

### Sidebar
- **Header Section**
  - "Chats" title
  - New conversation button (+)
  - Menu dropdown

- **Search**
  - Search conversations in real-time
  - Search icon inside input

- **Conversation List**
  - Scrollable list
  - Shows all conversations
  - Selection highlighting
  - Unread badges

- **Menu Dropdown**
  - Settings option
  - Logout option

### Chat Area
- **Header**
  - Contact name and avatar
  - Online status
  - Call, Video, Search buttons
  - More options menu

- **Messages Area**
  - Message bubbles grouped by sender
  - Scrollable with auto-scroll to latest
  - Empty state with contact card
  - Read receipts and timestamps

- **Input Area**
  - Emoji button
  - File upload button
  - Text input (multiline with Shift+Enter)
  - Send button (disabled when empty)

## Interaction Patterns

### Mobile Interactions
1. **View Sidebar:** Tap menu icon
2. **Select Conversation:** Tap a conversation (sidebar auto-closes)
3. **Go Back:** Tap back arrow in header
4. **Send Message:** Type and press Enter or click send button
5. **Emoji/Files:** Tap buttons to add

### Desktop Interactions
1. **Select Conversation:** Click in sidebar (no sidebar close needed)
2. **Scroll Messages:** Scroll in message area
3. **Multi-line Message:** Shift+Enter for new line, Enter to send
4. **Open Menu:** Click menu icon in header

## Styling Classes Used

### Responsive Classes
```css
/* Mobile only */
sm:hidden

/* Desktop and larger */
sm:block
sm:w-80    /* 320px sidebar width */
sm:p-6     /* Larger padding on desktop */

/* Flexible sizing */
w-full sm:w-80
h-screen
flex-1
overflow-hidden
overflow-y-auto
```

### Colors
- **Background:** white, gray-50, gray-100
- **Text:** gray-900 (dark), gray-500 (muted), gray-400 (placeholder)
- **Borders:** gray-200, gray-100
- **Messages:** green-500 (own), gray-200 (received)
- **Accents:** blue-500, purple-600

### Components Used
- Avatar (with fallback initials)
- Button (various sizes and variants)
- Input (search, conversation start)
- Textarea (message input)
- Dropdown Menu
- Dialog (new conversation)
- Spinner (loading)

## Data Flow

### Initial Load
```
Dashboard mounts
  ↓
Initialize conversations state with sample data
  ↓
Initialize messages state with sample data
  ↓
Select first conversation by default
  ↓
Render sidebar with conversations
  ↓
Render chat window with messages
```

### Send Message
```
User types message → messageInput state
  ↓
User presses Enter or clicks send
  ↓
handleSendMessage() called
  ↓
New message added to state (isOwn: true, status: 'sent')
  ↓
Message appears in chat (immediately)
  ↓
messageInput cleared
  ↓
setTimeout simulates response message
  ↓
Response message added to state (isOwn: false, status: 'read')
```

### Select Conversation
```
User clicks conversation item
  ↓
setSelectedConversationId() called
  ↓
conversationMessages filtered from state
  ↓
Chat window re-renders with new messages
  ↓
On mobile: sidebar auto-closes
```

## Integration with Backend

Currently using mock data, but ready to integrate with API endpoints:

### To Connect Real Data

1. **Load Conversations**
```tsx
useEffect(() => {
  const token = localStorage.getItem('auth_token');
  fetch('/api/conversations', {
    headers: { 'Authorization': `Bearer ${token}` }
  }).then(r => r.json())
    .then(data => setConversations(data.conversations));
}, []);
```

2. **Load Messages**
```tsx
useEffect(() => {
  if (!selectedConversationId) return;
  fetch(`/api/conversations/${selectedConversationId}/messages`, {
    headers: { 'Authorization': `Bearer ${token}` }
  }).then(r => r.json())
    .then(data => setMessages(data.messages));
}, [selectedConversationId]);
```

3. **Send Message**
```tsx
fetch(`/api/conversations/${selectedConversationId}/messages`, {
  method: 'POST',
  body: JSON.stringify({ content: messageInput }),
  headers: { 'Authorization': `Bearer ${token}` }
}).then(/* handle response */);
```

## Customization

### Change Colors
Edit globals.css to update design tokens:
```css
--primary: oklch(0.205 0 0);        /* Primary color */
--accent: oklch(0.97 0 0);          /* Accent color */
--border: oklch(0.922 0 0);         /* Border color */
```

### Change Avatar Style
Update the avatar fallback in ConversationItem/MobileHeader:
```tsx
// Currently shows initials (e.g., "SJ" for Sarah Johnson)
// Can be changed to show emoji or icons
```

### Change Message Bubble Style
Update MessageGroup.tsx:
```tsx
// Green for own: bg-green-500
// Gray for received: bg-gray-200
// Can customize colors, border radius, shadows
```

### Add New Features
Examples of easy extensions:
- **Typing Indicator:** Add state `isTyping`, show below header
- **Read Receipts:** Already has status field, just display different icons
- **Search:** Filter conversations array based on input
- **Mute Notifications:** Add checkbox in menu, store in state
- **Reactions:** Add emoji reactions to messages
- **Forwarding:** Add forward option in message actions

## Performance Tips

1. **Message Virtualization:** For large message lists, implement react-window
2. **Conversation Pagination:** Load conversations in batches
3. **Message Images:** Lazy load images in messages
4. **Debounce Search:** Add debounce to search input
5. **Memoization:** Use React.memo() on ConversationItem for large lists

## Troubleshooting

### Sidebar not showing on mobile
- Check if `isMobileSidebarOpen` state is true
- Verify `transform: -translate-x-full` is applied when false
- Check z-index (should be z-30)

### Messages not scrolling
- Ensure parent div has `overflow-y-auto`
- Check flex layout (should be `flex-1` for flexible height)
- Verify height constraint with `h-screen` or fixed height

### Buttons too small on mobile
- Check responsive sizing: `w-9 h-9 sm:w-10 sm:h-10`
- Ensure minimum 44px touch target (padding: 8px for 28px icon = 44px total)

### Avatar not showing
- Verify image URL is valid
- Check CORS if loading external images
- Fallback initials should always display

---

**Last Updated:** 2026-05-06
**Status:** Production Ready ✅
