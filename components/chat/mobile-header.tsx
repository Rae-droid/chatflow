'use client';

import { ArrowLeft, Phone, Video, Search, MoreVertical } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface MobileHeaderProps {
  conversationId: string;
  name: string;
  avatar?: string;
  isOnline?: boolean;
  onBack: () => void;
  onCall?: () => void;
  onVideoCall?: () => void;
  onSearch?: () => void;
}

export function MobileHeader({
  name,
  avatar,
  isOnline = false,
  onBack,
  onCall,
  onVideoCall,
  onSearch,
}: MobileHeaderProps) {
  const initials = name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-border px-4 py-3 sm:px-6">
      <div className="flex items-center justify-between gap-3">
        {/* Back button and conversation info */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="flex-shrink-0 text-foreground hover:bg-muted md:hidden"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>

          <div className="flex items-center gap-3 flex-1 min-w-0">
            <Avatar className="w-10 h-10 flex-shrink-0">
              <AvatarImage src={avatar} alt={name} />
              <AvatarFallback className="bg-primary/10 text-primary font-semibold text-xs">
                {initials}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 min-w-0">
              <h2 className="text-sm font-semibold text-foreground truncate">
                {name}
              </h2>
              <p className={`text-xs ${isOnline ? 'text-primary' : 'text-muted-foreground'}`}>
                {isOnline ? 'Active now' : 'Offline'}
              </p>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {onCall && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onCall}
              className="w-9 h-9 text-muted-foreground hover:text-foreground hover:bg-muted"
            >
              <Phone className="w-4 h-4" />
            </Button>
          )}

          {onVideoCall && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onVideoCall}
              className="w-9 h-9 text-muted-foreground hover:text-foreground hover:bg-muted"
            >
              <Video className="w-4 h-4" />
            </Button>
          )}

          {onSearch && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onSearch}
              className="w-9 h-9 text-muted-foreground hover:text-foreground hover:bg-muted hidden sm:flex"
            >
              <Search className="w-4 h-4" />
            </Button>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="w-9 h-9 text-muted-foreground hover:text-foreground hover:bg-muted">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem className="cursor-pointer">View contact</DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer">Mute notifications</DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer text-destructive">Delete chat</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}
