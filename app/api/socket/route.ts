import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from '@/lib/auth/jwt';

/**
 * WebSocket upgrade endpoint for Socket.IO
 * Note: This is a placeholder for HTTP polling fallback
 * For full WebSocket support, a separate Node.js server is needed
 */

export async function GET(request: NextRequest) {
  const token = request.headers.get('authorization')?.split(' ')[1];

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

  // Return a temporary response while Socket.IO establishes connection
  return NextResponse.json({
    status: 'authenticated',
    userId: decoded.userId,
  });
}

export async function POST(request: NextRequest) {
  const token = request.headers.get('authorization')?.split(' ')[1];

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

  try {
    const body = await request.json();
    console.log('[v0] Socket event:', body.event);

    // Handle different socket events
    return NextResponse.json({
      status: 'received',
      event: body.event,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Invalid request' },
      { status: 400 }
    );
  }
}
