'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Send, Paperclip, Smile, Phone, Video, Check, CheckCheck, MessageCircle } from 'lucide-react';
import { useSocket } from '@/hooks/use-socket';
import { MessageActions } from './message-actions';
import { FileUpload } from './file-upload';
import { MediaDisplay } from './media-display';
import { VoiceRecorder } from './voice-recorder';
import { VoicePlayer } from './voice-player';
import { MobileHeader } from './mobile-header';

interface Message {
  id: string;
  sender_id: string;
  content: string;
  created_at: string;
  is_edited: boolean;
  edited_at?: string;
  senderName?: string;
  senderAvatar?: string;
  attachments?: any[];
  voiceMessage?: any;
}

interface ChatWindowProps {
  conversationId: string;
}

interface ConversationDetails {
  id: string;
  name: string;
  avatar_url?: string;
  type: 'direct' | 'group';
  is_online?: boolean;
}

export function ChatWindow({ conversationId }: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
  const [currentUserId, setCurrentUserId] = useState<string>('');
  const [conversation, setConversation] = useState<ConversationDetails | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  const { socket, isConnected } = useSocket();

  // Get current user
  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        setCurrentUserId(payload.userId);
      } catch (error) {
        console.error('[v0] Error decoding token:', error);
      }
    }
  }, []);

  // Fetch conversation details and messages
  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('auth_token');
        
        // Fetch conversation details
        const conversationRes = await fetch(`/api/conversations/${conversationId}/details`, {
          headers: {
            'Authorization': token ? `Bearer ${token}` : '',
          },
        });
        if (conversationRes.ok) {
          const data = await conversationRes.json();
          setConversation(data.conversation);
        }
        
        // Fetch messages
        const messagesRes = await fetch(`/api/conversations/${conversationId}/messages`, {
          headers: {
            'Authorization': token ? `Bearer ${token}` : '',
          },
        });
        if (messagesRes.ok) {
          const data = await messagesRes.json();
          setMessages(data.messages || []);
        }
      } catch (error) {
        console.error('[v0] Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [conversationId]);

  // Socket event listeners
  useEffect(() => {
    if (!socket || !isConnected) return;

    // Join conversation
    socket.emit('join-conversation', conversationId);

    // Listen for new messages
    socket.on('new-message', (message: Message) => {
      if (message.conversation_id === conversationId) {
        setMessages((prev) => [...prev, message]);
      }
    });

    // Listen for typing
    socket.on('user-typing', (data: { userId: string; username: string }) => {
      setTypingUsers((prev) => new Set([...prev, data.userId]));
    });

    // Listen for stop typing
    socket.on('user-stop-typing', (data: { userId: string }) => {
      setTypingUsers((prev) => {
        const newSet = new Set(prev);
        newSet.delete(data.userId);
        return newSet;
      });
    });

    // Listen for message edits
    socket.on('message-edited', (data: { messageId: string; content: string }) => {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === data.messageId
            ? { ...msg, content: data.content, is_edited: true }
            : msg
        )
      );
    });

    // Listen for message deletes
    socket.on('message-deleted', (data: { messageId: string }) => {
      setMessages((prev) => prev.filter((msg) => msg.id !== data.messageId));
    });

    return () => {
      socket.off('new-message');
      socket.off('user-typing');
      socket.off('user-stop-typing');
      socket.off('message-edited');
      socket.off('message-deleted');
      socket.emit('leave-conversation', conversationId);
    };
  }, [socket, isConnected, conversationId]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleEditMessage = async (messageId: string, newContent: string) => {
    try {
      const token = localStorage.getItem('auth_token');
      const res = await fetch(`/api/messages/${messageId}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({ content: newContent }),
      });

      if (res.ok) {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === messageId
              ? { ...msg, content: newContent, is_edited: true }
              : msg
          )
        );

        if (socket && isConnected) {
          socket.emit('edit-message', {
            conversationId,
            messageId,
            content: newContent,
          });
        }
      }
    } catch (error) {
      console.error('[v0] Error editing message:', error);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    try {
      const token = localStorage.getItem('auth_token');
      const res = await fetch(`/api/messages/${messageId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
        },
      });

      if (res.ok) {
        setMessages((prev) => prev.filter((msg) => msg.id !== messageId));

        if (socket && isConnected) {
          socket.emit('delete-message', {
            conversationId,
            messageId,
          });
        }
      }
    } catch (error) {
      console.error('[v0] Error deleting message:', error);
    }
  };

  const handleReactMessage = async (messageId: string, emoji: string) => {
    try {
      const token = localStorage.getItem('auth_token');
      const res = await fetch(`/api/messages/${messageId}/reactions`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({ emoji }),
      });

      if (res.ok) {
        if (socket && isConnected) {
          socket.emit('add-reaction', {
            conversationId,
            messageId,
            emoji,
          });
        }
      }
    } catch (error) {
      console.error('[v0] Error reacting to message:', error);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!messageInput.trim()) return;

    const content = messageInput;
    setMessageInput('');
    setSending(true);

    try {
      const token = localStorage.getItem('auth_token');
      const res = await fetch(`/api/conversations/${conversationId}/messages`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({ content }),
      });

      if (res.ok) {
        const data = await res.json();
        const message = data.message;
        
        // Emit socket event for real-time broadcast
        if (socket && isConnected) {
          socket.emit('send-message', {
            conversationId,
            content: message.content,
            messageId: message.id,
          });
        }

        // Add to local messages if not already there (socket might add it)
        setMessages((prev) => {
          const exists = prev.some((m) => m.id === message.id);
          return exists ? prev : [...prev, message];
        });
      }
    } catch (error) {
      console.error('[v0] Error sending message:', error);
      // Re-add message input on error
      setMessageInput(content);
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-gray-500">Loading messages...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-white/50">
      {/* Mobile Header */}
      {conversation && (
        <MobileHeader
          name={conversation.name}
          avatar={conversation.avatar_url}
          initials={conversation.name.slice(0, 2).toUpperCase()}
          isOnline={conversation.is_online || false}
          onBack={() => {
            // Back button functionality handled by parent
            window.history.back();
          }}
        />
      )}

      {/* Messages Area */}
      <div className="flex-1 px-4 md:px-6 py-6 space-y-4 overflow-y-auto">
        <div className="space-y-4 max-w-4xl mx-auto">
          {messages.length === 0 ? (
            <div className="flex items-center justify-center h-full py-12">
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                  <MessageCircle className="h-8 w-8 text-muted-foreground opacity-50" />
                </div>
                <p className="text-muted-foreground font-medium">No messages yet</p>
                <p className="text-xs text-muted-foreground mt-1">Start the conversation</p>
              </div>
            </div>
          ) : (
            messages.map((message) => {
              const isOwn = message.sender_id === currentUserId;
              return (
                <div
                  key={message.id}
                  className={`group flex gap-3 ${isOwn ? 'justify-end' : 'justify-start'}`}
                >
                  {!isOwn && (
                    <Avatar className="h-8 w-8 flex-shrink-0 mt-1">
                      <AvatarImage src={message.senderAvatar} />
                      <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                        {message.senderName?.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  
                  <div className={`flex flex-col gap-1 max-w-xs md:max-w-md ${isOwn ? 'items-end' : 'items-start'}`}>
                    {!isOwn && (
                      <span className="text-xs font-semibold text-muted-foreground px-3 py-0.5">
                        {message.senderName}
                      </span>
                    )}
                    
                    <div
                      className={`rounded-2xl px-4 py-2.5 break-words shadow-sm transition-all ${
                        isOwn
                          ? 'bg-primary text-white rounded-br-none'
                          : 'bg-white text-foreground rounded-bl-none border border-border'
                      }`}
                    >
                      {/* Media Display */}
                      {message.attachments && message.attachments.length > 0 && (
                        <MediaDisplay attachments={message.attachments} />
                      )}

                      {/* Voice Message */}
                      {message.voiceMessage && (
                        <VoicePlayer voiceMessage={message.voiceMessage} />
                      )}

                      <p className="text-sm leading-normal">{message.content}</p>

                      <div className={`flex items-center justify-end gap-1 mt-1 text-xs ${isOwn ? 'text-white/80' : 'text-muted-foreground'}`}>
                        <span>
                          {new Date(message.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        {isOwn && (
                          <CheckCheck className="h-3.5 w-3.5" />
                        )}
                      </div>
                      {message.is_edited && (
                        <p className={`text-xs mt-1 ${isOwn ? 'text-white/70' : 'text-muted-foreground'}`}>(edited)</p>
                      )}
                    </div>
                    
                    {/* Message Actions */}
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                      <MessageActions
                        message={message}
                        currentUserId={currentUserId}
                        conversationId={conversationId}
                        onEdit={handleEditMessage}
                        onDelete={handleDeleteMessage}
                        onReact={handleReactMessage}
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {/* Typing Indicator */}
          {typingUsers.size > 0 && (
            <div className="flex gap-3 items-center text-sm text-muted-foreground">
              <div className="flex gap-1">
                <div className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce" />
                <div className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce delay-100" />
                <div className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce delay-200" />
              </div>
              <span>
                {Array.from(typingUsers).join(', ')} {typingUsers.size === 1 ? 'is' : 'are'} typing...
              </span>
            </div>
          )}

          <div ref={scrollRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="border-t border-border bg-white/80 backdrop-blur-sm px-4 md:px-6 py-4">
        <form onSubmit={handleSendMessage} className="flex items-end gap-2 max-w-4xl mx-auto">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="text-primary hover:bg-primary/10 flex-shrink-0"
          >
            <Paperclip className="h-5 w-5" />
          </Button>

          <Input
            value={messageInput}
            onChange={(e) => {
              setMessageInput(e.target.value);
              
              // Emit typing event
              if (socket && isConnected) {
                socket.emit('user-typing', conversationId);
              }

              // Debounce stop typing
              if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
              }
              typingTimeoutRef.current = setTimeout(() => {
                if (socket && isConnected) {
                  socket.emit('user-stop-typing', conversationId);
                }
              }, 1000);
            }}
            placeholder="Message"
            className="flex-1 rounded-full bg-muted text-foreground border-0 placeholder:text-muted-foreground/60 focus-visible:ring-1 focus-visible:ring-primary/30 py-2.5 px-4"
            disabled={sending}
          />

          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="text-primary hover:bg-primary/10 flex-shrink-0"
          >
            <Smile className="h-5 w-5" />
          </Button>

          <VoiceRecorder
            conversationId={conversationId}
            onVoiceSent={(message) => {
              setMessages([...messages, message]);
            }}
          />

          <Button
            type="submit"
            size="icon"
            disabled={sending || !messageInput.trim()}
            className="bg-primary hover:bg-primary/90 text-white flex-shrink-0 rounded-full h-10 w-10 shadow-md hover:shadow-lg transition-all"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
