'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { MoreVertical, Smile, Edit2, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface Message {
  id: string;
  sender_id: string;
  content: string;
  created_at: string;
  is_edited: boolean;
  edited_at?: string;
}

interface MessageActionsProps {
  message: Message;
  currentUserId: string;
  conversationId: string;
  onEdit?: (messageId: string, newContent: string) => void;
  onDelete?: (messageId: string) => void;
  onReact?: (messageId: string, emoji: string) => void;
}

const EMOJI_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🎉', '👏', '🔥'];

export function MessageActions({
  message,
  currentUserId,
  conversationId,
  onEdit,
  onDelete,
  onReact,
}: MessageActionsProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(message.content);

  const isOwnMessage = message.sender_id === currentUserId;

  const handleEdit = () => {
    if (editedContent.trim() && onEdit) {
      onEdit(message.id, editedContent);
      setIsEditing(false);
    }
  };

  const handleDeleteClick = () => {
    if (onDelete && window.confirm('Delete this message?')) {
      onDelete(message.id);
    }
  };

  if (isEditing && isOwnMessage) {
    return (
      <div className="flex gap-2 mt-2">
        <Input
          value={editedContent}
          onChange={(e) => setEditedContent(e.target.value)}
          placeholder="Edit message..."
          className="flex-1"
        />
        <Button
          size="sm"
          variant="outline"
          onClick={() => setIsEditing(false)}
          className="px-3"
        >
          Cancel
        </Button>
        <Button
          size="sm"
          onClick={handleEdit}
          className="px-3 bg-indigo-600 hover:bg-indigo-700 text-white"
        >
          Save
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
      {/* Reactions */}
      <Popover>
        <PopoverTrigger asChild>
          <Button
            size="sm"
            variant="ghost"
            className="h-6 w-6 p-0 text-gray-500 hover:text-gray-700"
            title="Add reaction"
          >
            <Smile className="h-4 w-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-64 p-2" align="end">
          <div className="grid grid-cols-4 gap-2">
            {EMOJI_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                onClick={() => {
                  onReact?.(message.id, emoji);
                }}
                className="text-2xl hover:bg-gray-100 rounded p-2 transition-colors"
              >
                {emoji}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>

      {/* More Actions */}
      {isOwnMessage && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              size="sm"
              variant="ghost"
              className="h-6 w-6 p-0 text-gray-500 hover:text-gray-700"
            >
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setIsEditing(true)}>
              <Edit2 className="h-4 w-4 mr-2" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={handleDeleteClick}
              className="text-red-600 focus:text-red-600"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
