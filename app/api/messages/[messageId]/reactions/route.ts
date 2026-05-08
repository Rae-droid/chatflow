import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from '@/lib/auth/jwt';

export async function POST(
  request: NextRequest,
  { params }: { params: { messageId: string } }
) {
  try {
    const token = request.cookies.get('auth_token')?.value;
    
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const decoded = jwtVerify(token);
    if (!decoded) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    const { emoji } = await request.json();

    if (!emoji) {
      return NextResponse.json(
        { error: 'Emoji is required' },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Check if user already has this reaction
    const { data: existingReaction } = await supabase
      .from('message_reactions')
      .select('id')
      .eq('message_id', params.messageId)
      .eq('user_id', decoded.userId)
      .eq('emoji', emoji)
      .single();

    if (existingReaction) {
      // Remove reaction if it already exists (toggle behavior)
      const { error } = await supabase
        .from('message_reactions')
        .delete()
        .eq('id', existingReaction.id);

      if (error) {
        console.error('[v0] Error removing reaction:', error);
        return NextResponse.json(
          { error: 'Failed to remove reaction' },
          { status: 500 }
        );
      }

      return NextResponse.json({ action: 'removed' });
    } else {
      // Add new reaction
      const { error } = await supabase
        .from('message_reactions')
        .insert({
          message_id: params.messageId,
          user_id: decoded.userId,
          emoji,
        });

      if (error) {
        console.error('[v0] Error adding reaction:', error);
        return NextResponse.json(
          { error: 'Failed to add reaction' },
          { status: 500 }
        );
      }

      return NextResponse.json({ action: 'added' });
    }
  } catch (error) {
    console.error('[v0] Reaction API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: { messageId: string } }
) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get all reactions for this message
    const { data: reactions, error } = await supabase
      .from('message_reactions')
      .select(`
        emoji,
        user_id,
        users (username)
      `)
      .eq('message_id', params.messageId);

    if (error) {
      console.error('[v0] Error fetching reactions:', error);
      return NextResponse.json(
        { error: 'Failed to fetch reactions' },
        { status: 500 }
      );
    }

    // Group reactions by emoji
    const groupedReactions = (reactions || []).reduce((acc: any, reaction: any) => {
      const emoji = reaction.emoji;
      if (!acc[emoji]) {
        acc[emoji] = [];
      }
      acc[emoji].push({
        userId: reaction.user_id,
        username: reaction.users?.username,
      });
      return acc;
    }, {});

    return NextResponse.json({
      reactions: groupedReactions,
    });
  } catch (error) {
    console.error('[v0] Reactions GET error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
