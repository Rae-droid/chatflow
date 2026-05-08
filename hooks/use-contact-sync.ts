'use client';

import { useState, useCallback, useEffect } from 'react';

export interface ContactInput {
  name: string;
  phone_number: string;
  email?: string;
}

export interface SyncMatch {
  id: string;
  contact: {
    id: string;
    name: string;
    phone_number: string;
    email?: string;
  };
  matched_user: {
    id: string;
    username: string;
    display_name: string;
    avatar_emoji: string;
    bio?: string;
    is_online: boolean;
    last_seen_at?: string;
  };
  match_score: number;
  match_type: string;
  matched_at: string;
}

export interface SyncStatus {
  isSyncing: boolean;
  error: string | null;
  lastSyncAt: string | null;
  matches: SyncMatch[];
  total: number;
  contactCount: number;
  matchCount: number;
}

export function useContactSync(token?: string) {
  const [status, setStatus] = useState<SyncStatus>({
    isSyncing: false,
    error: null,
    lastSyncAt: null,
    matches: [],
    total: 0,
    contactCount: 0,
    matchCount: 0,
  });

  // Fetch initial sync status
  useEffect(() => {
    if (token) {
      fetchSyncStatus(token);
    }
  }, [token]);

  const fetchSyncStatus = useCallback(
    async (authToken: string) => {
      try {
        const response = await fetch('/api/contacts/sync', {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        });

        if (!response.ok) {
          throw new Error('Failed to fetch sync status');
        }

        const data = await response.json();
        setStatus((prev) => ({
          ...prev,
          lastSyncAt: data.lastSync?.synced_at || null,
          contactCount: data.contactCount,
          matchCount: data.matchCount,
        }));
      } catch (error) {
        console.error('[v0] Error fetching sync status:', error);
      }
    },
    []
  );

  const syncContacts = useCallback(
    async (contacts: ContactInput[], authToken?: string) => {
      const finalToken = authToken || token;

      if (!finalToken) {
        setStatus((prev) => ({
          ...prev,
          error: 'No authentication token available',
        }));
        return false;
      }

      setStatus((prev) => ({
        ...prev,
        isSyncing: true,
        error: null,
      }));

      try {
        const response = await fetch('/api/contacts/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${finalToken}`,
          },
          body: JSON.stringify({ contacts }),
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.message || 'Sync failed');
        }

        const result = await response.json();

        // Fetch updated matches
        await fetchMatches(finalToken);

        setStatus((prev) => ({
          ...prev,
          isSyncing: false,
          lastSyncAt: new Date().toISOString(),
          error: null,
        }));

        return true;
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Sync failed';
        setStatus((prev) => ({
          ...prev,
          isSyncing: false,
          error: errorMessage,
        }));
        return false;
      }
    },
    [token]
  );

  const fetchMatches = useCallback(
    async (authToken?: string, minScore: number = 50) => {
      const finalToken = authToken || token;

      if (!finalToken) {
        return;
      }

      try {
        const response = await fetch(
          `/api/contacts/matches?minScore=${minScore}&limit=100`,
          {
            headers: {
              Authorization: `Bearer ${finalToken}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error('Failed to fetch matches');
        }

        const data = await response.json();

        setStatus((prev) => ({
          ...prev,
          matches: data.matches,
          total: data.total,
          lastSyncAt: data.lastSyncAt,
        }));
      } catch (error) {
        console.error('[v0] Error fetching matches:', error);
      }
    },
    [token]
  );

  const clearError = useCallback(() => {
    setStatus((prev) => ({
      ...prev,
      error: null,
    }));
  }, []);

  const reset = useCallback(() => {
    setStatus({
      isSyncing: false,
      error: null,
      lastSyncAt: null,
      matches: [],
      total: 0,
      contactCount: 0,
      matchCount: 0,
    });
  }, []);

  return {
    ...status,
    syncContacts,
    fetchMatches,
    fetchSyncStatus,
    clearError,
    reset,
  };
}
