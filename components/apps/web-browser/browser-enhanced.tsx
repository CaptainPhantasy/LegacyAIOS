'use client';

import { useState, useRef, useEffect } from 'react';
import {
  Globe, ArrowLeft, ArrowRight, RotateCw, Home, Search,
  Shield, Lock, Star, Menu, X, ExternalLink, AlertTriangle,
  FileText, Code, Eye
} from 'lucide-react';
import { useDesktopPreferences } from '@/components/desktop/use-desktop-preferences';

interface Bookmark {
  id: string;
  title: string;
  url: string;
  favicon?: string;
}

interface HistoryEntry {
  url: string;
  title: string;
  timestamp: Date;
}

type ViewMode = 'iframe' | 'reader' | 'source';

export default function WebBrowserEnhanced() {
  const theme = useDesktopPreferences((state) => state.theme);
  const [url, setUrl] = useState('');
  const [inputUrl, setInputUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([
    { id: '1', title: 'Wikipedia', url: 'https://www.wikipedia.org' },
    { id: '2', title: 'Archive.org', url: 'https://archive.org' },
    { id: '3', title: 'MDN Web Docs', url: 'https://developer.mozilla.org' },
    { id: '4', title: 'LegacyAI', url: 'https://legacyai.space' }
  ]);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [isSecure, setIsSecure] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('iframe');
  const [pageContent, setPageContent] = useState<any>(null);
  const [iframeError, setIframeError] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Theme-based styling
  const themeClasses = {
    warm: {
      header: 'bg-gradient-to-b from-amber-50/95 to-orange-50/90',
      input: 'bg-white/70',
      button: 'hover:bg-amber-100/50',
      accent: 'text-amber-600',
      readerBg: 'bg-amber-50',
      readerText: 'text-amber-900'
    },
    cool: {
      header: 'bg-gradient-to-b from-blue-50/95 to-cyan-50/90',
      input: 'bg-white/70',
      button: 'hover:bg-blue-100/50',
      accent: 'text-blue-600',
      readerBg: 'bg-blue-50',
      readerText: 'text-blue-900'
    },
    midnight: {
      header: 'bg-gradient-to-b from-slate-800/95 to-slate-900/90',
      input: 'bg-slate-700/70 text-white',
      button: 'hover:bg-slate-700/50 text-white',
      accent: 'text-indigo-400',
      readerBg: 'bg-slate-900',
      readerText: 'text-slate-100'
    },
    legacy: {
      header: 'bg-gradient-to-b from-yellow-50/95 via-sky-50/60 to-green-50/90',
      input: 'bg-white/70',
      button: 'hover:bg-gradient-to-r hover:from-yellow-100/50 hover:to-green-100/50',
      accent: 'text-sky-600',
      readerBg: 'bg-gradient-to-br from-yellow-50 via-sky-50 to-green-50',
      readerText: 'text-slate-900'
    },
    matcha: {
      header: 'bg-gradient-to-b from-green-50/95 to-emerald-50/90',
      input: 'bg-white/70',
      button: 'hover:bg-green-100/50',
      accent: 'text-green-700',
      readerBg: 'bg-green-50',
      readerText: 'text-green-900'
    },
    taro: {
      header: 'bg-gradient-to-b from-purple-50/95 to-pink-50/90',
      input: 'bg-white/70',
      button: 'hover:bg-purple-100/50',
      accent: 'text-purple-700',
      readerBg: 'bg-purple-50',
      readerText: 'text-purple-900'
    }
  };

  const currentTheme = themeClasses[theme] || themeClasses.warm;

  // Fetch page content for reader mode
  const fetchPageContent = async (targetUrl: string) => {
    try {
      const response = await fetch('/api/browser/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl })
      });

      if (response.ok) {
        const data = await response.json();
        setPageContent(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch page content:', error);
    }
  };

  // Handle navigation
  const navigate = async (newUrl: string) => {
    // Validate and format URL
    let formattedUrl = newUrl;
    if (!newUrl.startsWith('http://') && !newUrl.startsWith('https://')) {
      if (newUrl.includes('.') && !newUrl.includes(' ')) {
        formattedUrl = `https://${newUrl}`;
      } else {
        // Treat as search query
        formattedUrl = `https://www.google.com/search?q=${encodeURIComponent(newUrl)}`;
      }
    }

    // Security check
    const urlObj = new URL(formattedUrl);
    setIsSecure(urlObj.protocol === 'https:');

    setUrl(formattedUrl);
    setInputUrl(formattedUrl);
    setLoading(true);
    setIframeError(false);

    // Fetch content for reader mode
    if (viewMode === 'reader' || viewMode === 'source') {
      await fetchPageContent(formattedUrl);
    }

    // Add to history
    const entry: HistoryEntry = {
      url: formattedUrl,
      title: urlObj.hostname,
      timestamp: new Date()
    };
    setHistory(prev => [...prev, entry]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(inputUrl);
  };

  const handleViewModeChange = async (mode: ViewMode) => {
    setViewMode(mode);
    if ((mode === 'reader' || mode === 'source') && url && !pageContent) {
      await fetchPageContent(url);
    }
  };

  const goBack = () => {
    // Browser back functionality
    setCanGoBack(false);
  };

  const goForward = () => {
    // Browser forward functionality
    setCanGoForward(false);
  };

  const reload = () => {
    setLoading(true);
    if (viewMode === 'reader' || viewMode === 'source') {
      fetchPageContent(url);
    }
    setTimeout(() => setLoading(false), 1000);
  };

  const goHome = () => {
    navigate('https://www.example.com');
  };

  const addBookmark = () => {
    const newBookmark: Bookmark = {
      id: Date.now().toString(),
      title: new URL(url).hostname,
      url: url
    };
    setBookmarks(prev => [...prev, newBookmark]);
  };

  const removeBookmark = (id: string) => {
    setBookmarks(prev => prev.filter(b => b.id !== id));
  };

  return (
    <div className="flex h-full flex-col">
      {/* Browser Header */}
      <header className={`border-b border-black/10 ${currentTheme.header} px-4 py-2`} style={{ pointerEvents: 'auto' }}>
        {/* Navigation Bar */}
        <div className="flex items-center gap-2 mb-2">
          <button
            onClick={goBack}
            disabled={!canGoBack}
            className={`p-2 rounded-lg transition ${currentTheme.button} disabled:opacity-30`}
            title="Go back"
          >
            <ArrowLeft size={18} />
          </button>
          <button
            onClick={goForward}
            disabled={!canGoForward}
            className={`p-2 rounded-lg transition ${currentTheme.button} disabled:opacity-30`}
            title="Go forward"
          >
            <ArrowRight size={18} />
          </button>
          <button
            onClick={reload}
            className={`p-2 rounded-lg transition ${currentTheme.button} ${loading ? 'animate-spin' : ''}`}
            title="Reload"
          >
            <RotateCw size={18} />
          </button>
          <button
            onClick={goHome}
            className={`p-2 rounded-lg transition ${currentTheme.button}`}
            title="Home"
          >
            <Home size={18} />
          </button>

          {/* URL Bar */}
          <form onSubmit={handleSubmit} className="flex-1 flex items-center gap-2">
            <div className={`flex-1 flex items-center gap-2 rounded-lg ${currentTheme.input} px-3 py-1.5 border border-black/10`}>
              {isSecure ? (
                <Lock size={14} className="text-green-600" />
              ) : (
                <AlertTriangle size={14} className="text-amber-600" />
              )}
              <input
                type="text"
                value={inputUrl}
                onChange={(e) => setInputUrl(e.target.value)}
                className="flex-1 bg-transparent outline-none text-sm"
                placeholder="Enter URL or search..."
              />
              <button type="submit" className="hover:opacity-70 transition">
                <Search size={14} />
              </button>
            </div>
          </form>

          {/* View Mode Buttons */}
          <div className="flex items-center gap-1 border-l border-black/10 pl-2">
            <button
              onClick={() => handleViewModeChange('iframe')}
              className={`p-2 rounded-lg transition ${viewMode === 'iframe' ? 'bg-black/10' : ''} ${currentTheme.button}`}
              title="Standard view"
            >
              <Globe size={18} />
            </button>
            <button
              onClick={() => handleViewModeChange('reader')}
              className={`p-2 rounded-lg transition ${viewMode === 'reader' ? 'bg-black/10' : ''} ${currentTheme.button}`}
              title="Reader view"
            >
              <FileText size={18} />
            </button>
            <button
              onClick={() => handleViewModeChange('source')}
              className={`p-2 rounded-lg transition ${viewMode === 'source' ? 'bg-black/10' : ''} ${currentTheme.button}`}
              title="View source"
            >
              <Code size={18} />
            </button>
          </div>

          {/* Action Buttons */}
          <button
            onClick={addBookmark}
            className={`p-2 rounded-lg transition ${currentTheme.button}`}
            title="Bookmark this page"
          >
            <Star size={18} />
          </button>
          <button
            onClick={() => setShowBookmarks(!showBookmarks)}
            className={`p-2 rounded-lg transition ${currentTheme.button}`}
            title="Show bookmarks"
          >
            <Menu size={18} />
          </button>
        </div>

        {/* Bookmarks Bar */}
        {showBookmarks && (
          <div className="flex items-center gap-2 py-2 border-t border-black/10">
            {bookmarks.map(bookmark => (
              <div
                key={bookmark.id}
                className={`flex items-center gap-2 px-3 py-1 rounded-lg text-xs ${currentTheme.button} transition cursor-pointer group`}
              >
                <Globe size={12} />
                <span
                  onClick={() => navigate(bookmark.url)}
                  className="hover:underline"
                >
                  {bookmark.title}
                </span>
                <button
                  onClick={() => removeBookmark(bookmark.id)}
                  className="opacity-0 group-hover:opacity-100 transition"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
      </header>

      {/* Browser Content */}
      <div className="flex-1 relative bg-white overflow-hidden browser-content-wrapper" style={{ pointerEvents: 'auto' }}>
        {!url ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <Globe size={48} className={`mx-auto mb-4 ${currentTheme.accent}`} />
              <h3 className="text-lg font-semibold text-slate-900 mb-2">LegacyAI Browser</h3>
              <p className="text-sm text-slate-600">
                Enter a URL in the address bar to get started
              </p>
              <div className="mt-4 text-xs text-slate-500">
                Tip: Use Reader mode <FileText size={12} className="inline" /> for better compatibility
              </div>
            </div>
          </div>
        ) : viewMode === 'iframe' ? (
          iframeError ? (
            <div className="flex flex-col items-center justify-center h-full p-8">
              <Shield size={64} className={currentTheme.accent} />
              <h2 className="text-xl font-semibold mt-4 mb-2 text-slate-900">Unable to Load in Frame</h2>
              <p className="text-sm text-slate-600 text-center max-w-md mb-4">
                This site cannot be displayed in frame mode. Try Reader or Source view instead.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => handleViewModeChange('reader')}
                  className="px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition"
                >
                  Try Reader Mode
                </button>
                <button
                  onClick={() => window.open(url, '_blank')}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition"
                >
                  Open in New Tab
                </button>
              </div>
            </div>
          ) : (
            <iframe
              ref={iframeRef}
              src={url ? `/api/proxy?url=${encodeURIComponent(url)}` : ''}
              className="w-full h-full border-0"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              title="Browser content"
              onLoad={() => setLoading(false)}
              onError={() => {
                setLoading(false);
                setIframeError(true);
              }}
            />
          )
        ) : viewMode === 'reader' ? (
          <div className={`h-full overflow-auto ${currentTheme.readerBg} p-8`}>
            {pageContent ? (
              <article className="max-w-3xl mx-auto">
                <h1 className={`text-2xl font-bold mb-4 ${currentTheme.readerText}`}>
                  {pageContent.title}
                </h1>
                {pageContent.description && (
                  <p className={`text-sm mb-4 opacity-80 ${currentTheme.readerText}`}>
                    {pageContent.description}
                  </p>
                )}
                <div className={`prose ${currentTheme.readerText} whitespace-pre-wrap`}>
                  {pageContent.content}
                </div>
              </article>
            ) : (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <RotateCw className={`mx-auto mb-2 animate-spin ${currentTheme.accent}`} size={32} />
                  <p className={currentTheme.readerText}>Loading content...</p>
                </div>
              </div>
            )}
          </div>
        ) : viewMode === 'source' ? (
          <div className="h-full overflow-auto bg-gray-900 p-4">
            <pre className="text-xs text-green-400 font-mono">
              {pageContent?.html || 'Loading source...'}
            </pre>
          </div>
        ) : null}
      </div>

      {/* Status Bar */}
      <footer className={`border-t border-black/10 ${currentTheme.header} px-4 py-1 text-xs flex items-center justify-between`} style={{ pointerEvents: 'auto' }}>
        <div className="flex items-center gap-4">
          <span className="text-slate-600">
            {viewMode === 'iframe' ? 'Standard' : viewMode === 'reader' ? 'Reader' : 'Source'} Mode
          </span>
          {loading && <span className="text-slate-600">Loading...</span>}
        </div>
        <div className="flex items-center gap-4">
          <span className="text-slate-600">{history.length} pages in history</span>
          <span className={isSecure ? 'text-green-600' : 'text-amber-600'}>
            {isSecure ? 'Secure' : 'Not Secure'}
          </span>
        </div>
      </footer>
    </div>
  );
}