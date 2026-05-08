'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { Search, Phone, Plus, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Contact {
  id: string;
  name: string;
  phone_number?: string;
  avatar_url?: string;
  username?: string;
  email?: string;
}

interface ContactSelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectContact: (contact: Contact) => void;
}

export function ContactSelector({ open, onOpenChange, onSelectContact }: ContactSelectorProps) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [phoneContacts, setPhoneContacts] = useState<Contact[]>([]);
  const [filteredContacts, setFilteredContacts] = useState<Contact[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [syncingPhone, setSyncingPhone] = useState(false);
  const [showPhoneContacts, setShowPhoneContacts] = useState(false);
  const [activeTab, setActiveTab] = useState<'app' | 'phone'>('app');

  // Fetch app contacts
  useEffect(() => {
    if (!open) return;

    const fetchContacts = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/users');
        if (res.ok) {
          const data = await res.json();
          setContacts(data.users || []);
          setFilteredContacts(data.users || []);
        }
      } catch (error) {
        console.error('[v0] Error fetching contacts:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchContacts();
  }, [open]);

  // Sync phone contacts
  const syncPhoneContacts = async () => {
    setSyncingPhone(true);
    try {
      // Check if the Contact API is available
      if ('contacts' in navigator) {
        const phoneContactList = await (navigator as any).contacts.select(
          ['name', 'tel', 'email'],
          { multiple: true }
        );

        const syncedContacts: Contact[] = phoneContactList.map((contact: any) => ({
          id: `phone_${contact.tel?.[0]?.replace(/\D/g, '')}`,
          name: contact.name?.[0] || 'Unknown',
          phone_number: contact.tel?.[0],
          email: contact.email?.[0],
        }));

        setPhoneContacts(syncedContacts);
        setActiveTab('phone');
        setShowPhoneContacts(true);
      } else {
        // Fallback for browsers that don't support Contact API
        console.log('[v0] Contact API not available');
      }
    } catch (error) {
      console.error('[v0] Error syncing phone contacts:', error);
    } finally {
      setSyncingPhone(false);
    }
  };

  // Handle search
  const handleSearch = (query: string) => {
    setSearchQuery(query);
    const currentContacts = activeTab === 'app' ? contacts : phoneContacts;
    const filtered = currentContacts.filter(
      (contact) =>
        contact.name.toLowerCase().includes(query.toLowerCase()) ||
        contact.phone_number?.includes(query) ||
        contact.email?.toLowerCase().includes(query.toLowerCase())
    );
    setFilteredContacts(filtered);
  };

  const handleTabChange = (tab: 'app' | 'phone') => {
    setActiveTab(tab);
    setSearchQuery('');
    const contactsToShow = tab === 'app' ? contacts : phoneContacts;
    setFilteredContacts(contactsToShow);
  };

  const handleContactSelect = (contact: Contact) => {
    onSelectContact(contact);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex flex-col h-[90vh] md:h-auto max-w-2xl p-0">
        <DialogHeader className="px-6 py-4 border-b border-border">
          <DialogTitle className="text-lg">Select Contact</DialogTitle>
          <DialogDescription>Choose a contact to start chatting</DialogDescription>
        </DialogHeader>

        {/* Search Bar */}
        <div className="px-6 py-3 border-b border-border sticky top-0 bg-background">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or phone..."
              className="pl-10 rounded-full bg-muted border-0"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 px-6 py-3 border-b border-border">
          <Button
            variant={activeTab === 'app' ? 'default' : 'outline'}
            className={cn(
              'rounded-full',
              activeTab === 'app'
                ? 'bg-primary text-white'
                : 'bg-muted text-foreground hover:bg-muted/80'
            )}
            onClick={() => handleTabChange('app')}
          >
            App Contacts
          </Button>
          <Button
            variant={activeTab === 'phone' ? 'default' : 'outline'}
            className={cn(
              'rounded-full',
              activeTab === 'phone'
                ? 'bg-primary text-white'
                : 'bg-muted text-foreground hover:bg-muted/80'
            )}
            onClick={() => handleTabChange('phone')}
            disabled={phoneContacts.length === 0}
          >
            Phone Contacts
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="rounded-full ml-auto"
            onClick={syncPhoneContacts}
            disabled={syncingPhone}
          >
            {syncingPhone ? (
              <>
                <Spinner className="h-4 w-4 mr-2" />
                Syncing...
              </>
            ) : (
              <>
                <Phone className="h-4 w-4 mr-1" />
                Sync
              </>
            )}
          </Button>
        </div>

        {/* Contacts List */}
        <ScrollArea className="flex-1 px-6">
          <div className="space-y-2 py-4">
            {loading ? (
              <div className="flex items-center justify-center h-32">
                <Spinner className="h-8 w-8" />
              </div>
            ) : filteredContacts.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground text-sm">No contacts found</p>
              </div>
            ) : (
              filteredContacts.map((contact) => (
                <button
                  key={contact.id}
                  onClick={() => handleContactSelect(contact)}
                  className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors text-left active:bg-muted/80"
                >
                  <Avatar className="h-12 w-12 flex-shrink-0">
                    <AvatarImage src={contact.avatar_url} />
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                      {contact.name.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">{contact.name}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {contact.phone_number || contact.email || contact.username}
                    </p>
                  </div>
                  <Plus className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                </button>
              ))
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
