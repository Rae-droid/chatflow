'use client';

import { Button } from '@/components/ui/button';
import { MessageCircle, Users, User, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

export type TabType = 'chats' | 'groups' | 'status' | 'profile';

interface BottomNavigationProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
  unreadCount?: number;
}

export function BottomNavigation({ activeTab, onTabChange, unreadCount = 0 }: BottomNavigationProps) {
  const tabs: Array<{ id: TabType; label: string; icon: React.ReactNode }> = [
    { id: 'chats', label: 'Chats', icon: <MessageCircle className="w-6 h-6" /> },
    { id: 'groups', label: 'Groups', icon: <Users className="w-6 h-6" /> },
    { id: 'status', label: 'Status', icon: <Zap className="w-6 h-6" /> },
    { id: 'profile', label: 'Profile', icon: <User className="w-6 h-6" /> },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 md:hidden bg-white border-t border-border shadow-lg">
      <div className="flex items-center h-16 px-0">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              'flex-1 flex flex-col items-center justify-center gap-1 py-2 transition-colors duration-200 relative',
              activeTab === tab.id
                ? 'text-primary'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {/* Icon */}
            <div className="relative">
              {tab.icon}
              {/* Unread indicator for chats tab */}
              {tab.id === 'chats' && unreadCount > 0 && (
                <span className="absolute -top-2 -right-2 flex items-center justify-center h-5 w-5 bg-primary text-white text-xs font-bold rounded-full">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </div>
            {/* Label */}
            <span className="text-xs font-medium">{tab.label}</span>
            {/* Active indicator line */}
            {activeTab === tab.id && (
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-t" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
