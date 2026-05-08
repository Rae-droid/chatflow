'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Search, MessageSquarePlus } from 'lucide-react';
import Link from 'next/link';

interface Conversation {
  id: string;
  name: string;
  type: 'direct' | 'group';
  avatar_url?: string;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount?: number;
}

interface SidebarProps {
  selectedConversation: string | null;
  onSelectConversation: (id: string) => void;
}

export function Sidebar({ selectedConversation, onSelectConversation }: SidebarProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch conversations from API
    const fetchConversations = async () => {
      try {
        const token = localStorage.getItem('auth_token');
        
        let conversations = [];
        
        // Try to fetch real conversations
        if (token) {
          try {
            const res = await fetch('/api/conversations', {
              headers: { 'Authorization': `Bearer ${token}` },
            });
            
            if (res.ok) {
              const data = await res.json();
              conversations = data.conversations || [];
            }
          } catch (apiError) {
            console.warn('[v0] Failed to fetch real conversations, showing demo only:', apiError);
          }
        }

        // Always add demo users as conversations for testing
        const demoAccounts: Conversation[] = [
          {
            id: 'demo-alice',
            name: 'Alice Johnson',
            avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alice',
            type: 'direct',
            lastMessage: 'Hey! How are you?',
            lastMessageTime: '2 mins',
          },
          {
            id: 'demo-bob',
            name: 'Bob Smith',
            avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Bob',
            type: 'direct',
            lastMessage: 'See you later!',
            lastMessageTime: '1 hour',
          },
          {
            id: 'demo-charlie',
            name: 'Charlie Brown',
            avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Charlie',
            type: 'direct',
            lastMessage: 'Thanks for the update',
            lastMessageTime: 'Yesterday',
          },
          {
            id: 'demo-diana',
            name: 'Diana Martinez',
            avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Diana',
            type: 'direct',
            lastMessage: 'Looking forward to it!',
            lastMessageTime: '2 days',
          },
          {
            id: 'demo-eve',
            name: 'Eve Wilson',
            avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Eve',
            type: 'direct',
            lastMessage: 'Perfect, let me know',
            lastMessageTime: '3 days',
          },
        ];

        // Combine real conversations with demo accounts
        const allConversations = [...conversations, ...demoAccounts];
        console.log('[v0] Loaded conversations:', allConversations.length);
        setConversations(allConversations);
      } catch (error) {
        console.error('[v0] Error in fetchConversations:', error);
        // Still show demo conversations even if there's an error
        const demoAccounts: Conversation[] = [
          {
            id: 'demo-alice',
            name: 'Alice Johnson',
            avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alice',
            type: 'direct',
            lastMessage: 'Hey! How are you?',
            lastMessageTime: '2 mins',
          },
          {
            id: 'demo-bob',
            name: 'Bob Smith',
            avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Bob',
            type: 'direct',
            lastMessage: 'See you later!',
            lastMessageTime: '1 hour',
          },
          {
            id: 'demo-charlie',
            name: 'Charlie Brown',
            avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Charlie',
            type: 'direct',
            lastMessage: 'Thanks for the update',
            lastMessageTime: 'Yesterday',
          },
          {
            id: 'demo-diana',
            name: 'Diana Martinez',
            avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Diana',
            type: 'direct',
            lastMessage: 'Looking forward to it!',
            lastMessageTime: '2 days',
          },
          {
            id: 'demo-eve',
            name: 'Eve Wilson',
            avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Eve',
            type: 'direct',
            lastMessage: 'Perfect, let me know',
            lastMessageTime: '3 days',
          },
        ];
        setConversations(demoAccounts);
      } finally {
        setLoading(false);
      }
    };

    fetchConversations();
  }, []);

  const filteredConversations = conversations.filter(conv =>
    conv.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <aside className="flex-1 md:flex-none md:w-96 border-r border-border bg-background flex flex-col h-full">
      {/* Search Box */}
      <div className="px-6 py-4 border-b border-border bg-background sticky top-0 z-10">
        <div className="relative">
          <Search className="absolute left-4 top-3.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search chats"
            className="pl-10 bg-muted text-foreground placeholder:text-muted-foreground border-0 rounded-full py-2.5 focus-visible:ring-1 focus-visible:ring-primary/30"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto">
        <div className="divide-y divide-border/50">
          {loading ? (
            <div className="text-center py-12 text-muted-foreground">
              <p className="font-medium text-sm">Loading conversations...</p>
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground px-6">
              <div className="mb-3">
                <MessageSquarePlus className="h-8 w-8 mx-auto opacity-40" />
              </div>
              <p className="font-medium text-sm">No conversations yet</p>
              <p className="text-xs mt-1">Start a new chat to begin messaging</p>
            </div>
          ) : (
            filteredConversations.map((conversation) => (
              <button
                key={conversation.id}
                onClick={() => onSelectConversation(conversation.id)}
                className={`w-full text-left px-4 py-3 transition-colors duration-150 hover:bg-muted/60 active:bg-muted border-b border-border/30 last:border-b-0 ${
                  selectedConversation === conversation.id
                    ? 'bg-muted/80'
                    : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="relative flex-shrink-0">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={conversation.avatar_url} />
                      <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                        {conversation.name.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    {/* Online status indicator */}
                    <div className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-primary border-2 border-white" />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-foreground truncate text-sm">
                      {conversation.name}
                    </h3>
                    {conversation.lastMessage && (
                      <p className="text-xs text-muted-foreground truncate leading-5">
                        {conversation.lastMessage}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                    {conversation.lastMessageTime && (
                      <span className="text-xs text-muted-foreground">
                        {conversation.lastMessageTime}
                      </span>
                    )}
                    {conversation.unreadCount && conversation.unreadCount > 0 && (
                      <span className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-primary text-white text-xs font-bold">
                        {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </aside>
  );
}
