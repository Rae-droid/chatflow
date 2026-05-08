'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useContactSync, type SyncMatch } from '@/hooks/use-contact-sync';
import { MessageCircle, RefreshCw, Upload } from 'lucide-react';

interface ContactManagerProps {
  authToken?: string;
  onStartConversation?: (userId: string, userName: string) => void;
}

export function ContactManager({ authToken, onStartConversation }: ContactManagerProps) {
  const { matches, isSyncing, error, syncContacts, fetchMatches, clearError, lastSyncAt } =
    useContactSync(authToken);

  const [searchTerm, setSearchTerm] = useState('');
  const [filteredMatches, setFilteredMatches] = useState<SyncMatch[]>(matches);

  // Filter matches based on search term
  useEffect(() => {
    const term = searchTerm.toLowerCase();
    const filtered = matches.filter(
      (match) =>
        match.contact.name.toLowerCase().includes(term) ||
        match.matched_user.display_name.toLowerCase().includes(term) ||
        match.contact.phone_number.includes(term)
    );
    setFilteredMatches(filtered);
  }, [searchTerm, matches]);

  const handleSync = async () => {
    // For now, show a message about how to sync
    // In a real app, this would integrate with device contacts
    alert(
      'To sync contacts:\n\n' +
        '1. Export your contacts as a CSV file\n' +
        '2. Use the import feature to upload the file\n\n' +
        'For testing, you can manually add demo account phone numbers'
    );
  };

  const handleStartConversation = (match: SyncMatch) => {
    if (onStartConversation) {
      onStartConversation(match.matched_user.id, match.matched_user.display_name);
    }
  };

  const getMatchScoreColor = (score: number): string => {
    if (score >= 90) return 'bg-green-100 text-green-800';
    if (score >= 70) return 'bg-blue-100 text-blue-800';
    return 'bg-yellow-100 text-yellow-800';
  };

  const formatLastSync = (date: string | null): string => {
    if (!date) return 'Never';
    const lastSync = new Date(date);
    const now = new Date();
    const diffMs = now.getTime() - lastSync.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Contacts</h2>
          <p className="text-xs text-slate-500">
            {matches.length} {matches.length === 1 ? 'match' : 'matches'} found
            {lastSyncAt && ` • Last synced ${formatLastSync(lastSyncAt)}`}
          </p>
        </div>
        <Button
          onClick={handleSync}
          size="sm"
          variant="outline"
          className="gap-2"
          disabled={isSyncing}
        >
          {isSyncing ? <Spinner className="h-4 w-4" /> : <RefreshCw className="h-4 w-4" />}
          Sync
        </Button>
      </div>

      {/* Search */}
      <div>
        <Input
          placeholder="Search contacts or names..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="bg-slate-50 border-slate-200"
          disabled={isSyncing}
        />
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-lg bg-red-50 p-3 border border-red-200 flex items-start justify-between">
          <p className="text-sm text-red-700">{error}</p>
          <button
            onClick={clearError}
            className="text-red-600 hover:text-red-800 text-sm font-medium"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {filteredMatches.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 py-8">
            <Upload className="h-8 w-8 text-slate-400" />
            <div className="text-center">
              <p className="font-medium text-slate-700">No contacts synced yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Click the Sync button to import your contacts
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredMatches.map((match) => (
              <Card
                key={match.id}
                className="p-3 hover:bg-slate-50 transition-colors border border-slate-200"
              >
                <div className="flex items-start gap-3">
                  {/* Avatar */}
                  <Avatar className="h-10 w-10 flex-shrink-0 mt-0.5">
                    <AvatarImage src={`data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'><text x='50%' y='50%' text-anchor='middle' dy='.3em' font-size='24'>${match.matched_user.avatar_emoji}</text></svg>`} />
                    <AvatarFallback>{match.matched_user.display_name[0]}</AvatarFallback>
                  </Avatar>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-slate-900 truncate">
                          {match.matched_user.display_name}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          From: {match.contact.name}
                        </p>
                      </div>
                      <Badge className={`flex-shrink-0 ml-2 ${getMatchScoreColor(match.match_score)}`}>
                        {match.match_score}%
                      </Badge>
                    </div>

                    {/* Status and Type */}
                    <div className="flex items-center gap-2 mt-2">
                      <span
                        className={`inline-flex h-2 w-2 rounded-full flex-shrink-0 ${
                          match.matched_user.is_online ? 'bg-green-500' : 'bg-slate-300'
                        }`}
                      ></span>
                      <span className="text-xs text-slate-600">
                        {match.matched_user.is_online ? 'Online' : 'Offline'}
                      </span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs text-slate-600 capitalize">{match.match_type}</span>
                    </div>

                    {/* Message Button */}
                    <Button
                      onClick={() => handleStartConversation(match)}
                      size="sm"
                      variant="outline"
                      className="mt-2 gap-2 w-full"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Message
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
