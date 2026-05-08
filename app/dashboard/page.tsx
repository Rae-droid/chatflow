'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/hooks/use-toast';
import { Sidebar } from '@/components/chat/sidebar';
import { ChatWindow } from '@/components/chat/chat-window';
import { MobileHeader } from '@/components/chat/mobile-header';
import { MobileChatsHeader, type ChatFilterTab } from '@/components/chat/mobile-chats-header';
import { StatusCircles } from '@/components/chat/status-circles';
import { StatusUpdateDialog } from '@/components/chat/status-update-dialog';
import { StatusViewer } from '@/components/chat/status-viewer';
import { NewConversationDialog } from '@/components/chat/new-conversation-dialog';
import { ContactSelector } from '@/components/chat/contact-selector';
import { BottomNavigation, type TabType } from '@/components/chat/bottom-navigation';
import { GroupsView } from '@/components/chat/groups-view';
import { StatusView } from '@/components/chat/status-view';
import { ProfileView } from '@/components/chat/profile-view';
import {
  Plus,
  LogOut,
  Menu,
  Settings,
  MessageCircle,
  Image as ImageIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface User {
  id: string;
  username: string;
  display_name: string;
  avatar_url?: string;
  bio?: string;
  status: 'online' | 'offline' | 'away';
  phone_number?: string;
}

interface StatusUpdate {
  id: string;
  user_id: string;
  content: string;
  media_url?: string;
  text_color: string;
  background_color: string;
  created_at: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const { toast } = useToast();
  
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [statusUpdateOpen, setStatusUpdateOpen] = useState(false);
  const [statusViewerOpen, setStatusViewerOpen] = useState(false);
  const [newConversationOpen, setNewConversationOpen] = useState(false);
  const [contactSelectorOpen, setContactSelectorOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<TabType>('chats');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [statusUpdates, setStatusUpdates] = useState<StatusUpdate[]>([]);
  const [viewedStatuses, setViewedStatuses] = useState<Set<string>>(new Set());
  const [contacts, setContacts] = useState<User[]>([]);
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [chatFilterTab, setChatFilterTab] = useState<ChatFilterTab>('all');
  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);

  // Fetch status updates
  useEffect(() => {
    const fetchStatuses = async () => {
      try {
        const token = localStorage.getItem('auth_token');
        const res = await fetch('/api/status', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setStatusUpdates(data || []);
        }
      } catch (error) {
        console.error('[v0] Error fetching statuses:', error);
      }
    };

    fetchStatuses();
  }, []);

  // Handle status upload
  const handleStatusSubmit = async (data: any) => {
    try {
      const token = localStorage.getItem('auth_token');
      const res = await fetch('/api/status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        toast({
          title: 'Status Posted',
          description: 'Your status will expire in 24 hours',
        });
        // Refresh statuses
        const refreshRes = await fetch('/api/status', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (refreshRes.ok) {
          setStatusUpdates(await refreshRes.json());
        }
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to post status',
        variant: 'destructive',
      });
    }
  };

  // Handle status viewed
  const handleStatusViewed = async (statusId: string) => {
    try {
      const token = localStorage.getItem('auth_token');
      await fetch(`/api/status/${statusId}/viewers`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      setViewedStatuses((prev) => new Set([...prev, statusId]));
    } catch (error) {
      console.error('[v0] Error marking status as viewed:', error);
    }
  };

  // Handle profile view
  const handleViewProfile = (user: User) => {
    setProfileUser(user);
    setProfileOpen(true);
  };

  // Handle logout
  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/auth/phone-login');
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to logout',
        variant: 'destructive',
      });
    }
  };

  // Close mobile sidebar when selecting a conversation
  useEffect(() => {
    setIsMobileSidebarOpen(false);
  }, [selectedConversationId]);

  return (
    <div className="h-screen flex flex-col md:flex-row overflow-hidden bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex md:w-96 bg-background border-r border-border flex-col">
        {/* Desktop Sidebar Header with User Menu */}
        <div className="border-b border-border px-6 py-5 bg-background">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl font-bold text-foreground">ChatFlow</h1>
            <div className="flex items-center gap-2">
              <Button 
                size="icon" 
                variant="ghost" 
                className="text-muted-foreground hover:text-foreground hover:bg-muted"
                onClick={() => setNewConversationOpen(true)}
              >
                <Plus className="w-5 h-5" />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="icon" variant="ghost" className="text-muted-foreground hover:text-foreground hover:bg-muted">
                    <Menu className="w-5 h-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem className="cursor-pointer" onClick={() => router.push('/settings')}>
                    <Settings className="w-4 h-4 mr-2" />
                    Settings
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-destructive">
                    <LogOut className="w-4 h-4 mr-2" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Status Section */}
          <div className="space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Status
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setStatusUpdateOpen(true)}
                className="flex-1 flex flex-col items-center gap-2.5 p-3 rounded-2xl bg-muted hover:bg-muted/70 transition-all duration-200 active:scale-95"
              >
                <div className="h-14 w-14 rounded-full bg-primary text-white flex items-center justify-center shadow-sm">
                  <Plus className="h-6 w-6" />
                </div>
                <p className="text-xs font-medium leading-tight">My Status</p>
              </button>

              {statusUpdates.length > 0 && (
                <button
                  onClick={() => setStatusViewerOpen(true)}
                  className="flex-1 flex flex-col items-center gap-2.5 p-3 rounded-2xl bg-muted hover:bg-muted/70 transition-all duration-200 active:scale-95"
                >
                  <div className="h-14 w-14 rounded-full bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center text-white shadow-sm">
                    <MessageCircle className="h-6 w-6" />
                  </div>
                  <p className="text-xs font-medium leading-tight">View</p>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Desktop Sidebar content */}
        <Sidebar
          selectedConversation={selectedConversationId}
          onSelectConversation={(id) => {
            setSelectedConversationId(id);
          }}
        />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden bg-gradient-to-b from-background via-background to-muted/5 relative md:pb-0 pb-16">
        {/* Desktop View - Show Sidebar + Chat */}
        <div className="hidden md:flex flex-1 overflow-hidden">
          {selectedConversationId ? (
            <ChatWindow conversationId={selectedConversationId} />
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center space-y-3">
                <div className="flex justify-center mb-4">
                  <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center">
                    <MessageCircle className="h-10 w-10 text-muted-foreground opacity-60" />
                  </div>
                </div>
                <p className="text-foreground font-medium text-lg">
                  Select a conversation to start chatting
                </p>
                <p className="text-muted-foreground text-sm max-w-xs mx-auto">
                  Choose a chat from the list or create a new conversation to begin messaging
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Mobile View - Tab-based Navigation */}
        <div className="md:hidden flex-1 overflow-hidden flex flex-col">
          {mobileTab === 'chats' && (
            <>
              {selectedConversationId ? (
                <>
                  <div className="flex items-center gap-2 border-b border-border px-4 py-3 bg-background">
                    <Button 
                      size="icon" 
                      variant="ghost"
                      onClick={() => setSelectedConversationId(null)}
                      className="text-muted-foreground hover:text-foreground hover:bg-muted"
                    >
                      <Menu className="w-5 h-5" />
                    </Button>
                    <h2 className="flex-1 font-semibold">Chats</h2>
                  </div>
                  <ChatWindow conversationId={selectedConversationId} />
                </>
              ) : (
                // Show mobile chats header with sidebar
                <>
                  <MobileChatsHeader
                    onMenuClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
                    onPlusClick={() => setNewConversationOpen(true)}
                    activeTab={chatFilterTab}
                    onTabChange={setChatFilterTab}
                    searchQuery={chatSearchQuery}
                    onSearchChange={setChatSearchQuery}
                    onLogout={handleLogout}
                    onStatusUpdate={() => setStatusUpdateOpen(true)}
                  />
                  <div className="flex-1 relative overflow-hidden">
                    {isMobileSidebarOpen && (
                      <div
                        className="fixed inset-0 bg-black/40 z-20 md:hidden"
                        onClick={() => setIsMobileSidebarOpen(false)}
                      />
                    )}
                    <div
                      className={cn(
                        'absolute inset-y-0 left-0 w-full md:relative md:inset-auto md:w-96 bg-background border-r border-border flex flex-col z-30 transition-transform duration-300 md:translate-x-0',
                        isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
                      )}
                    >
                      <Sidebar
                        selectedConversation={selectedConversationId}
                        onSelectConversation={(id) => {
                          setSelectedConversationId(id);
                          setIsMobileSidebarOpen(false);
                        }}
                      />
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {mobileTab === 'groups' && (
            <GroupsView
              selectedGroup={selectedGroupId}
              onSelectGroup={(groupId) => {
                setSelectedGroupId(groupId);
                // In a real app, you'd navigate to the group chat here
              }}
            />
          )}

          {mobileTab === 'status' && (
            <StatusView
              onCreateStatus={() => setStatusUpdateOpen(true)}
              onViewStatus={(statusId) => setStatusViewerOpen(true)}
            />
          )}

          {mobileTab === 'profile' && (
            <ProfileView
              onLogout={handleLogout}
            />
          )}
        </div>
      </div>

      {/* Status Dialogs */}
      <StatusUpdateDialog
        open={statusUpdateOpen}
        onOpenChange={setStatusUpdateOpen}
        onSubmit={handleStatusSubmit}
      />

      <StatusViewer
        open={statusViewerOpen}
        onOpenChange={setStatusViewerOpen}
        statusUpdates={statusUpdates}
        onStatusViewed={handleStatusViewed}
      />

      <NewConversationDialog
        open={newConversationOpen}
        onOpenChange={setNewConversationOpen}
        onCreateConversation={(conversation) => {
          setNewConversationOpen(false);
          setSelectedConversationId(conversation.id);
          toast({
            title: "Success",
            description: `Chat with ${conversation.name} created!`,
          });
        }}
      />

      <ContactSelector
        open={contactSelectorOpen}
        onOpenChange={setContactSelectorOpen}
        onSelectContact={async (contact) => {
          try {
            const res = await fetch('/api/conversations', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                type: 'direct',
                participant_ids: [contact.id],
              }),
            });

            if (res.ok) {
              const data = await res.json();
              setSelectedConversationId(data.conversation.id);
              setMobileTab('chats');
              toast({
                title: "Success",
                description: `Chat with ${contact.name} created!`,
              });
            } else {
              toast({
                title: "Error",
                description: "Failed to create conversation",
                variant: "destructive",
              });
            }
          } catch (error) {
            console.error('[v0] Error creating conversation:', error);
            toast({
              title: "Error",
              description: "Failed to create conversation",
              variant: "destructive",
            });
          }
        }}
      />

      {/* Bottom Navigation for Mobile */}
      <BottomNavigation
        activeTab={mobileTab}
        onTabChange={setMobileTab}
      />
    </div>
  );
}
