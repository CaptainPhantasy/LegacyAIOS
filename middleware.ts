import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const requestCounts = new Map<string, { count: number; resetTime: number }>();

function rateLimit(ip: string, limit: number = 60): boolean {
  const now = Date.now();
  const window = 60 * 1000; // 1 minute
  
  const record = requestCounts.get(ip);
  
  if (!record || record.resetTime < now) {
    requestCounts.set(ip, { count: 1, resetTime: now + window });
    return true;
  }
  
  if (record.count >= limit) {
    return false;
  }
  
  record.count++;
  return true;
}

export async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/api/ai')) {
    const ip = request.ip ?? '127.0.0.1';
    
    if (!rateLimit(ip)) {
      return new NextResponse('Too Many Requests', { status: 429 });
    }
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: '/api/:path*',
};
