'use client';

import { useState, useEffect } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';

interface User {
  id: string;
  username: string;
  display_name: string;
  avatar_url?: string;
  status: 'online' | 'offline' | 'away';
}

interface StatusUpdate {
  id: string;
  user_id: string;
  content: string;
  media_url?: string;
  created_at: string;
  viewed: boolean;
}

interface StatusCirclesProps {
  users: User[];
  onStatusClick: (userId: string) => void;
  viewedStatuses: Set<string>;
}

export function StatusCircles({
  users,
  onStatusClick,
  viewedStatuses,
}: StatusCirclesProps) {
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase();
  };

  return (
    <ScrollArea className="w-full whitespace-nowrap">
      <div className="flex gap-4 pb-4">
        {/* My Status */}
        <div className="flex flex-col items-center gap-2">
          <div className="relative h-16 w-16 flex-shrink-0">
            <Avatar className="h-16 w-16 border-2 border-emerald-600">
              <AvatarImage src="" alt="My Status" />
              <AvatarFallback className="bg-emerald-600 text-white text-xs font-bold">
                ME
              </AvatarFallback>
            </Avatar>
            <div className="absolute bottom-0 right-0 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white">
              <span className="text-xs font-bold">+</span>
            </div>
          </div>
          <p className="text-xs font-medium text-center">My Status</p>
        </div>

        {/* Other Users' Status */}
        {users.map((user) => {
          const isViewed = viewedStatuses.has(user.id);
          return (
            <div
              key={user.id}
              className="flex flex-col items-center gap-2 cursor-pointer"
              onClick={() => onStatusClick(user.id)}
            >
              <div
                className={`relative h-16 w-16 flex-shrink-0 rounded-full p-1 ${
                  isViewed
                    ? 'bg-gray-300'
                    : 'bg-gradient-to-br from-emerald-400 to-emerald-600'
                }`}
              >
                <Avatar className="h-full w-full border-2 border-background">
                  <AvatarImage src={user.avatar_url} alt={user.display_name} />
                  <AvatarFallback className="bg-muted text-muted-foreground text-xs font-bold">
                    {getInitials(user.display_name || user.username)}
                  </AvatarFallback>
                </Avatar>
              </div>
              <p className="text-xs font-medium text-center line-clamp-2 w-16">
                {user.display_name || user.username}
              </p>
            </div>
          );
        })}
      </div>
    </ScrollArea>
  );
}
