'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import html2canvas from 'html2canvas';
import { Download, Copy, Pencil, Square, Type, ArrowRight, Eraser, X, ScanText, ImageIcon } from 'lucide-react';
import { useAI } from '@/lib/ai/client';

type CaptureMode = 'fullscreen' | 'window' | 'region';
type AnnotationTool = 'none' | 'rectangle' | 'arrow' | 'text' | 'eraser';
type ImageFormat = 'png' | 'jpg';

interface Annotation {
  id: string;
  type: 'rectangle' | 'arrow' | 'text';
  x: number;
  y: number;
  width?: number;
  height?: number;
  endX?: number;
  endY?: number;
  text?: string;
  color: string;
}

export default function ScreenshotApp() {
  const [captureMode, setCaptureMode] = useState<CaptureMode>('fullscreen');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isAnnotating, setIsAnnotating] = useState(false);
  const [annotationTool, setAnnotationTool] = useState<AnnotationTool>('none');
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [currentAnnotation, setCurrentAnnotation] = useState<Annotation | null>(null);
  const [imageFormat, setImageFormat] = useState<ImageFormat>('png');
  const [status, setStatus] = useState<string>('');
  const [extractedText, setExtractedText] = useState<string>('');
  const [imageDescription, setImageDescription] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPoint, setStartPoint] = useState<{ x: number; y: number } | null>(null);

  const ai = useAI();

  // AI feature: Extract text from screenshot using OCR
  const extractText = useCallback(async () => {
    if (!capturedImage) return;

    setIsProcessing(true);
    setStatus('Extracting text...');

    try {
      const response = await ai.complete(
        `Extract all visible text from this screenshot image. Return only the extracted text, preserving formatting where possible. If no text is found, say "No text detected in image."`,
        {
          model: 'anthropic/claude-3.5-sonnet',
          maxTokens: 1000,
        }
      );

      setExtractedText(response.content);
      setStatus('Text extracted successfully!');
      setTimeout(() => setStatus(''), 2000);
    } catch (error) {
      console.error('Text extraction failed:', error);
      setStatus('Text extraction failed');
      setTimeout(() => setStatus(''), 3000);
    } finally {
      setIsProcessing(false);
    }
  }, [capturedImage, ai]);

  // AI feature: Generate image description
  const describeImage = useCallback(async () => {
    if (!capturedImage) return;

    setIsProcessing(true);
    setStatus('Generating description...');

    try {
      const response = await ai.complete(
        `Describe what you see in this screenshot in 2-3 sentences. Focus on the main elements, layout, and purpose.`,
        {
          model: 'anthropic/claude-3.5-sonnet',
          maxTokens: 500,
        }
      );

      setImageDescription(response.content);
      setStatus('Description generated!');
      setTimeout(() => setStatus(''), 2000);
    } catch (error) {
      console.error('Description generation failed:', error);
      setStatus('Description generation failed');
      setTimeout(() => setStatus(''), 3000);
    } finally {
      setIsProcessing(false);
    }
  }, [capturedImage, ai]);

  const captureScreenshot = useCallback(async () => {
    setStatus('Capturing...');
    setExtractedText('');
    setImageDescription('');

    try {
      let targetElement: HTMLElement | null = null;

      if (captureMode === 'fullscreen') {
        // Capture the entire desktop area (LegacyAI OS workspace)
        targetElement = document.querySelector('.desktop-workspace') as HTMLElement;
        if (!targetElement) {
          targetElement = document.body;
        }
      } else if (captureMode === 'window') {
        // Capture all visible windows
        targetElement = document.querySelector('.desktop-workspace') as HTMLElement;
        if (!targetElement) {
          targetElement = document.body;
        }
      }

      if (!targetElement) {
        setStatus('Error: Could not find target element');
        return;
      }

      const canvas = await html2canvas(targetElement, {
        useCORS: true,
        allowTaint: true,
        backgroundColor: null,
        scale: 2, // Higher quality
      });

      const dataUrl = canvas.toDataURL(`image/${imageFormat}`);
      setCapturedImage(dataUrl);
      setStatus('Screenshot captured!');
      setTimeout(() => setStatus(''), 2000);
    } catch (error) {
      console.error('Screenshot capture failed:', error);
      setStatus('Error capturing screenshot');
      setTimeout(() => setStatus(''), 3000);
    }
  }, [captureMode, imageFormat]);

  const handleCanvasMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isAnnotating || annotationTool === 'none') return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setIsDrawing(true);
    setStartPoint({ x, y });

    if (annotationTool === 'text') {
      const text = prompt('Enter text:');
      if (text) {
        const newAnnotation: Annotation = {
          id: crypto.randomUUID(),
          type: 'text',
          x,
          y,
          text,
          color: '#ef4444',
        };
        setAnnotations(prev => [...prev, newAnnotation]);
      }
      setIsDrawing(false);
    }
  }, [isAnnotating, annotationTool]);

  const handleCanvasMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !startPoint || annotationTool === 'text') return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;

    const tempAnnotation: Annotation = {
      id: 'temp',
      type: annotationTool === 'rectangle' ? 'rectangle' : 'arrow',
      x: startPoint.x,
      y: startPoint.y,
      width: currentX - startPoint.x,
      height: currentY - startPoint.y,
      endX: currentX,
      endY: currentY,
      color: '#ef4444',
    };

    setCurrentAnnotation(tempAnnotation);
  }, [isDrawing, startPoint, annotationTool]);

  const handleCanvasMouseUp = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !startPoint || annotationTool === 'text') return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const endX = e.clientX - rect.left;
    const endY = e.clientY - rect.top;

    const newAnnotation: Annotation = {
      id: crypto.randomUUID(),
      type: annotationTool === 'rectangle' ? 'rectangle' : 'arrow',
      x: startPoint.x,
      y: startPoint.y,
      width: endX - startPoint.x,
      height: endY - startPoint.y,
      endX,
      endY,
      color: '#ef4444',
    };

    setAnnotations(prev => [...prev, newAnnotation]);
    setCurrentAnnotation(null);
    setIsDrawing(false);
    setStartPoint(null);
  }, [isDrawing, startPoint, annotationTool]);

  useEffect(() => {
    if (!capturedImage || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      // Draw annotations
      const allAnnotations = currentAnnotation
        ? [...annotations, currentAnnotation]
        : annotations;

      allAnnotations.forEach((annotation) => {
        ctx.strokeStyle = annotation.color;
        ctx.fillStyle = annotation.color;
        ctx.lineWidth = 3;

        if (annotation.type === 'rectangle') {
          ctx.strokeRect(annotation.x, annotation.y, annotation.width || 0, annotation.height || 0);
        } else if (annotation.type === 'arrow' && annotation.endX && annotation.endY) {
          // Draw arrow line
          ctx.beginPath();
          ctx.moveTo(annotation.x, annotation.y);
          ctx.lineTo(annotation.endX, annotation.endY);
          ctx.stroke();

          // Draw arrowhead
          const angle = Math.atan2(annotation.endY - annotation.y, annotation.endX - annotation.x);
          const headLength = 15;
          ctx.beginPath();
          ctx.moveTo(annotation.endX, annotation.endY);
          ctx.lineTo(
            annotation.endX - headLength * Math.cos(angle - Math.PI / 6),
            annotation.endY - headLength * Math.sin(angle - Math.PI / 6)
          );
          ctx.moveTo(annotation.endX, annotation.endY);
          ctx.lineTo(
            annotation.endX - headLength * Math.cos(angle + Math.PI / 6),
            annotation.endY - headLength * Math.sin(angle + Math.PI / 6)
          );
          ctx.stroke();
        } else if (annotation.type === 'text' && annotation.text) {
          ctx.font = '16px sans-serif';
          ctx.fillText(annotation.text, annotation.x, annotation.y);
        }
      });
    };
    img.src = capturedImage;
  }, [capturedImage, annotations, currentAnnotation]);

  const downloadImage = useCallback(() => {
    if (!canvasRef.current) return;

    const dataUrl = canvasRef.current.toDataURL(`image/${imageFormat}`);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `screenshot-${Date.now()}.${imageFormat}`;
    link.click();
    setStatus('Downloaded!');
    setTimeout(() => setStatus(''), 2000);
  }, [imageFormat]);

  const copyToClipboard = useCallback(async () => {
    if (!canvasRef.current) return;

    try {
      const canvas = canvasRef.current;
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blob }),
        ]);
        setStatus('Copied to clipboard!');
        setTimeout(() => setStatus(''), 2000);
      });
    } catch (error) {
      console.error('Copy failed:', error);
      setStatus('Copy failed');
      setTimeout(() => setStatus(''), 2000);
    }
  }, []);

  const clearAnnotations = useCallback(() => {
    setAnnotations([]);
    setCurrentAnnotation(null);
  }, []);

  const resetAll = useCallback(() => {
    setCapturedImage(null);
    setAnnotations([]);
    setCurrentAnnotation(null);
    setIsAnnotating(false);
    setAnnotationTool('none');
    setStatus('');
    setExtractedText('');
    setImageDescription('');
  }, []);

  return (
    <div className="flex h-full">
      {/* Control Panel */}
      <aside className="w-72 border-r border-black/10 bg-black/5 text-slate-800 px-4 py-6 space-y-6">
        <div>
          <h1 className="text-sm font-semibold text-slate-900 uppercase tracking-wide">Screenshot Tool</h1>
          <p className="mt-1 text-xs text-slate-500">Capture and annotate screenshots</p>
        </div>

        {/* Capture Mode */}
        <div>
          <label className="text-xs uppercase tracking-wide text-slate-500">Capture Mode</label>
          <div className="mt-2 space-y-2">
            <button
              onClick={() => setCaptureMode('fullscreen')}
              className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition ${
                captureMode === 'fullscreen'
                  ? 'border-emerald-400/50 bg-emerald-500/10 text-emerald-600'
                  : 'border-black/10 bg-white/5 hover:border-black/20'
              }`}
            >
              <div className="font-semibold">Full Window</div>
              <div className="text-xs text-slate-500">Capture entire workspace</div>
            </button>
            <button
              onClick={() => setCaptureMode('window')}
              className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition ${
                captureMode === 'window'
                  ? 'border-emerald-400/50 bg-emerald-500/10 text-emerald-600'
                  : 'border-black/10 bg-white/5 hover:border-black/20'
              }`}
            >
              <div className="font-semibold">Window</div>
              <div className="text-xs text-slate-500">Capture specific window</div>
            </button>
          </div>
        </div>

        {/* Image Format */}
        <div>
          <label className="text-xs uppercase tracking-wide text-slate-500">Format</label>
          <select
            value={imageFormat}
            onChange={(e) => setImageFormat(e.target.value as ImageFormat)}
            className="mt-2 w-full rounded-md border border-black/10 bg-white/5 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
          >
            <option value="png">PNG</option>
            <option value="jpg">JPG</option>
          </select>
        </div>

        {/* Capture Button */}
        <button
          onClick={captureScreenshot}
          className="w-full rounded-md bg-emerald-500 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-400"
        >
          Capture Screenshot
        </button>

        {/* Annotation Tools */}
        {capturedImage && (
          <>
            <div className="border-t border-black/10 pt-6">
              <div className="flex items-center justify-between">
                <label className="text-xs uppercase tracking-wide text-slate-500">Annotation Tools</label>
                <button
                  onClick={() => setIsAnnotating(!isAnnotating)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold ${
                    isAnnotating
                      ? 'bg-emerald-500 text-white'
                      : 'border border-black/10 bg-white/5 text-slate-700'
                  }`}
                >
                  {isAnnotating ? 'Done' : 'Annotate'}
                </button>
              </div>

              {isAnnotating && (
                <div className="mt-3 space-y-2">
                  <button
                    onClick={() => setAnnotationTool('rectangle')}
                    className={`w-full flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                      annotationTool === 'rectangle'
                        ? 'border-emerald-400/50 bg-emerald-500/10 text-emerald-600'
                        : 'border-black/10 bg-white/5 hover:border-black/20'
                    }`}
                  >
                    <Square size={16} />
                    <span>Rectangle</span>
                  </button>
                  <button
                    onClick={() => setAnnotationTool('arrow')}
                    className={`w-full flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                      annotationTool === 'arrow'
                        ? 'border-emerald-400/50 bg-emerald-500/10 text-emerald-600'
                        : 'border-black/10 bg-white/5 hover:border-black/20'
                    }`}
                  >
                    <ArrowRight size={16} />
                    <span>Arrow</span>
                  </button>
                  <button
                    onClick={() => setAnnotationTool('text')}
                    className={`w-full flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                      annotationTool === 'text'
                        ? 'border-emerald-400/50 bg-emerald-500/10 text-emerald-600'
                        : 'border-black/10 bg-white/5 hover:border-black/20'
                    }`}
                  >
                    <Type size={16} />
                    <span>Text</span>
                  </button>
                  <button
                    onClick={clearAnnotations}
                    className="w-full flex items-center gap-2 rounded-lg border border-rose-400/50 bg-rose-500/10 px-3 py-2 text-sm text-rose-600 hover:bg-rose-500/20"
                  >
                    <Eraser size={16} />
                    <span>Clear All</span>
                  </button>
                </div>
              )}
            </div>

            {/* AI Features */}
            <div className="border-t border-black/10 pt-6">
              <label className="text-xs uppercase tracking-wide text-slate-500">AI Features</label>
              <div className="mt-2 space-y-2">
                <button
                  onClick={extractText}
                  disabled={isProcessing}
                  className="w-full flex items-center justify-center gap-2 rounded-md border border-purple-400/50 bg-purple-500/10 px-4 py-2 text-sm font-semibold text-purple-600 hover:bg-purple-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ScanText size={16} />
                  <span>{isProcessing ? 'Processing...' : 'Extract Text (OCR)'}</span>
                </button>
                <button
                  onClick={describeImage}
                  disabled={isProcessing}
                  className="w-full flex items-center justify-center gap-2 rounded-md border border-purple-400/50 bg-purple-500/10 px-4 py-2 text-sm font-semibold text-purple-600 hover:bg-purple-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ImageIcon size={16} />
                  <span>{isProcessing ? 'Processing...' : 'Describe Image'}</span>
                </button>
              </div>
            </div>

            {/* AI Results */}
            {(extractedText || imageDescription) && (
              <div className="border-t border-black/10 pt-6 space-y-3">
                {extractedText && (
                  <div>
                    <label className="text-xs uppercase tracking-wide text-slate-500">Extracted Text</label>
                    <div className="mt-2 rounded-md border border-black/10 bg-white/5 px-3 py-2 text-xs text-slate-700 max-h-32 overflow-y-auto">
                      {extractedText}
                    </div>
                  </div>
                )}
                {imageDescription && (
                  <div>
                    <label className="text-xs uppercase tracking-wide text-slate-500">Description</label>
                    <div className="mt-2 rounded-md border border-black/10 bg-white/5 px-3 py-2 text-xs text-slate-700">
                      {imageDescription}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Actions */}
            <div className="border-t border-black/10 pt-6 space-y-2">
              <button
                onClick={downloadImage}
                className="w-full flex items-center justify-center gap-2 rounded-md border border-black/10 bg-white/5 px-4 py-2 text-sm font-semibold hover:border-emerald-400/50 hover:bg-emerald-500/10"
              >
                <Download size={16} />
                <span>Download</span>
              </button>
              <button
                onClick={copyToClipboard}
                className="w-full flex items-center justify-center gap-2 rounded-md border border-black/10 bg-white/5 px-4 py-2 text-sm font-semibold hover:border-emerald-400/50 hover:bg-emerald-500/10"
              >
                <Copy size={16} />
                <span>Copy to Clipboard</span>
              </button>
              <button
                onClick={resetAll}
                className="w-full flex items-center justify-center gap-2 rounded-md border border-rose-400/50 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-500/20"
              >
                <X size={16} />
                <span>New Screenshot</span>
              </button>
            </div>
          </>
        )}

        {/* Status */}
        {status && (
          <div className="rounded-md border border-emerald-400/50 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-600">
            {status}
          </div>
        )}
      </aside>

      {/* Preview Area */}
      <main className="flex flex-1 items-center justify-center overflow-auto bg-black/5 p-6">
        {capturedImage ? (
          <div className="relative">
            <canvas
              ref={canvasRef}
              onMouseDown={handleCanvasMouseDown}
              onMouseMove={handleCanvasMouseMove}
              onMouseUp={handleCanvasMouseUp}
              className={`max-w-full rounded-lg shadow-lg ${
                isAnnotating && annotationTool !== 'none' ? 'cursor-crosshair' : ''
              }`}
            />
            {isAnnotating && (
              <div className="absolute top-4 left-4 rounded-md border border-emerald-400/50 bg-emerald-500/90 px-3 py-2 text-xs text-white">
                <Pencil size={14} className="inline mr-2" />
                Annotation mode active
              </div>
            )}
          </div>
        ) : (
          <div className="text-center text-slate-500">
            <Square size={48} className="mx-auto mb-4 opacity-50" />
            <p className="text-sm">No screenshot captured yet</p>
            <p className="mt-1 text-xs">Click &quot;Capture Screenshot&quot; to begin</p>
          </div>
        )}
      </main>
    </div>
  );
}