import { NextRequest, NextResponse } from 'next/server';
import { syncContactsForUser, canUserSync } from '@/lib/contact-sync';
import { createClient } from '@supabase/supabase-js';
import { jwtVerify } from '@/lib/auth/jwt';

export async function POST(request: NextRequest) {
  try {
    // Get authorization token
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { message: 'Missing or invalid authorization header' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    let payload: any;

    try {
      payload = jwtVerify(token);
    } catch (err) {
      return NextResponse.json(
        { message: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const userId = payload.userId;

    // Validate request body
    const body = await request.json();
    const { contacts } = body;

    if (!Array.isArray(contacts)) {
      return NextResponse.json(
        { message: 'Invalid request: contacts must be an array' },
        { status: 400 }
      );
    }

    if (contacts.length === 0) {
      return NextResponse.json(
        { message: 'No contacts to sync' },
        { status: 400 }
      );
    }

    // Validate contact format
    const isValidContact = (contact: any) =>
      contact &&
      typeof contact === 'object' &&
      typeof contact.name === 'string' &&
      typeof contact.phone_number === 'string' &&
      contact.name.trim() &&
      contact.phone_number.trim();

    const validContacts = contacts.filter(isValidContact);

    if (validContacts.length === 0) {
      return NextResponse.json(
        { message: 'No valid contacts provided' },
        { status: 400 }
      );
    }

    // Limit contacts per sync
    const maxContacts = parseInt(process.env.CONTACT_SYNC_MAX_CONTACTS || '1000', 10);
    if (validContacts.length > maxContacts) {
      return NextResponse.json(
        { message: `Maximum ${maxContacts} contacts per sync` },
        { status: 400 }
      );
    }

    // Check if user is demo user
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        { message: 'Server configuration error' },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { data: demoAccount } = await supabase
      .from('demo_accounts')
      .select('id')
      .eq('user_id', userId)
      .single();

    const isDemoUser = !!demoAccount;

    // Check rate limiting
    const canSync = await canUserSync(userId, isDemoUser);
    if (!canSync) {
      return NextResponse.json(
        {
          message: 'Rate limit exceeded. You can sync contacts once every 24 hours.',
          retryAfter: 86400,
        },
        { status: 429 }
      );
    }

    // Perform sync
    const result = await syncContactsForUser(userId, validContacts);

    if (!result.success) {
      return NextResponse.json(
        {
          message: 'Sync failed: ' + result.message,
          success: false,
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        message: result.message,
        success: true,
        contactsProcessed: result.contactsProcessed,
        matchesFound: result.matchesFound,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[v0] Contact sync API error:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/contacts/sync - Get sync status and last sync date
 */
export async function GET(request: NextRequest) {
  try {
    // Get authorization token
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { message: 'Missing or invalid authorization header' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    let payload: any;

    try {
      payload = jwtVerify(token);
    } catch (err) {
      return NextResponse.json(
        { message: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    const userId = payload.userId;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        { message: 'Server configuration error' },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get last sync
    const { data: lastSync } = await supabase
      .from('sync_logs')
      .select('*')
      .eq('user_id', userId)
      .order('synced_at', { ascending: false })
      .limit(1)
      .single();

    // Get contact counts
    const { count: contactCount } = await supabase
      .from('contacts')
      .select('*', { count: 'exact' })
      .eq('user_id', userId);

    const { count: matchCount } = await supabase
      .from('contact_matches')
      .select(
        `
        contact_id,
        contact!inner(user_id)
      `,
        { count: 'exact' }
      )
      .eq('contact.user_id', userId);

    return NextResponse.json({
      lastSync,
      contactCount: contactCount || 0,
      matchCount: matchCount || 0,
    });
  } catch (error) {
    console.error('[v0] Get sync status error:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}
