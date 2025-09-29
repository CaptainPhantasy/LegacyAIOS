import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get('url');

  if (!url) {
    return NextResponse.json({ error: 'URL parameter is required' }, { status: 400 });
  }

  try {
    // Fetch the external content
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    const contentType = response.headers.get('content-type') || '';

    // For HTML content, we need to rewrite URLs
    if (contentType.includes('text/html')) {
      let html = await response.text();

      // Basic URL rewriting (this is simplified, production needs more robust handling)
      const baseUrl = new URL(url);
      html = html.replace(/src="\//g, `src="${baseUrl.origin}/`);
      html = html.replace(/href="\//g, `href="${baseUrl.origin}/`);

      // Inject base tag for relative URLs
      html = html.replace('<head>', `<head><base href="${baseUrl.origin}/">`);

      return new NextResponse(html, {
        headers: {
          'Content-Type': 'text/html',
        }
      });
    }

    // For other content types, pass through
    const data = await response.arrayBuffer();
    return new NextResponse(data, {
      headers: {
        'Content-Type': contentType,
      }
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch URL', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}