'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Group {
  id: string;
  name: string;
  avatar_url?: string;
  member_count: number;
  lastMessage?: string;
  lastMessageTime?: string;
}

interface GroupsViewProps {
  onSelectGroup: (groupId: string) => void;
  selectedGroup?: string;
}

export function GroupsView({ onSelectGroup, selectedGroup }: GroupsViewProps) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [filteredGroups, setFilteredGroups] = useState<Group[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const token = localStorage.getItem('auth_token');
        const res = await fetch('/api/conversations?type=group', {
          headers: {
            'Authorization': token ? `Bearer ${token}` : '',
          },
        });
        if (res.ok) {
          const data = await res.json();
          setGroups(data.conversations || []);
          setFilteredGroups(data.conversations || []);
        }
      } catch (error) {
        console.error('[v0] Error fetching groups:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchGroups();
  }, []);

  useEffect(() => {
    if (searchQuery.trim()) {
      setFilteredGroups(
        groups.filter((group) =>
          group.name.toLowerCase().includes(searchQuery.toLowerCase())
        )
      );
    } else {
      setFilteredGroups(groups);
    }
  }, [searchQuery, groups]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-background">
      {/* Header */}
      <div className="border-b border-border px-4 py-4">
        <h2 className="text-lg font-bold text-foreground mb-4">Groups</h2>
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search groups"
            className="pl-10 bg-muted border-0 rounded-full"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Groups List */}
      <ScrollArea className="flex-1">
        <div className="divide-y divide-border/50">
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              <p className="text-sm">Loading groups...</p>
            </div>
          ) : filteredGroups.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground px-6">
              <p className="font-medium text-sm">No groups yet</p>
              <p className="text-xs mt-1">Create a group to start collaborating</p>
            </div>
          ) : (
            filteredGroups.map((group) => (
              <button
                key={group.id}
                onClick={() => onSelectGroup(group.id)}
                className={cn(
                  'w-full text-left px-4 py-3 transition-colors duration-150 hover:bg-muted/60 border-b border-border/30 last:border-b-0',
                  selectedGroup === group.id ? 'bg-muted/80' : ''
                )}
              >
                <div className="flex items-center gap-3">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={group.avatar_url} />
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                      {group.name.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-foreground truncate text-sm">
                      {group.name}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {group.member_count} member{group.member_count !== 1 ? 's' : ''}
                    </p>
                  </div>

                  {group.lastMessageTime && (
                    <span className="text-xs text-muted-foreground">
                      {group.lastMessageTime}
                    </span>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
