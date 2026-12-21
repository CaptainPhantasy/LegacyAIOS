'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { useWindowContext } from '@/components/desktop/window-context';
import Image from 'next/image';
import {
  Image as ImageIcon,
  ZoomIn,
  ZoomOut,
  RotateCw,
  FlipHorizontal,
  FlipVertical,
  Maximize,
  Info,
  ChevronLeft,
  ChevronRight,
  Upload,
  Link2,
  Wand2,
  Loader2,
  AlertCircle,
  Eye,
  Tag,
  SlidersHorizontal,
  X,
} from 'lucide-react';

interface ImageInfo {
  width: number;
  height: number;
  size: number;
  format: string;
  url: string;
}

interface ImageFilters {
  brightness: number;
  contrast: number;
  saturation: number;
}

interface AIAnalysis {
  status: 'idle' | 'loading' | 'ready' | 'error';
  description: string;
  objects: string[];
}

const SAMPLE_IMAGES = [
  'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200',
  'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=1200',
  'https://images.unsplash.com/photo-1501594907352-04cda38ebc29?w=1200',
  'https://images.unsplash.com/photo-1472214103451-9374bd1c798e?w=1200',
  'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=1200',
];

export default function ImageViewerApp() {
  const windowContext = useWindowContext();
  const isActive = windowContext?.isActive ?? true;
  const [imageUrl, setImageUrl] = useState<string>(SAMPLE_IMAGES[0]);
  const [imageInfo, setImageInfo] = useState<ImageInfo | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [filters, setFilters] = useState<ImageFilters>({
    brightness: 100,
    contrast: 100,
    saturation: 100,
  });
  const [showInfo, setShowInfo] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysis>({
    status: 'idle',
    description: '',
    objects: [],
  });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [imagePosition, setImagePosition] = useState({ x: 0, y: 0 });

  const containerRef = useRef<HTMLDivElement>(null);
  const supabase = createClientComponentClient();

  const loadImage = useCallback((url: string) => {
    setImageUrl(url);
    setZoom(1);
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setFilters({ brightness: 100, contrast: 100, saturation: 100 });
    setImagePosition({ x: 0, y: 0 });
    setAiAnalysis({ status: 'idle', description: '', objects: [] });
    setShowInfo(false);
    setShowFilters(false);
  }, []);

  // Load image info when URL changes
  useEffect(() => {
    if (!imageUrl) return;

    const img = new window.Image();
    img.src = imageUrl;

    const handleLoad = () => {
      const naturalWidth = img.naturalWidth;
      const naturalHeight = img.naturalHeight;

      fetch(imageUrl, { method: 'HEAD' })
        .then((res) => {
          const size = parseInt(res.headers.get('content-length') || '0', 10);
          const format = res.headers.get('content-type')?.split('/')[1] || 'unknown';
          setImageInfo({
            width: naturalWidth,
            height: naturalHeight,
            size,
            format,
            url: imageUrl,
          });
        })
        .catch(() => {
          setImageInfo({
            width: naturalWidth,
            height: naturalHeight,
            size: 0,
            format: 'unknown',
            url: imageUrl,
          });
        });
    };

    img.addEventListener('load', handleLoad);
    return () => img.removeEventListener('load', handleLoad);
  }, [imageUrl]);

  const handleZoomIn = useCallback(() => setZoom((prev) => Math.min(prev + 0.25, 5)), []);
  const handleZoomOut = useCallback(() => setZoom((prev) => Math.max(prev - 0.25, 0.25)), []);
  const handleFitToWindow = useCallback(() => {
    if (!containerRef.current || !imageInfo) return;
    const container = containerRef.current.getBoundingClientRect();
    const scaleX = container.width / imageInfo.width;
    const scaleY = container.height / imageInfo.height;
    setZoom(Math.min(scaleX, scaleY, 1) * 0.9);
    setImagePosition({ x: 0, y: 0 });
  }, [imageInfo]);

  const handleRotate = useCallback(() => setRotation((prev) => (prev + 90) % 360), []);
  const handleFlipH = useCallback(() => setFlipH((prev) => !prev), []);
  const handleFlipV = useCallback(() => setFlipV((prev) => !prev), []);

  const handlePrevImage = useCallback(() => {
    const newIndex = currentIndex > 0 ? currentIndex - 1 : SAMPLE_IMAGES.length - 1;
    setCurrentIndex(newIndex);
    loadImage(SAMPLE_IMAGES[newIndex]);
  }, [currentIndex, loadImage]);

  const handleNextImage = useCallback(() => {
    const newIndex = currentIndex < SAMPLE_IMAGES.length - 1 ? currentIndex + 1 : 0;
    setCurrentIndex(newIndex);
    loadImage(SAMPLE_IMAGES[newIndex]);
  }, [currentIndex, loadImage]);

  const handleLoadUrl = useCallback(() => {
    if (!urlInput.trim()) return;
    loadImage(urlInput);
    setUrlInput('');
  }, [urlInput, loadImage]);

  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    loadImage(url);
  }, [loadImage]);

  const handleAIAnalysis = useCallback(async () => {
    if (!imageUrl) return;

    setAiAnalysis({ status: 'loading', description: '', objects: [] });

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Sign in required for AI features.');

      const response = await fetch('/api/ai/respond', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          model: 'openai/gpt-4o',
          messages: [
            {
              role: 'system',
              content: 'You are an expert image analysis assistant. Provide detailed, accurate descriptions.',
            },
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: 'Analyze this image and provide: 1) A detailed description (2-3 sentences), 2) A comma-separated list of detected objects/subjects. Format: DESCRIPTION: [text] | OBJECTS: [list]',
                },
                {
                  type: 'image_url',
                  image_url: { url: imageUrl },
                },
              ],
            },
          ],
          max_tokens: 500,
          temperature: 0.3,
          stream: false,
          dry_run: true,
        }),
      });

      if (!response.ok) throw new Error(await response.text());
      const payload = await response.json();
      const message = payload.completion?.choices?.[0]?.message?.content;
      if (!message) throw new Error('AI did not return a response.');

      const descMatch = message.match(/DESCRIPTION:\s*([\s\S]+?)(?:\s*\|\s*OBJECTS:|$)/);
      const objMatch = message.match(/OBJECTS:\s*([\s\S]+?)$/);

      const description = descMatch?.[1]?.trim() || message;
      const objects = objMatch?.[1]
        ?.split(',')
        .map((obj: string) => obj.trim())
        .filter(Boolean) || [];

      setAiAnalysis({ status: 'ready', description, objects });
    } catch (error: any) {
      setAiAnalysis({
        status: 'error',
        description: error.message || 'AI analysis failed.',
        objects: [],
      });
    }
  }, [imageUrl, supabase]);

  const handleMouseDown = useCallback((event: React.MouseEvent) => {
    if (zoom <= 1) return;
    setIsDragging(true);
    setDragStart({
      x: event.clientX - imagePosition.x,
      y: event.clientY - imagePosition.y,
    });
  }, [zoom, imagePosition]);

  const handleMouseMove = useCallback((event: React.MouseEvent) => {
    if (!isDragging) return;
    setImagePosition({
      x: event.clientX - dragStart.x,
      y: event.clientY - dragStart.y,
    });
  }, [isDragging, dragStart]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const filterStyle = useMemo(() => {
    return `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturation}%)`;
  }, [filters]);

  const transformStyle = useMemo(() => {
    return `scale(${zoom}) rotate(${rotation}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1}) translate(${imagePosition.x / zoom}px, ${imagePosition.y / zoom}px)`;
  }, [zoom, rotation, flipH, flipV, imagePosition]);

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return 'Unknown';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  };

  useEffect(() => {
    const handleKeyboard = (event: KeyboardEvent) => {
      // Only this window's own shortcuts, only while it is the active window,
      // and never while the user is typing in a field.
      if (!isActive) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      if (event.key === 'ArrowLeft') handlePrevImage();
      if (event.key === 'ArrowRight') handleNextImage();
      if (event.key === '+' || event.key === '=') handleZoomIn();
      if (event.key === '-' || event.key === '_') handleZoomOut();
      if (event.key === 'r' || event.key === 'R') handleRotate();
      if (event.key === 'f' || event.key === 'F') handleFitToWindow();
    };

    window.addEventListener('keydown', handleKeyboard);
    return () => window.removeEventListener('keydown', handleKeyboard);
  }, [isActive, handlePrevImage, handleNextImage, handleZoomIn, handleZoomOut, handleRotate, handleFitToWindow]);

  return (
    <div className="flex h-full flex-col bg-slate-950 text-slate-100">
      <header className="flex items-center gap-3 border-b border-white/10 bg-slate-900/80 px-6 py-3">
        <ImageIcon className="h-5 w-5 text-purple-300" />
        <div className="flex-1">
          <h1 className="text-lg font-semibold text-white">Image Viewer</h1>
          <p className="text-xs text-slate-400">View and analyze images with AI-powered insights.</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrevImage}
            className="rounded-md border border-white/10 bg-white/5 p-2 hover:border-white/20 hover:bg-white/10"
            title="Previous (Left Arrow)"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-xs text-slate-400">
            {currentIndex + 1} / {SAMPLE_IMAGES.length}
          </span>
          <button
            type="button"
            onClick={handleNextImage}
            className="rounded-md border border-white/10 bg-white/5 p-2 hover:border-white/20 hover:bg-white/10"
            title="Next (Right Arrow)"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <label className="cursor-pointer rounded-md border border-white/10 bg-white/5 p-2 hover:border-white/20 hover:bg-white/10">
            <Upload className="h-4 w-4" />
            <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
          </label>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={urlInput}
              onChange={(event) => setUrlInput(event.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && handleLoadUrl()}
              placeholder="Image URL"
              className="w-48 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-purple-400/50 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleLoadUrl}
              className="rounded-md border border-white/10 bg-white/5 p-2 hover:border-white/20 hover:bg-white/10"
              title="Load URL"
            >
              <Link2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <div className="flex flex-1 flex-col border-r border-white/10">
          <div className="flex items-center justify-between border-b border-white/10 bg-slate-900/60 px-6 py-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleZoomOut}
                className="rounded-md border border-white/10 bg-white/5 p-2 hover:border-white/20 hover:bg-white/10"
                title="Zoom Out (-)"
              >
                <ZoomOut className="h-4 w-4" />
              </button>
              <span className="min-w-[4rem] text-center text-sm text-slate-300">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                onClick={handleZoomIn}
                className="rounded-md border border-white/10 bg-white/5 p-2 hover:border-white/20 hover:bg-white/10"
                title="Zoom In (+)"
              >
                <ZoomIn className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleFitToWindow}
                className="rounded-md border border-white/10 bg-white/5 px-3 py-2 text-xs hover:border-white/20 hover:bg-white/10"
                title="Fit to Window (F)"
              >
                <Maximize className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRotate}
                className="rounded-md border border-white/10 bg-white/5 p-2 hover:border-white/20 hover:bg-white/10"
                title="Rotate (R)"
              >
                <RotateCw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleFlipH}
                className={`rounded-md border p-2 ${
                  flipH
                    ? 'border-purple-400/50 bg-purple-500/20 text-purple-200'
                    : 'border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10'
                }`}
                title="Flip Horizontal"
              >
                <FlipHorizontal className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleFlipV}
                className={`rounded-md border p-2 ${
                  flipV
                    ? 'border-purple-400/50 bg-purple-500/20 text-purple-200'
                    : 'border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10'
                }`}
                title="Flip Vertical"
              >
                <FlipVertical className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowFilters((prev) => !prev)}
                className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs ${
                  showFilters
                    ? 'border-purple-400/50 bg-purple-500/20 text-purple-200'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/20 hover:bg-white/10'
                }`}
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
              </button>
              <button
                type="button"
                onClick={() => setShowInfo((prev) => !prev)}
                className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs ${
                  showInfo
                    ? 'border-purple-400/50 bg-purple-500/20 text-purple-200'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/20 hover:bg-white/10'
                }`}
              >
                <Info className="h-4 w-4" />
                Info
              </button>
            </div>
          </div>

          <div
            ref={containerRef}
            className="relative flex-1 overflow-hidden bg-slate-950"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            style={{ cursor: isDragging ? 'grabbing' : zoom > 1 ? 'grab' : 'default' }}
          >
            <div className="flex h-full w-full items-center justify-center">
              <Image
                src={imageUrl}
                alt="Viewed image"
                width={1200}
                height={800}
                className="max-h-full max-w-full object-contain transition-transform"
                style={{
                  transform: transformStyle,
                  filter: filterStyle,
                  width: 'auto',
                  height: 'auto',
                }}
                draggable={false}
                unoptimized
                priority
              />
            </div>
          </div>

          {showFilters && (
            <div className="border-t border-white/10 bg-slate-900/80 px-6 py-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-300">Image Filters</h3>
                <button
                  type="button"
                  onClick={() => setFilters({ brightness: 100, contrast: 100, saturation: 100 })}
                  className="text-xs text-slate-400 hover:text-slate-200"
                >
                  Reset
                </button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="flex items-center justify-between text-xs text-slate-400">
                    <span>Brightness</span>
                    <span>{filters.brightness}%</span>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="200"
                    value={filters.brightness}
                    onChange={(event) => setFilters({ ...filters, brightness: Number(event.target.value) })}
                    className="mt-1 w-full"
                  />
                </div>
                <div>
                  <label className="flex items-center justify-between text-xs text-slate-400">
                    <span>Contrast</span>
                    <span>{filters.contrast}%</span>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="200"
                    value={filters.contrast}
                    onChange={(event) => setFilters({ ...filters, contrast: Number(event.target.value) })}
                    className="mt-1 w-full"
                  />
                </div>
                <div>
                  <label className="flex items-center justify-between text-xs text-slate-400">
                    <span>Saturation</span>
                    <span>{filters.saturation}%</span>
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="200"
                    value={filters.saturation}
                    onChange={(event) => setFilters({ ...filters, saturation: Number(event.target.value) })}
                    className="mt-1 w-full"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        <aside className="flex w-80 flex-col bg-slate-900/60">
          {showInfo && imageInfo && (
            <div className="border-b border-white/5 px-6 py-4">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">Image Info</h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Dimensions:</span>
                  <span className="text-slate-200">
                    {imageInfo.width} x {imageInfo.height}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Size:</span>
                  <span className="text-slate-200">{formatFileSize(imageInfo.size)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Format:</span>
                  <span className="text-slate-200 uppercase">{imageInfo.format}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Zoom:</span>
                  <span className="text-slate-200">{Math.round(zoom * 100)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Rotation:</span>
                  <span className="text-slate-200">{rotation}°</span>
                </div>
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto border-b border-white/5 px-6 py-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">AI Analysis</h2>
              <button
                type="button"
                onClick={handleAIAnalysis}
                disabled={aiAnalysis.status === 'loading'}
                className="inline-flex items-center gap-2 rounded-md border border-purple-400/40 bg-purple-500/10 px-3 py-1.5 text-xs text-purple-200 hover:bg-purple-500/20 disabled:opacity-50"
              >
                {aiAnalysis.status === 'loading' ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Wand2 className="h-3.5 w-3.5" />
                    Analyze
                  </>
                )}
              </button>
            </div>

            {aiAnalysis.status === 'idle' && (
              <p className="text-xs text-slate-500">Click &quot;Analyze&quot; to generate an AI-powered description and detect objects.</p>
            )}

            {aiAnalysis.status === 'loading' && (
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin text-purple-300" />
                <span>Processing image with AI vision...</span>
              </div>
            )}

            {aiAnalysis.status === 'error' && (
              <div className="rounded-lg border border-rose-400/40 bg-rose-500/10 p-3">
                <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-rose-200">
                  <AlertCircle className="h-4 w-4" />
                  Error
                </div>
                <p className="text-xs text-rose-300">{aiAnalysis.description}</p>
              </div>
            )}

            {aiAnalysis.status === 'ready' && (
              <div className="space-y-4">
                <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                  <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-200">
                    <Eye className="h-4 w-4 text-purple-300" />
                    Description
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">{aiAnalysis.description}</p>
                </div>

                {aiAnalysis.objects.length > 0 && (
                  <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                    <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-200">
                      <Tag className="h-4 w-4 text-purple-300" />
                      Detected Objects
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {aiAnalysis.objects.map((obj, idx) => (
                        <span
                          key={idx}
                          className="rounded-md border border-purple-400/40 bg-purple-500/10 px-2 py-1 text-xs text-purple-200"
                        >
                          {obj}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="border-t border-white/5 px-6 py-4">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">Keyboard Shortcuts</h3>
            <div className="space-y-1.5 text-xs text-slate-500">
              <div className="flex justify-between">
                <span>Previous/Next</span>
                <span className="font-mono text-slate-400">← / →</span>
              </div>
              <div className="flex justify-between">
                <span>Zoom In/Out</span>
                <span className="font-mono text-slate-400">+ / -</span>
              </div>
              <div className="flex justify-between">
                <span>Rotate</span>
                <span className="font-mono text-slate-400">R</span>
              </div>
              <div className="flex justify-between">
                <span>Fit to Window</span>
                <span className="font-mono text-slate-400">F</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}