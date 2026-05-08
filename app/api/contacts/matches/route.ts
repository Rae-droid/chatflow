import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { jwtVerify } from '@/lib/auth/jwt';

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

    // Get query parameters
    const searchParams = request.nextUrl.searchParams;
    const minScore = parseInt(searchParams.get('minScore') || '50', 10);
    const limit = parseInt(searchParams.get('limit') || '100', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        { message: 'Server configuration error' },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get all contacts with their matches
    const { data: contacts, error: contactError } = await supabase
      .from('contacts')
      .select(
        `
        id,
        user_id,
        phone_number,
        name,
        email,
        verified,
        synced_at,
        contact_matches (
          id,
          contact_id,
          matched_user_id,
          match_score,
          match_type,
          matched_at,
          matched_user:matched_user_id (
            id,
            username,
            display_name,
            avatar_emoji,
            bio,
            is_online,
            last_seen_at
          )
        )
      `
      )
      .eq('user_id', userId)
      .gte('contact_matches.match_score', minScore)
      .order('synced_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (contactError) {
      console.error('[v0] Error fetching contacts:', contactError);
      throw contactError;
    }

    // Filter and transform data
    const matches = (contacts || [])
      .filter((c) => c.contact_matches && c.contact_matches.length > 0)
      .flatMap((contact) =>
        contact.contact_matches.map((match: any) => ({
          id: match.id,
          contact: {
            id: contact.id,
            name: contact.name,
            phone_number: contact.phone_number,
            email: contact.email,
          },
          matched_user: match.matched_user,
          match_score: match.match_score,
          match_type: match.match_type,
          matched_at: match.matched_at,
        }))
      )
      .sort((a, b) => b.match_score - a.match_score);

    // Get last sync time
    const { data: lastSync } = await supabase
      .from('sync_logs')
      .select('synced_at')
      .eq('user_id', userId)
      .eq('status', 'success')
      .order('synced_at', { ascending: false })
      .limit(1)
      .single();

    return NextResponse.json({
      matches,
      total: matches.length,
      offset,
      limit,
      lastSyncAt: lastSync?.synced_at || null,
    });
  } catch (error) {
    console.error('[v0] Get contact matches error:', error);
    return NextResponse.json(
      { message: 'Internal server error' },
      { status: 500 }
    );
  }
}
