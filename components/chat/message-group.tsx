'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MessageCircle, Check, CheckCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Message {
  id: string;
  content: string;
  timestamp: string;
  isOwn: boolean;
  status?: 'sent' | 'delivered' | 'read';
}

interface MessageGroupProps {
  messages: Message[];
  senderName: string;
  senderAvatar?: string;
  showAvatar?: boolean;
}

export function MessageGroup({
  messages,
  senderName,
  senderAvatar,
  showAvatar = true,
}: MessageGroupProps) {
  if (!messages.length) return null;

  const initials = senderName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const firstMessage = messages[0];

  return (
    <div className={cn('flex gap-2 mb-4', firstMessage.isOwn && 'flex-row-reverse')}>
      {showAvatar && (
        <div className="flex-shrink-0">
          {firstMessage.isOwn ? (
            <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center" />
          ) : (
            <Avatar className="w-8 h-8">
              <AvatarImage src={senderAvatar} alt={senderName} />
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
          )}
        </div>
      )}

      <div className={cn('flex flex-col gap-1', firstMessage.isOwn && 'items-end')}>
        {messages.map((message) => (
          <div key={message.id} className="flex items-end gap-1">
            <div
              className={cn(
                'rounded-lg px-3 py-2 max-w-xs sm:max-w-sm md:max-w-md lg:max-w-lg break-words',
                firstMessage.isOwn
                  ? 'bg-green-500 text-white rounded-br-none'
                  : 'bg-gray-200 text-gray-900 rounded-bl-none'
              )}
            >
              <p className="text-sm">{message.content}</p>
            </div>

            {firstMessage.isOwn && message.status && (
              <div className="flex-shrink-0 mb-1">
                {message.status === 'read' ? (
                  <CheckCheck className="w-4 h-4 text-blue-500" />
                ) : message.status === 'delivered' ? (
                  <CheckCheck className="w-4 h-4 text-gray-500" />
                ) : (
                  <Check className="w-4 h-4 text-gray-500" />
                )}
              </div>
            )}
          </div>
        ))}

        <span
          className={cn(
            'text-xs text-gray-500 mt-1',
            firstMessage.isOwn && 'text-right'
          )}
        >
          {messages[messages.length - 1].timestamp}
        </span>
      </div>
    </div>
  );
}
