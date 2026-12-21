'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  AlignJustify,
  Search,
  Printer,
  FileUp,
  Loader2,
  AlertCircle,
  ListOrdered,
  X,
} from 'lucide-react';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

// Configure PDF.js worker
if (typeof window !== 'undefined') {
  pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;
}

type FitMode = 'width' | 'height' | 'page';

interface PdfMetadata {
  numPages: number;
  title?: string;
  author?: string;
  subject?: string;
  keywords?: string;
  creator?: string;
  producer?: string;
  creationDate?: Date;
  modificationDate?: Date;
}

interface Outline {
  title: string;
  dest: string | null;
  items: Outline[];
  pageNumber?: number;
}

const STORAGE_KEY = 'legacyai-pdf-viewer-state';
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

export default function PdfViewerApp() {
  const [file, setFile] = useState<string | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [scale, setScale] = useState<number>(1.0);
  const [fitMode, setFitMode] = useState<FitMode>('width');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [searchResults, setSearchResults] = useState<number[]>([]);
  const [currentSearchIndex, setCurrentSearchIndex] = useState<number>(0);
  const [outline, setOutline] = useState<Outline[]>([]);
  const [showOutline, setShowOutline] = useState<boolean>(false);
  const [metadata, setMetadata] = useState<PdfMetadata | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(800);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Load saved state on mount
  useEffect(() => {
    try {
      const savedState = localStorage.getItem(STORAGE_KEY);
      if (savedState) {
        const parsed = JSON.parse(savedState);
        // Only lightweight viewing settings are persisted; the document itself
        // is re-opened by the user (see the save effect below).
        setCurrentPage(parsed.currentPage || 1);
        setScale(parsed.scale || 1.0);
        setFitMode(parsed.fitMode || 'width');
      }
    } catch (error) {
      console.error('Failed to load PDF viewer state:', error);
    }
  }, []);

  // Save viewing settings when they change. The base64 data URL of the
  // document is never stored: any realistic PDF exceeds the localStorage
  // quota, so the old write failed every time and could evict other keys.
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          currentPage,
          scale,
          fitMode,
        })
      );
    } catch (error) {
      console.error('Failed to save PDF viewer state:', error);
    }
  }, [currentPage, scale, fitMode]);

  // Update container width on resize
  useEffect(() => {
    const updateWidth = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.clientWidth);
      }
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  // Navigation handlers defined before useEffect
  const handlePreviousPage = useCallback(() => {
    setCurrentPage((prev) => Math.max(1, prev - 1));
  }, []);

  const handleNextPage = useCallback(() => {
    setCurrentPage((prev) => Math.min(numPages, prev + 1));
  }, [numPages]);

  const handleZoomIn = useCallback(() => {
    setScale((prev) => Math.min(3.0, prev + 0.25));
    setFitMode('page');
  }, []);

  const handleZoomOut = useCallback(() => {
    setScale((prev) => Math.max(0.5, prev - 0.25));
    setFitMode('page');
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement) return;

      if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault();
        handlePreviousPage();
      } else if (event.key === 'ArrowRight' || event.key === 'PageDown') {
        event.preventDefault();
        handleNextPage();
      } else if (event.key === 'Home') {
        event.preventDefault();
        setCurrentPage(1);
      } else if (event.key === 'End') {
        event.preventDefault();
        setCurrentPage(numPages);
      } else if ((event.metaKey || event.ctrlKey) && event.key === 'f') {
        event.preventDefault();
        searchInputRef.current?.focus();
      } else if ((event.metaKey || event.ctrlKey) && event.key === '+') {
        event.preventDefault();
        handleZoomIn();
      } else if ((event.metaKey || event.ctrlKey) && event.key === '-') {
        event.preventDefault();
        handleZoomOut();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [numPages, handlePreviousPage, handleNextPage, handleZoomIn, handleZoomOut]);

  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = event.target.files?.[0];
    if (!uploadedFile) return;

    if (uploadedFile.size > MAX_FILE_SIZE) {
      setError(`File size exceeds ${MAX_FILE_SIZE / (1024 * 1024)}MB limit`);
      return;
    }

    if (uploadedFile.type !== 'application/pdf') {
      setError('Please upload a valid PDF file');
      return;
    }

    setLoading(true);
    setError(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result;
      if (typeof result === 'string') {
        setFile(result);
        setCurrentPage(1);
        setSearchTerm('');
        setSearchResults([]);
        setOutline([]);
        setShowOutline(false);
      }
      setLoading(false);
    };
    reader.onerror = () => {
      setError('Failed to read file');
      setLoading(false);
    };
    reader.readAsDataURL(uploadedFile);
  }, []);

  const onDocumentLoadSuccess = useCallback(
    async ({ numPages: pages }: { numPages: number }) => {
      setNumPages(pages);
      setMetadata({
        numPages: pages,
      });
      setLoading(false);
      setError(null);
    },
    []
  );

  const onDocumentLoadError = useCallback((err: Error) => {
    console.error('PDF load error:', err);
    setError('Failed to load PDF. The file may be corrupted or password-protected.');
    setLoading(false);
  }, []);

  const handlePageInput = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const page = parseInt(event.target.value, 10);
      if (!isNaN(page) && page >= 1 && page <= numPages) {
        setCurrentPage(page);
      }
    },
    [numPages]
  );

  const handleFitWidth = useCallback(() => {
    setFitMode('width');
  }, []);

  const handleFitHeight = useCallback(() => {
    setFitMode('height');
  }, []);

  const handleFitPage = useCallback(() => {
    setFitMode('page');
    setScale(1.0);
  }, []);

  const handleSearch = useCallback(async () => {
    if (!searchTerm.trim() || !file) return;

    setLoading(true);
    setSearchResults([]);
    setCurrentSearchIndex(0);

    // Note: Full-text search across all pages would require loading all pages
    // For performance, we'll highlight on the current page only
    // A production implementation would use PDF.js getTextContent API
    setLoading(false);
  }, [searchTerm, file]);

  const handlePrint = useCallback(() => {
    if (!file) return;
    window.print();
  }, [file]);

  const handleOutlineClick = useCallback((pageNumber: number) => {
    setCurrentPage(pageNumber);
    setShowOutline(false);
  }, []);

  const getPageWidth = useMemo(() => {
    if (fitMode === 'width') {
      return containerWidth - 40; // Account for padding
    }
    return undefined;
  }, [fitMode, containerWidth]);

  const getPageHeight = useMemo(() => {
    if (fitMode === 'height') {
      return window.innerHeight - 200; // Account for header/controls
    }
    return undefined;
  }, [fitMode]);

  const getScale = useMemo(() => {
    if (fitMode === 'page') {
      return scale;
    }
    return undefined;
  }, [fitMode, scale]);

  return (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      {/* Header / Toolbar */}
      <header className="flex flex-wrap items-center gap-3 border-b border-white/10 bg-slate-900/80 px-5 py-3">
        <h1 className="text-lg font-semibold text-slate-50">PDF Viewer</h1>
        <div className="flex flex-1 flex-wrap items-center gap-2 text-sm">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-md border border-indigo-400/40 bg-indigo-500/10 px-3 py-2 text-indigo-300 transition hover:bg-indigo-500/20"
          >
            <FileUp className="h-4 w-4" />
            Open PDF
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            onChange={handleFileUpload}
            className="hidden"
          />

          {file && (
            <>
              {/* Navigation */}
              <div className="flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-2 py-1">
                <button
                  type="button"
                  onClick={handlePreviousPage}
                  disabled={currentPage <= 1}
                  className="rounded p-1 transition hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <input
                  type="number"
                  min={1}
                  max={numPages}
                  value={currentPage}
                  onChange={handlePageInput}
                  className="w-14 bg-transparent text-center text-sm focus:outline-none"
                />
                <span className="text-xs text-slate-400">/ {numPages}</span>
                <button
                  type="button"
                  onClick={handleNextPage}
                  disabled={currentPage >= numPages}
                  className="rounded p-1 transition hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Zoom Controls */}
              <div className="flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-2 py-1">
                <button
                  type="button"
                  onClick={handleZoomOut}
                  className="rounded p-1 transition hover:bg-white/10"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="min-w-[3rem] text-center text-xs text-slate-300">
                  {Math.round(scale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={handleZoomIn}
                  className="rounded p-1 transition hover:bg-white/10"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
              </div>

              {/* Fit Controls */}
              <div className="flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-1">
                <button
                  type="button"
                  onClick={handleFitWidth}
                  className={`rounded px-2 py-1 text-xs transition ${
                    fitMode === 'width'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'text-slate-400 hover:bg-white/10'
                  }`}
                >
                  Width
                </button>
                <button
                  type="button"
                  onClick={handleFitHeight}
                  className={`rounded px-2 py-1 text-xs transition ${
                    fitMode === 'height'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'text-slate-400 hover:bg-white/10'
                  }`}
                >
                  Height
                </button>
                <button
                  type="button"
                  onClick={handleFitPage}
                  className={`rounded px-2 py-1 text-xs transition ${
                    fitMode === 'page'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'text-slate-400 hover:bg-white/10'
                  }`}
                >
                  <Maximize2 className="h-3 w-3" />
                </button>
              </div>

              {/* TOC Button */}
              <button
                type="button"
                onClick={() => setShowOutline(!showOutline)}
                className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 transition ${
                  showOutline
                    ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-300'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/20'
                }`}
              >
                <ListOrdered className="h-4 w-4" />
              </button>

              {/* Print Button */}
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2 text-slate-300 transition hover:border-white/20 hover:bg-white/10"
              >
                <Printer className="h-4 w-4" />
              </button>
            </>
          )}

          {/* Search */}
          {file && (
            <div className="ml-auto flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Search..."
                className="w-32 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
            </div>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <div className="relative flex flex-1 overflow-hidden">
        {/* Outline Sidebar */}
        {showOutline && file && (
          <aside className="w-64 border-r border-white/10 bg-slate-950/80 overflow-y-auto">
            <div className="border-b border-white/5 px-4 py-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                Table of Contents
              </h2>
              <button
                type="button"
                onClick={() => setShowOutline(false)}
                className="rounded p-1 transition hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4">
              {outline.length === 0 ? (
                <p className="text-sm text-slate-500">No table of contents available</p>
              ) : (
                <ul className="space-y-2">
                  {outline.map((item, index) => (
                    <li key={index}>
                      <button
                        type="button"
                        onClick={() => item.pageNumber && handleOutlineClick(item.pageNumber)}
                        className="text-left text-sm text-slate-300 hover:text-indigo-300 transition"
                      >
                        {item.title}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        )}

        {/* PDF Display Area */}
        <div
          ref={containerRef}
          className="flex-1 overflow-auto bg-slate-950/60 p-5"
        >
          {!file ? (
            <div className="flex h-full items-center justify-center">
              <div className="text-center">
                <FileUp className="mx-auto h-16 w-16 text-slate-600" />
                <h2 className="mt-4 text-xl font-semibold text-slate-300">No PDF Loaded</h2>
                <p className="mt-2 text-sm text-slate-500">
                  Click &quot;Open PDF&quot; to load a document
                </p>
              </div>
            </div>
          ) : error ? (
            <div className="flex h-full items-center justify-center">
              <div className="text-center">
                <AlertCircle className="mx-auto h-16 w-16 text-rose-400" />
                <h2 className="mt-4 text-xl font-semibold text-slate-300">Error</h2>
                <p className="mt-2 text-sm text-slate-400">{error}</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              {loading && (
                <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-3 mb-4">
                  <Loader2 className="h-5 w-5 animate-spin text-indigo-300" />
                  <span className="text-sm text-slate-300">Loading PDF...</span>
                </div>
              )}
              <Document
                file={file}
                onLoadSuccess={onDocumentLoadSuccess}
                onLoadError={onDocumentLoadError}
                loading={
                  <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-3">
                    <Loader2 className="h-5 w-5 animate-spin text-indigo-300" />
                    <span className="text-sm text-slate-300">Loading PDF...</span>
                  </div>
                }
                error={
                  <div className="flex items-center gap-2 rounded-lg border border-rose-400/40 bg-rose-500/10 px-4 py-3">
                    <AlertCircle className="h-5 w-5 text-rose-300" />
                    <span className="text-sm text-rose-200">Failed to load PDF</span>
                  </div>
                }
              >
                <Page
                  pageNumber={currentPage}
                  width={getPageWidth}
                  height={getPageHeight}
                  scale={getScale}
                  renderTextLayer={true}
                  renderAnnotationLayer={true}
                  className="shadow-2xl"
                />
              </Document>
            </div>
          )}
        </div>
      </div>

      {/* Status Bar */}
      {file && metadata && (
        <footer className="border-t border-white/10 bg-slate-900/80 px-5 py-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>
              Page {currentPage} of {numPages}
            </span>
            <span>Zoom: {Math.round(scale * 100)}%</span>
            {metadata.title && <span className="truncate max-w-xs">Title: {metadata.title}</span>}
          </div>
        </footer>
      )}
    </div>
  );
}