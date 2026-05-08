'use client';

import { useState } from 'react';
import { Menu, Plus, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Settings, LogOut, Zap } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';

export type ChatFilterTab = 'all' | 'read' | 'more';

interface MobileChatsHeaderProps {
  onMenuClick: () => void;
  onPlusClick: () => void;
  activeTab: ChatFilterTab;
  onTabChange: (tab: ChatFilterTab) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onLogout: () => void;
  onStatusUpdate?: () => void;
}

export function MobileChatsHeader({
  onMenuClick,
  onPlusClick,
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  onLogout,
  onStatusUpdate,
}: MobileChatsHeaderProps) {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const tabs: Array<{ id: ChatFilterTab; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'read', label: 'Read' },
    { id: 'more', label: 'More' },
  ];

  return (
    <div className="bg-background border-b border-border sticky top-0 z-50">
      {/* Header with Menu and Plus buttons */}
      <div className="flex items-center justify-between px-4 py-3 gap-3">
        {/* Menu Button (3 dots) */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="text-foreground hover:bg-muted w-10 h-10 flex-shrink-0"
            >
              <Menu className="w-6 h-6" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-48">
            {onStatusUpdate && (
              <>
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={onStatusUpdate}
                >
                  <Zap className="w-4 h-4 mr-3" />
                  Update Status
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}
            <DropdownMenuItem
              className="cursor-pointer"
              onClick={() => router.push('/settings')}
            >
              <Settings className="w-4 h-4 mr-3" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={onLogout}
              className="cursor-pointer text-destructive focus:text-destructive"
            >
              <LogOut className="w-4 h-4 mr-3" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* App Title / Search Field */}
        {!isSearchOpen ? (
          <h1 className="text-xl font-bold text-foreground flex-1">ChatFlow</h1>
        ) : (
          <div className="flex-1 flex items-center gap-2">
            <Search className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            <Input
              autoFocus
              type="text"
              placeholder="Search chats..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="flex-1 bg-transparent border-0 text-sm placeholder:text-muted-foreground focus-visible:ring-0 p-0 h-auto"
            />
          </div>
        )}

        {/* Search and Plus Buttons */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {isSearchOpen ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setIsSearchOpen(false);
                onSearchChange('');
              }}
              className="text-foreground hover:bg-muted w-10 h-10"
            >
              <X className="w-5 h-5" />
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsSearchOpen(true)}
              className="text-foreground hover:bg-muted w-10 h-10"
            >
              <Search className="w-5 h-5" />
            </Button>
          )}

          {/* Plus Button (New Chat) */}
          <Button
            variant="ghost"
            size="icon"
            onClick={onPlusClick}
            className="text-foreground hover:bg-muted w-10 h-10"
          >
            <Plus className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Search Bar (if not using inline search) */}
      {!isSearchOpen && (
        <div className="px-4 py-2 border-b border-border/50">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search chats"
              className="pl-10 bg-muted text-foreground placeholder:text-muted-foreground border-0 rounded-full py-2 text-sm focus-visible:ring-1 focus-visible:ring-primary/30"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex gap-1 px-4 py-2 overflow-x-auto scrollbar-hide border-b border-border/50">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap flex-shrink-0 ${
              activeTab === tab.id
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-foreground hover:bg-muted/80'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  );
}
