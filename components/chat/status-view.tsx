'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Plus, ZapOff } from 'lucide-react';

interface StatusUpdate {
  id: string;
  user_id: string;
  userName: string;
  userAvatar?: string;
  content: string;
  created_at: string;
  expires_at: string;
  viewers_count: number;
}

interface StatusViewProps {
  onCreateStatus: () => void;
  onViewStatus: (statusId: string) => void;
}

export function StatusView({ onCreateStatus, onViewStatus }: StatusViewProps) {
  const [statuses, setStatuses] = useState<StatusUpdate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStatuses = async () => {
      try {
        const token = localStorage.getItem('auth_token');
        const res = await fetch('/api/status', {
          headers: {
            'Authorization': token ? `Bearer ${token}` : '',
          },
        });
        if (res.ok) {
          const data = await res.json();
          setStatuses(data.statuses || []);
        }
      } catch (error) {
        console.error('[v0] Error fetching statuses:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStatuses();
    const interval = setInterval(fetchStatuses, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-background">
      {/* Header */}
      <div className="border-b border-border px-6 py-5 bg-background sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-foreground">Status</h2>
          <Button
            onClick={onCreateStatus}
            size="icon"
            className="rounded-full h-10 w-10 bg-primary hover:bg-primary/90 text-white"
          >
            <Plus className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Status Updates List */}
      <ScrollArea className="flex-1">
        <div className="divide-y divide-border/50 p-4 space-y-3">
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              <p className="text-sm">Loading status updates...</p>
            </div>
          ) : statuses.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <ZapOff className="h-12 w-12 mx-auto opacity-30 mb-3" />
              <p className="font-medium text-sm">No status updates</p>
              <p className="text-xs mt-1">Share a status to stay connected</p>
            </div>
          ) : (
            statuses.map((status) => (
              <button
                key={status.id}
                onClick={() => onViewStatus(status.id)}
                className="w-full text-left p-3 rounded-2xl bg-muted hover:bg-muted/80 transition-colors active:bg-muted/60"
              >
                <div className="flex items-center gap-3">
                  <Avatar className="h-12 w-12 flex-shrink-0">
                    <AvatarImage src={status.userAvatar} />
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                      {status.userName.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-foreground text-sm truncate">
                      {status.userName}
                    </h3>
                    <p className="text-xs text-muted-foreground truncate line-clamp-1">
                      {status.content}
                    </p>
                  </div>

                  <div className="flex-shrink-0 text-right">
                    <p className="text-xs text-muted-foreground">
                      {new Date(status.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                    <p className="text-xs text-primary font-medium">
                      {status.viewers_count} views
                    </p>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
