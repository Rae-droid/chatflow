'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { LogOut, Phone, MessageCircle, Bell, Lock, ChevronRight } from 'lucide-react';

interface UserProfile {
  id: string;
  name: string;
  avatar_url?: string;
  email: string;
  phone: string;
  bio?: string;
}

interface ProfileViewProps {
  onLogout: () => void;
}

export function ProfileView({ onLogout }: ProfileViewProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem('auth_token');
        const res = await fetch('/api/users', {
          headers: {
            'Authorization': token ? `Bearer ${token}` : '',
          },
        });
        if (res.ok) {
          const data = await res.json();
          setProfile(data.user);
        }
      } catch (error) {
        console.error('[v0] Error fetching profile:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-muted-foreground text-sm">Loading profile...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-background">
      <ScrollArea className="flex-1">
        <div className="pb-24">
          {/* Profile Header Section */}
          <div className="bg-gradient-to-b from-primary/10 to-background pt-8 pb-12 px-4 text-center">
            <Avatar className="h-32 w-32 mx-auto mb-6 border-4 border-primary shadow-2xl">
              <AvatarImage src={profile?.avatar_url} alt={profile?.name} />
              <AvatarFallback className="bg-primary text-white text-5xl font-bold">
                {profile?.name.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            
            <h1 className="text-3xl font-bold text-foreground mb-2">{profile?.name}</h1>
            
            {profile?.bio && (
              <p className="text-sm text-muted-foreground mb-4">{profile.bio}</p>
            )}
            
            {profile?.phone && (
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Phone className="h-4 w-4" />
                <span>{profile.phone}</span>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="px-4 py-6 space-y-2 border-t border-border">
            <ActionButton icon={MessageCircle} label="Message" />
            <ActionButton icon={Bell} label="Mute notifications" />
            <ActionButton icon={Lock} label="Block user" variant="destructive" />
          </div>

          {/* Additional Options */}
          <div className="px-4 py-4 border-t border-border space-y-1">
            <button className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors text-foreground">
              <span className="text-sm font-medium">Shared media</span>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </button>
            <button className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors text-foreground">
              <span className="text-sm font-medium">Encryption info</span>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </button>
          </div>

          {/* Logout Button */}
          <div className="px-4 py-6">
            <Button
              onClick={onLogout}
              variant="destructive"
              className="w-full h-11 rounded-lg font-semibold"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}

function ActionButton({
  icon: Icon,
  label,
  variant = 'default',
}: {
  icon: React.ReactNode;
  label: string;
  variant?: 'default' | 'destructive';
}) {
  const baseClasses = "w-full flex items-center gap-3 p-3 rounded-lg transition-colors font-medium text-sm";
  const variantClasses =
    variant === 'destructive'
      ? 'text-destructive hover:bg-destructive/10'
      : 'text-primary hover:bg-primary/10';

  return (
    <button className={`${baseClasses} ${variantClasses}`}>
      <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
        variant === 'destructive' 
          ? 'bg-destructive/15' 
          : 'bg-primary/15'
      }`}>
        {Icon && typeof Icon === 'function' ? <Icon className="h-5 w-5" /> : Icon}
      </div>
      <span>{label}</span>
    </button>
  );
}
