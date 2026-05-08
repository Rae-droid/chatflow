import { createClient } from '@supabase/supabase-js';

// Types
export interface ContactInput {
  name: string;
  phone_number: string;
  email?: string;
}

export interface Contact extends ContactInput {
  id: string;
  user_id: string;
  verified: boolean;
  synced_at: string;
}

export interface ContactMatch {
  id: string;
  contact_id: string;
  matched_user_id: string;
  match_score: number;
  match_type: string;
  matched_at: string;
}

export interface SyncResult {
  success: boolean;
  contactsProcessed: number;
  matchesFound: number;
  message: string;
}

/**
 * Normalize phone number to E.164 format for consistent matching
 * Examples: "+1 555 0101" -> "+15550101", "555-0101" -> "+15550101"
 */
export function normalizePhoneNumber(phone: string): string {
  if (!phone) return '';

  // Remove all non-digit characters except leading +
  let normalized = phone.replace(/\D/g, '');

  // If no leading +, add it (assume US if only 10 digits, international otherwise)
  if (!phone.trim().startsWith('+')) {
    if (normalized.length === 10) {
      normalized = '1' + normalized; // Assume US
    }
  } else {
    // Remove the + we just stripped and handle it
    normalized = phone.match(/\+\d+/)?.[0]?.replace(/\D/g, '') || normalized;
  }

  return '+' + normalized;
}

/**
 * Calculate match score between a contact and a user
 * Returns 0-100 score based on phone, email, and name matching
 */
function calculateMatchScore(
  contact: ContactInput,
  user: any,
  normalizedContactPhone: string
): { score: number; type: string } {
  // Exact phone match - highest score
  if (user.phone_number) {
    const normalizedUserPhone = normalizePhoneNumber(user.phone_number);
    if (normalizedContactPhone === normalizedUserPhone && normalizedContactPhone !== '+') {
      return { score: 100, type: 'phone' };
    }
  }

  // Email match
  if (contact.email && user.email && contact.email.toLowerCase() === user.email.toLowerCase()) {
    return { score: 75, type: 'email' };
  }

  // Name similarity (loose matching - first name match)
  if (contact.name && user.display_name) {
    const contactFirstName = contact.name.split(' ')[0].toLowerCase();
    const userFirstName = user.display_name.split(' ')[0].toLowerCase();

    if (contactFirstName === userFirstName && contactFirstName.length > 2) {
      return { score: 50, type: 'name' };
    }
  }

  return { score: 0, type: 'none' };
}

/**
 * Sync contacts for a user and find matching app users
 */
export async function syncContactsForUser(
  userId: string,
  contacts: ContactInput[],
  minMatchScore: number = 50
): Promise<SyncResult> {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Missing Supabase credentials');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Step 1: Validate and normalize contacts
    const normalizedContacts = contacts
      .filter((c) => c.name && c.phone_number)
      .map((c) => ({
        ...c,
        phone_number: normalizePhoneNumber(c.phone_number),
      }))
      .filter((c) => c.phone_number !== '+'); // Remove invalid phone numbers

    if (normalizedContacts.length === 0) {
      return {
        success: true,
        contactsProcessed: 0,
        matchesFound: 0,
        message: 'No valid contacts to sync',
      };
    }

    // Step 2: Save contacts to database
    const { data: savedContacts, error: insertError } = await supabase
      .from('contacts')
      .upsert(
        normalizedContacts.map((c) => ({
          user_id: userId,
          phone_number: c.phone_number,
          name: c.name,
          email: c.email || null,
          verified: false,
          synced_at: new Date().toISOString(),
        })),
        { onConflict: 'user_id,phone_number' }
      )
      .select();

    if (insertError) {
      console.error('[v0] Error saving contacts:', insertError);
      throw insertError;
    }

    // Step 3: Find matching users
    const phoneNumbers = normalizedContacts.map((c) => c.phone_number);

    const { data: allUsers, error: usersError } = await supabase.from('users').select('*');

    if (usersError) {
      throw usersError;
    }

    const matches: Array<{
      contact_id: string;
      matched_user_id: string;
      match_score: number;
      match_type: string;
    }> = [];

    for (const contact of savedContacts || []) {
      for (const user of allUsers || []) {
        // Don't match user with themselves
        if (user.id === userId) continue;

        const { score, type } = calculateMatchScore(contact, user, contact.phone_number);

        if (score >= minMatchScore) {
          matches.push({
            contact_id: contact.id,
            matched_user_id: user.id,
            match_score: score,
            match_type: type,
          });
        }
      }
    }

    // Step 4: Save matches
    if (matches.length > 0) {
      const { error: matchError } = await supabase.from('contact_matches').upsert(matches, {
        onConflict: 'contact_id,matched_user_id',
      });

      if (matchError) {
        console.error('[v0] Error saving matches:', matchError);
        // Continue even if match saving fails
      }
    }

    // Step 5: Log sync operation
    await supabase.from('sync_logs').insert({
      user_id: userId,
      contact_count: normalizedContacts.length,
      matches_count: matches.length,
      status: 'success',
      synced_at: new Date().toISOString(),
    });

    return {
      success: true,
      contactsProcessed: normalizedContacts.length,
      matchesFound: matches.length,
      message: `Synced ${normalizedContacts.length} contacts and found ${matches.length} matches`,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error during sync';
    console.error('[v0] Contact sync error:', message);

    return {
      success: false,
      contactsProcessed: 0,
      matchesFound: 0,
      message,
    };
  }
}

/**
 * Get all contact matches for a user, optionally filtered by score
 */
export async function getContactMatches(
  userId: string,
  minScore: number = 50
): Promise<Array<Contact & { matches: (ContactMatch & { user: any })[] }>> {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Missing Supabase credentials');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get all contacts for user
    const { data: contacts, error: contactError } = await supabase
      .from('contacts')
      .select(
        `
        *,
        contact_matches (
          *,
          matched_user:matched_user_id(id, display_name, avatar_emoji, username, bio, is_online)
        )
      `
      )
      .eq('user_id', userId)
      .gte('contact_matches.match_score', minScore);

    if (contactError) {
      throw contactError;
    }

    return contacts || [];
  } catch (error) {
    console.error('[v0] Error fetching contact matches:', error);
    return [];
  }
}

/**
 * Check if user can sync (rate limiting)
 * Regular users: max 1 sync per 24 hours
 * Demo users: unlimited
 */
export async function canUserSync(userId: string, isDemoUser: boolean = false): Promise<boolean> {
  if (isDemoUser) {
    return true; // Demo users can sync anytime
  }

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Missing Supabase credentials');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Check last sync
    const { data: lastSync, error } = await supabase
      .from('sync_logs')
      .select('synced_at')
      .eq('user_id', userId)
      .eq('status', 'success')
      .order('synced_at', { ascending: false })
      .limit(1)
      .single();

    if (error || !lastSync) {
      return true; // No previous sync, can sync now
    }

    // Check if 24 hours have passed
    const lastSyncTime = new Date(lastSync.synced_at);
    const now = new Date();
    const hoursSinceSync = (now.getTime() - lastSyncTime.getTime()) / (1000 * 60 * 60);

    return hoursSinceSync >= 24;
  } catch (error) {
    console.error('[v0] Error checking sync eligibility:', error);
    return false;
  }
}
