'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Phone, Mail, MapPin, Calendar } from 'lucide-react';

interface User {
  id: string;
  username: string;
  display_name: string;
  avatar_url?: string;
  bio?: string;
  status: 'online' | 'offline' | 'away';
  phone_number?: string;
  created_at?: string;
}

interface UserProfileDialogProps {
  user: User | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UserProfileDialog({
  user,
  open,
  onOpenChange,
}: UserProfileDialogProps) {
  if (!user) return null;

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online':
        return 'bg-green-500';
      case 'away':
        return 'bg-yellow-500';
      case 'offline':
        return 'bg-gray-400';
      default:
        return 'bg-gray-400';
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-background">
        <DialogHeader>
          <DialogTitle>User Profile</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center space-y-4">
          {/* Avatar with status indicator */}
          <div className="relative">
            <Avatar className="h-24 w-24">
              <AvatarImage src={user.avatar_url} alt={user.display_name} />
              <AvatarFallback className="bg-gradient-to-br from-emerald-400 to-emerald-600 text-white text-lg font-semibold">
                {getInitials(user.display_name || user.username)}
              </AvatarFallback>
            </Avatar>
            {/* Status indicator ring */}
            <div
              className={`absolute bottom-0 right-0 h-6 w-6 rounded-full border-4 border-background ${getStatusColor(
                user.status
              )}`}
            />
          </div>

          {/* User name and status */}
          <div className="text-center">
            <h2 className="text-2xl font-bold text-foreground">
              {user.display_name || user.username}
            </h2>
            <div className="mt-2 flex items-center justify-center gap-2">
              <Badge
                variant="secondary"
                className={`capitalize ${
                  user.status === 'online'
                    ? 'bg-green-100 text-green-800'
                    : user.status === 'away'
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-gray-100 text-gray-800'
                }`}
              >
                {user.status}
              </Badge>
            </div>
          </div>

          <Separator className="my-4" />

          {/* User bio */}
          {user.bio && (
            <div className="w-full text-center">
              <p className="text-sm text-muted-foreground italic">
                &quot;{user.bio}&quot;
              </p>
              <Separator className="my-4" />
            </div>
          )}

          {/* User information */}
          <div className="w-full space-y-3">
            {user.phone_number && (
              <div className="flex items-center gap-3 rounded-lg bg-muted p-3">
                <Phone className="h-5 w-5 text-emerald-600" />
                <div>
                  <p className="text-xs text-muted-foreground">Phone</p>
                  <p className="text-sm font-medium">{user.phone_number}</p>
                </div>
              </div>
            )}

            {user.username && (
              <div className="flex items-center gap-3 rounded-lg bg-muted p-3">
                <Mail className="h-5 w-5 text-emerald-600" />
                <div>
                  <p className="text-xs text-muted-foreground">Username</p>
                  <p className="text-sm font-medium">@{user.username}</p>
                </div>
              </div>
            )}

            {user.created_at && (
              <div className="flex items-center gap-3 rounded-lg bg-muted p-3">
                <Calendar className="h-5 w-5 text-emerald-600" />
                <div>
                  <p className="text-xs text-muted-foreground">Joined</p>
                  <p className="text-sm font-medium">
                    {formatDate(user.created_at)}
                  </p>
                </div>
              </div>
            )}
          </div>

          <Separator className="my-4" />

          {/* Action buttons */}
          <div className="flex w-full gap-2">
            <Button className="flex-1 bg-emerald-600 hover:bg-emerald-700">
              Message
            </Button>
            <Button variant="outline" className="flex-1">
              Block
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
