'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

interface User {
  id: string;
  username: string;
  email: string;
  avatar_url?: string;
}

interface NewConversationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreateConversation: (conversation: any) => void;
}

export function NewConversationDialog({
  open,
  onOpenChange,
  onCreateConversation,
}: NewConversationDialogProps) {
  const [conversationType, setConversationType] = useState<'direct' | 'group'>('direct');
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [groupName, setGroupName] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    // Fetch all users
    const fetchUsers = async () => {
      try {
        const res = await fetch('/api/users');
        if (res.ok) {
          const data = await res.json();
          setUsers(data.users || []);
        }
      } catch (error) {
        console.error('[v0] Error fetching users:', error);
      } finally {
        setLoading(false);
      }
    };

    if (open) {
      fetchUsers();
    }
  }, [open]);

  const handleCreateConversation = async () => {
    if (selectedUsers.size === 0) {
      alert('Please select at least one user');
      return;
    }

    if (conversationType === 'group' && !groupName.trim()) {
      alert('Please enter a group name');
      return;
    }

    setCreating(true);
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: conversationType,
          name: conversationType === 'group' ? groupName : undefined,
          participantIds: Array.from(selectedUsers),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        onCreateConversation(data.conversation);
        
        // Reset form
        setSelectedUsers(new Set());
        setGroupName('');
        setConversationType('direct');
        onOpenChange(false);
      }
    } catch (error) {
      console.error('[v0] Error creating conversation:', error);
      alert('Failed to create conversation');
    } finally {
      setCreating(false);
    }
  };

  const filteredUsers = users.filter(user =>
    user.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleUser = (userId: string) => {
    const newSelected = new Set(selectedUsers);
    if (newSelected.has(userId)) {
      newSelected.delete(userId);
    } else {
      if (conversationType === 'direct' && newSelected.size >= 1) {
        newSelected.clear();
      }
      newSelected.add(userId);
    }
    setSelectedUsers(newSelected);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Start a Conversation</DialogTitle>
          <DialogDescription>
            {conversationType === 'direct'
              ? 'Select a user to start a direct message'
              : 'Create a group conversation with multiple users'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Conversation Type Selection */}
          <div className="space-y-3">
            <Label>Conversation Type</Label>
            <RadioGroup value={conversationType} onValueChange={(value: any) => {
              setConversationType(value);
              setSelectedUsers(new Set());
            }}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="direct" id="type-direct" />
                <Label htmlFor="type-direct" className="font-normal cursor-pointer">
                  Direct Message (1-to-1)
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="group" id="type-group" />
                <Label htmlFor="type-group" className="font-normal cursor-pointer">
                  Group Conversation
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Group Name (only for group conversations) */}
          {conversationType === 'group' && (
            <div className="space-y-2">
              <Label htmlFor="group-name">Group Name</Label>
              <Input
                id="group-name"
                placeholder="Enter group name"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
              />
            </div>
          )}

          {/* User Selection */}
          <div className="space-y-3">
            <Label htmlFor="search">
              {conversationType === 'direct' ? 'Select User' : 'Select Users'}
            </Label>
            <Input
              id="search"
              placeholder="Search by username or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />

            <div className="border rounded-lg p-4 max-h-64 overflow-y-auto space-y-2">
              {loading ? (
                <p className="text-center text-gray-500 py-4">Loading users...</p>
              ) : filteredUsers.length === 0 ? (
                <p className="text-center text-gray-500 py-4">No users found</p>
              ) : (
                filteredUsers.map((user) => (
                  <div key={user.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={user.id}
                      checked={selectedUsers.has(user.id)}
                      onCheckedChange={() => toggleUser(user.id)}
                      disabled={
                        conversationType === 'direct' &&
                        selectedUsers.size > 0 &&
                        !selectedUsers.has(user.id)
                      }
                    />
                    <Label
                      htmlFor={user.id}
                      className="font-normal cursor-pointer flex-1"
                    >
                      <div>
                        <p className="font-medium text-gray-900">{user.username}</p>
                        <p className="text-sm text-gray-500">{user.email}</p>
                      </div>
                    </Label>
                  </div>
                ))
              )}
            </div>

            {selectedUsers.size > 0 && (
              <div className="bg-indigo-50 p-3 rounded-lg">
                <p className="text-sm text-indigo-900">
                  {selectedUsers.size} {selectedUsers.size === 1 ? 'user' : 'users'} selected
                </p>
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={creating}
          >
            Cancel
          </Button>
          <Button
            onClick={handleCreateConversation}
            disabled={creating || selectedUsers.size === 0}
            className="bg-indigo-600 hover:bg-indigo-700"
          >
            {creating ? 'Creating...' : 'Create'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
