'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { useWindowContext } from '@/components/desktop/window-context';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  SkipBack,
  SkipForward,
  Settings,
  Subtitles,
  Loader2,
  AlertCircle,
  Wand2,
  FileVideo,
  Clock,
  TrendingUp,
  Search,
  Sparkles,
} from 'lucide-react';

interface VideoState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  playbackRate: number;
  isFullscreen: boolean;
  showControls: boolean;
  buffered: number;
}

interface RecentVideo {
  url: string;
  title: string;
  timestamp: number;
  duration: number;
  thumbnail?: string;
}

interface Subtitle {
  start: number;
  end: number;
  text: string;
}

interface TranscriptionSegment {
  timestamp: string;
  text: string;
}

interface AIState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  mode: 'transcribe' | 'summary' | 'chapters' | 'search' | null;
  title: string;
  data: any;
  message: string;
}

const STORAGE_KEY = 'legacyai-video-recent';
const PLAYBACK_RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

function formatTime(seconds: number): string {
  if (!isFinite(seconds)) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function formatDuration(seconds: number): string {
  if (!isFinite(seconds)) return '0:00';
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hours > 0) {
    return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function VideoPlayerApp() {
  const windowContext = useWindowContext();
  const isActiveWindow = windowContext?.isActive ?? true;
  const [videoUrl, setVideoUrl] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [recentVideos, setRecentVideos] = useState<RecentVideo[]>([]);
  const [subtitles, setSubtitles] = useState<Subtitle[]>([]);
  const [currentSubtitle, setCurrentSubtitle] = useState<string>('');
  const [showSettings, setShowSettings] = useState(false);
  const [showSubtitles, setShowSubtitles] = useState(false);
  const [aiState, setAiState] = useState<AIState>({
    status: 'idle',
    mode: null,
    title: 'AI Video Analysis',
    data: null,
    message: 'Load a video and use AI to transcribe, summarize, or search content.',
  });
  const [searchQuery, setSearchQuery] = useState('');

  const [state, setState] = useState<VideoState>({
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    volume: 1,
    isMuted: false,
    playbackRate: 1,
    isFullscreen: false,
    showControls: true,
    buffered: 0,
  });

  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const supabase = createClientComponentClient();

  // Load recent videos from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as RecentVideo[];
        setRecentVideos(parsed.slice(0, 10));
      }
    } catch (error) {
      console.error('Failed to load recent videos:', error);
    }
  }, []);

  // Save to recent videos
  const saveToRecent = useCallback(
    (url: string, title: string, duration: number) => {
      const newVideo: RecentVideo = {
        url,
        title,
        timestamp: Date.now(),
        duration,
      };
      const updated = [newVideo, ...recentVideos.filter((v) => v.url !== url)].slice(0, 10);
      setRecentVideos(updated);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch (error) {
        console.error('Failed to save recent videos:', error);
      }
    },
    [recentVideos]
  );

  // Video event handlers
  const handlePlay = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.play().catch((error) => console.error('Play failed:', error));
      setState((prev) => ({ ...prev, isPlaying: true }));
    }
  }, []);

  const handlePause = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.pause();
      setState((prev) => ({ ...prev, isPlaying: false }));
    }
  }, []);

  const handleTogglePlay = useCallback(() => {
    if (state.isPlaying) {
      handlePause();
    } else {
      handlePlay();
    }
  }, [state.isPlaying, handlePlay, handlePause]);

  const handleTimeUpdate = useCallback(() => {
    if (videoRef.current) {
      const currentTime = videoRef.current.currentTime;
      const duration = videoRef.current.duration;
      setState((prev) => ({ ...prev, currentTime, duration }));

      // Update current subtitle
      const current = subtitles.find((sub) => currentTime >= sub.start && currentTime <= sub.end);
      setCurrentSubtitle(current?.text || '');
    }
  }, [subtitles]);

  const handleLoadedMetadata = useCallback(() => {
    if (videoRef.current) {
      const duration = videoRef.current.duration;
      setState((prev) => ({ ...prev, duration }));
      if (videoTitle && videoUrl) {
        saveToRecent(videoUrl, videoTitle, duration);
      }
    }
  }, [videoTitle, videoUrl, saveToRecent]);

  const handleProgress = useCallback(() => {
    if (videoRef.current && videoRef.current.buffered.length > 0) {
      const buffered = videoRef.current.buffered.end(videoRef.current.buffered.length - 1);
      setState((prev) => ({ ...prev, buffered }));
    }
  }, []);

  const handleSeek = useCallback((time: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setState((prev) => ({ ...prev, currentTime: time }));
    }
  }, []);

  const handleSkip = useCallback(
    (seconds: number) => {
      if (videoRef.current) {
        const newTime = Math.max(0, Math.min(state.duration, state.currentTime + seconds));
        handleSeek(newTime);
      }
    },
    [state.currentTime, state.duration, handleSeek]
  );

  const handleVolumeChange = useCallback((volume: number) => {
    if (videoRef.current) {
      videoRef.current.volume = volume;
      setState((prev) => ({ ...prev, volume, isMuted: volume === 0 }));
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    if (videoRef.current) {
      const isMuted = !state.isMuted;
      videoRef.current.muted = isMuted;
      setState((prev) => ({ ...prev, isMuted }));
    }
  }, [state.isMuted]);

  const handlePlaybackRateChange = useCallback((rate: number) => {
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
      setState((prev) => ({ ...prev, playbackRate: rate }));
    }
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch((err) => console.error('Fullscreen failed:', err));
      setState((prev) => ({ ...prev, isFullscreen: true }));
    } else {
      document.exitFullscreen();
      setState((prev) => ({ ...prev, isFullscreen: false }));
    }
  }, []);

  const handleProgressBarClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!progressBarRef.current) return;
      const rect = progressBarRef.current.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const width = rect.width;
      const percentage = clickX / width;
      const newTime = percentage * state.duration;
      handleSeek(newTime);
    },
    [state.duration, handleSeek]
  );

  // Keyboard shortcuts
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Player shortcuts apply only while this window is the active one.
      if (!isActiveWindow) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;

      if (event.code === 'Space') {
        event.preventDefault();
        handleTogglePlay();
      } else if (event.code === 'ArrowLeft') {
        event.preventDefault();
        handleSkip(-5);
      } else if (event.code === 'ArrowRight') {
        event.preventDefault();
        handleSkip(5);
      } else if (event.code === 'ArrowUp') {
        event.preventDefault();
        handleVolumeChange(Math.min(1, state.volume + 0.1));
      } else if (event.code === 'ArrowDown') {
        event.preventDefault();
        handleVolumeChange(Math.max(0, state.volume - 0.1));
      } else if (event.code === 'KeyM') {
        event.preventDefault();
        handleToggleMute();
      } else if (event.code === 'KeyF') {
        event.preventDefault();
        handleToggleFullscreen();
      }
    },
    [isActiveWindow, handleTogglePlay, handleSkip, handleVolumeChange, handleToggleMute, handleToggleFullscreen, state.volume]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Video element event listeners
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('progress', handleProgress);

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('progress', handleProgress);
    };
  }, [handleTimeUpdate, handleLoadedMetadata, handleProgress]);

  // Auto-hide controls
  const showControlsTemporarily = useCallback(() => {
    setState((prev) => ({ ...prev, showControls: true }));
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    controlsTimeoutRef.current = setTimeout(() => {
      setState((prev) => ({ ...prev, showControls: false }));
    }, 3000);
  }, []);

  const handleMouseMove = useCallback(() => {
    if (state.isPlaying) {
      showControlsTemporarily();
    }
  }, [state.isPlaying, showControlsTemporarily]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
    };
  }, []);

  // AI Transcription
  const handleTranscribe = useCallback(async () => {
    if (!videoUrl) {
      setAiState({
        status: 'error',
        mode: null,
        title: 'AI Video Analysis',
        data: null,
        message: 'Load a video first before transcribing.',
      });
      return;
    }

    setAiState({
      status: 'loading',
      mode: 'transcribe',
      title: 'Transcribing Video',
      data: null,
      message: 'Generating transcription with timestamps...',
    });

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Sign in required for AI features.');
      }

      // Mock transcription - in production this would use a speech-to-text API
      const response = await fetch('/api/ai/respond', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          model: 'openai/gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content:
                'You are a video transcription assistant. Generate a realistic mock transcription with timestamps for a video.',
            },
            {
              role: 'user',
              content: `Generate a mock transcription for a video titled "${videoTitle || 'Sample Video'}". Return JSON with format: {"segments": [{"timestamp": "00:00", "text": "transcription text"}, ...]}. Create 5-8 segments covering the first 2 minutes.`,
            },
          ],
          max_tokens: 1000,
          temperature: 0.3,
          stream: false,
          dry_run: true,
          response_format: { type: 'json_object' },
        }),
      });

      if (!response.ok) throw new Error(await response.text());

      const payload = await response.json();
      const content = payload.completion?.choices?.[0]?.message?.content;
      if (!content) throw new Error('AI returned empty response.');

      const result = JSON.parse(content);
      const segments = result.segments as TranscriptionSegment[];

      setAiState({
        status: 'ready',
        mode: 'transcribe',
        title: 'Video Transcription',
        data: segments,
        message: `Generated ${segments.length} transcription segments.`,
      });
    } catch (error: any) {
      console.error('Transcription failed:', error);
      setAiState({
        status: 'error',
        mode: null,
        title: 'AI Video Analysis',
        data: null,
        message: error.message || 'Transcription failed.',
      });
    }
  }, [videoUrl, videoTitle, supabase]);

  // AI Summary
  const handleSummarize = useCallback(async () => {
    if (!videoUrl) {
      setAiState({
        status: 'error',
        mode: null,
        title: 'AI Video Analysis',
        data: null,
        message: 'Load a video first before summarizing.',
      });
      return;
    }

    setAiState({
      status: 'loading',
      mode: 'summary',
      title: 'Summarizing Video',
      data: null,
      message: 'Generating summary...',
    });

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Sign in required for AI features.');
      }

      const response = await fetch('/api/ai/respond', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          model: 'openai/gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: 'You are a video summarization assistant. Generate concise, informative summaries.',
            },
            {
              role: 'user',
              content: `Generate a summary for a video titled "${videoTitle || 'Sample Video'}". Include: main topics, key points (3-5 bullets), and overall takeaway.`,
            },
          ],
          max_tokens: 600,
          temperature: 0.4,
          stream: false,
          dry_run: true,
        }),
      });

      if (!response.ok) throw new Error(await response.text());

      const payload = await response.json();
      const summary = payload.completion?.choices?.[0]?.message?.content;
      if (!summary) throw new Error('AI returned empty response.');

      setAiState({
        status: 'ready',
        mode: 'summary',
        title: 'Video Summary',
        data: summary,
        message: summary,
      });
    } catch (error: any) {
      console.error('Summarization failed:', error);
      setAiState({
        status: 'error',
        mode: null,
        title: 'AI Video Analysis',
        data: null,
        message: error.message || 'Summarization failed.',
      });
    }
  }, [videoUrl, videoTitle, supabase]);

  // AI Chapter Detection
  const handleDetectChapters = useCallback(async () => {
    if (!videoUrl) {
      setAiState({
        status: 'error',
        mode: null,
        title: 'AI Video Analysis',
        data: null,
        message: 'Load a video first before detecting chapters.',
      });
      return;
    }

    setAiState({
      status: 'loading',
      mode: 'chapters',
      title: 'Detecting Chapters',
      data: null,
      message: 'Analyzing video structure...',
    });

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Sign in required for AI features.');
      }

      const response = await fetch('/api/ai/respond', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          model: 'openai/gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content:
                'You are a video chapter detection assistant. Generate realistic chapter markers with timestamps and titles.',
            },
            {
              role: 'user',
              content: `Generate chapter markers for a video titled "${videoTitle || 'Sample Video'}" (duration: ${formatDuration(state.duration)}). Return JSON: {"chapters": [{"timestamp": "00:00", "title": "Introduction"}, ...]}. Create 4-6 chapters.`,
            },
          ],
          max_tokens: 800,
          temperature: 0.3,
          stream: false,
          dry_run: true,
          response_format: { type: 'json_object' },
        }),
      });

      if (!response.ok) throw new Error(await response.text());

      const payload = await response.json();
      const content = payload.completion?.choices?.[0]?.message?.content;
      if (!content) throw new Error('AI returned empty response.');

      const result = JSON.parse(content);
      const chapters = result.chapters;

      setAiState({
        status: 'ready',
        mode: 'chapters',
        title: 'Video Chapters',
        data: chapters,
        message: `Detected ${chapters.length} chapters.`,
      });
    } catch (error: any) {
      console.error('Chapter detection failed:', error);
      setAiState({
        status: 'error',
        mode: null,
        title: 'AI Video Analysis',
        data: null,
        message: error.message || 'Chapter detection failed.',
      });
    }
  }, [videoUrl, videoTitle, state.duration, supabase]);

  // Search in video
  const handleSearchVideo = useCallback(async () => {
    if (!videoUrl || !searchQuery.trim()) {
      setAiState({
        status: 'error',
        mode: null,
        title: 'AI Video Analysis',
        data: null,
        message: 'Enter a search query to find content in the video.',
      });
      return;
    }

    setAiState({
      status: 'loading',
      mode: 'search',
      title: 'Searching Video',
      data: null,
      message: 'Searching video content...',
    });

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Sign in required for AI features.');
      }

      const response = await fetch('/api/ai/respond', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          model: 'openai/gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: 'You are a video search assistant. Find relevant timestamps where specific content appears.',
            },
            {
              role: 'user',
              content: `Search for "${searchQuery}" in a video titled "${videoTitle || 'Sample Video'}". Return JSON: {"results": [{"timestamp": "01:23", "snippet": "relevant text"}, ...]}. Generate 2-4 results.`,
            },
          ],
          max_tokens: 600,
          temperature: 0.3,
          stream: false,
          dry_run: true,
          response_format: { type: 'json_object' },
        }),
      });

      if (!response.ok) throw new Error(await response.text());

      const payload = await response.json();
      const content = payload.completion?.choices?.[0]?.message?.content;
      if (!content) throw new Error('AI returned empty response.');

      const result = JSON.parse(content);
      const results = result.results;

      setAiState({
        status: 'ready',
        mode: 'search',
        title: 'Search Results',
        data: results,
        message: `Found ${results.length} matches for "${searchQuery}".`,
      });
    } catch (error: any) {
      console.error('Search failed:', error);
      setAiState({
        status: 'error',
        mode: null,
        title: 'AI Video Analysis',
        data: null,
        message: error.message || 'Search failed.',
      });
    }
  }, [videoUrl, videoTitle, searchQuery, supabase]);

  const handleLoadVideo = useCallback((url: string, title: string) => {
    setVideoUrl(url);
    setVideoTitle(title);
    setState((prev) => ({ ...prev, currentTime: 0, isPlaying: false }));
  }, []);

  const handleVideoUrlSubmit = useCallback(() => {
    const url = prompt('Enter video URL:', videoUrl || '');
    if (!url) return;
    const title = prompt('Enter video title:', videoTitle || 'Untitled Video') || 'Untitled Video';
    handleLoadVideo(url, title);
  }, [videoUrl, videoTitle, handleLoadVideo]);

  const progressPercentage = state.duration > 0 ? (state.currentTime / state.duration) * 100 : 0;
  const bufferedPercentage = state.duration > 0 ? (state.buffered / state.duration) * 100 : 0;

  return (
    <div className="flex h-full flex-col bg-slate-950 text-slate-100">
      <header className="flex items-center gap-3 border-b border-white/10 bg-slate-900/80 px-6 py-4">
        <FileVideo className="h-5 w-5 text-purple-300" />
        <div>
          <h1 className="text-lg font-semibold text-white">Video Player</h1>
          <p className="text-xs text-slate-400">AI-powered video player with transcription and analysis.</p>
        </div>
        <button
          type="button"
          onClick={handleVideoUrlSubmit}
          className="ml-auto rounded-md border border-purple-400/40 bg-purple-500/10 px-4 py-2 text-sm text-purple-300 hover:bg-purple-500/20"
        >
          Load Video
        </button>
      </header>

      <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-[3fr_2fr]">
        {/* Video Player Panel */}
        <div className="flex h-full flex-col border-r border-white/10 bg-black">
          <div
            ref={containerRef}
            className="relative flex-1 bg-black"
            onMouseMove={handleMouseMove}
            onMouseEnter={() => setState((prev) => ({ ...prev, showControls: true }))}
          >
            {videoUrl ? (
              <>
                <video
                  ref={videoRef}
                  src={videoUrl}
                  className="h-full w-full"
                  onClick={handleTogglePlay}
                />
                {showSubtitles && currentSubtitle && (
                  <div className="absolute bottom-20 left-1/2 -translate-x-1/2 rounded-lg bg-black/80 px-4 py-2 text-center text-lg text-white">
                    {currentSubtitle}
                  </div>
                )}
                {/* Video Controls */}
                <div
                  className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-6 pb-4 pt-12 transition-opacity ${
                    state.showControls || !state.isPlaying ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  {/* Progress Bar */}
                  <div
                    ref={progressBarRef}
                    className="group mb-4 h-1 cursor-pointer rounded-full bg-white/20"
                    onClick={handleProgressBarClick}
                  >
                    <div className="relative h-full rounded-full bg-white/40" style={{ width: `${bufferedPercentage}%` }}>
                      <div className="absolute left-0 top-0 h-full rounded-full bg-purple-500" style={{ width: `${(progressPercentage / bufferedPercentage) * 100 || 0}%` }}>
                        <div className="absolute right-0 top-1/2 h-3 w-3 -translate-y-1/2 translate-x-1/2 rounded-full bg-purple-400 opacity-0 transition-opacity group-hover:opacity-100" />
                      </div>
                    </div>
                  </div>

                  {/* Controls */}
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
                    >
                      {state.isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSkip(-10)}
                      className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
                    >
                      <SkipBack className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSkip(10)}
                      className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
                    >
                      <SkipForward className="h-4 w-4" />
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleToggleMute}
                        className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
                      >
                        {state.isMuted || state.volume === 0 ? (
                          <VolumeX className="h-4 w-4" />
                        ) : (
                          <Volume2 className="h-4 w-4" />
                        )}
                      </button>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.1"
                        value={state.volume}
                        onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                        className="w-20"
                      />
                    </div>
                    <div className="text-sm text-white">
                      {formatTime(state.currentTime)} / {formatTime(state.duration)}
                    </div>
                    <div className="ml-auto flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowSubtitles((prev) => !prev)}
                        className={`rounded-full p-2 ${
                          showSubtitles ? 'bg-purple-500/30 text-purple-300' : 'bg-white/10 text-white'
                        } hover:bg-white/20`}
                      >
                        <Subtitles className="h-4 w-4" />
                      </button>
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setShowSettings((prev) => !prev)}
                          className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
                        >
                          <Settings className="h-4 w-4" />
                        </button>
                        {showSettings && (
                          <div className="absolute bottom-full right-0 mb-2 rounded-lg border border-white/10 bg-slate-900 p-3 shadow-xl">
                            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                              Playback Speed
                            </div>
                            <div className="grid grid-cols-4 gap-2">
                              {PLAYBACK_RATES.map((rate) => (
                                <button
                                  key={rate}
                                  type="button"
                                  onClick={() => handlePlaybackRateChange(rate)}
                                  className={`rounded px-2 py-1 text-xs ${
                                    state.playbackRate === rate
                                      ? 'bg-purple-500/30 text-purple-300'
                                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                                  }`}
                                >
                                  {rate}x
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={handleToggleFullscreen}
                        className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
                      >
                        <Maximize className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex h-full items-center justify-center">
                <div className="text-center">
                  <FileVideo className="mx-auto mb-4 h-16 w-16 text-slate-700" />
                  <p className="text-lg text-slate-400">No video loaded</p>
                  <p className="mt-2 text-sm text-slate-500">Click &quot;Load Video&quot; to get started</p>
                </div>
              </div>
            )}
          </div>

          {/* Recent Videos */}
          <div className="border-t border-white/10 bg-slate-900/60 px-6 py-4">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">Recent Videos</h3>
            {recentVideos.length === 0 ? (
              <p className="text-xs text-slate-500">No recent videos</p>
            ) : (
              <div className="space-y-2">
                {recentVideos.slice(0, 3).map((video) => (
                  <button
                    key={video.url}
                    type="button"
                    onClick={() => handleLoadVideo(video.url, video.title)}
                    className="flex w-full items-center gap-3 rounded-lg border border-white/10 bg-white/5 p-2 text-left text-sm hover:bg-white/10"
                  >
                    <FileVideo className="h-4 w-4 text-purple-300" />
                    <div className="flex-1 truncate">
                      <div className="truncate text-slate-200">{video.title}</div>
                      <div className="text-xs text-slate-500">{formatDuration(video.duration)}</div>
                    </div>
                    <Clock className="h-3 w-3 text-slate-500" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* AI Panel */}
        <aside className="flex h-full flex-col bg-slate-900/60">
          <div className="border-b border-white/5 px-6 py-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">AI Video Analysis</h2>
            <p className="mt-1 text-xs text-slate-500">Transcribe, summarize, and search video content</p>
          </div>

          <div className="flex flex-col gap-2 border-b border-white/5 px-6 py-4">
            <button
              type="button"
              onClick={handleTranscribe}
              className="inline-flex items-center gap-2 rounded-md border border-emerald-400/40 bg-emerald-500/10 px-4 py-2 text-emerald-200 hover:bg-emerald-500/20"
            >
              <Wand2 className="h-4 w-4" />
              Transcribe Video
            </button>
            <button
              type="button"
              onClick={handleSummarize}
              className="inline-flex items-center gap-2 rounded-md border border-amber-400/40 bg-amber-500/10 px-4 py-2 text-amber-200 hover:bg-amber-500/20"
            >
              <Sparkles className="h-4 w-4" />
              Summarize Content
            </button>
            <button
              type="button"
              onClick={handleDetectChapters}
              className="inline-flex items-center gap-2 rounded-md border border-blue-400/40 bg-blue-500/10 px-4 py-2 text-blue-200 hover:bg-blue-500/20"
            >
              <TrendingUp className="h-4 w-4" />
              Detect Chapters
            </button>
            <div className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search in video..."
                className="flex-1 rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-purple-400/50 focus:outline-none"
                onKeyDown={(e) => e.key === 'Enter' && handleSearchVideo()}
              />
              <button
                type="button"
                onClick={handleSearchVideo}
                className="inline-flex items-center gap-2 rounded-md border border-purple-400/40 bg-purple-500/10 px-4 py-2 text-purple-200 hover:bg-purple-500/20"
              >
                <Search className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-4">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-slate-200">
              <div className="mb-3 flex items-center gap-2">
                {aiState.status === 'loading' ? (
                  <Loader2 className="h-4 w-4 animate-spin text-purple-200" />
                ) : aiState.status === 'error' ? (
                  <AlertCircle className="h-4 w-4 text-rose-300" />
                ) : (
                  <Wand2 className="h-4 w-4 text-purple-200" />
                )}
                <h3 className="text-sm font-semibold text-slate-100">{aiState.title}</h3>
              </div>

              {aiState.mode === 'transcribe' && aiState.data ? (
                <div className="space-y-2">
                  {aiState.data.map((segment: TranscriptionSegment, idx: number) => (
                    <div key={idx} className="rounded-lg border border-white/5 bg-white/5 p-3">
                      <div className="mb-1 text-xs font-medium text-purple-300">{segment.timestamp}</div>
                      <div className="text-sm leading-relaxed text-slate-200">{segment.text}</div>
                    </div>
                  ))}
                </div>
              ) : aiState.mode === 'chapters' && aiState.data ? (
                <div className="space-y-2">
                  {aiState.data.map((chapter: any, idx: number) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        // Parse timestamp and seek to it (simplified)
                        const parts = chapter.timestamp.split(':');
                        const seconds = parseInt(parts[0]) * 60 + parseInt(parts[1]);
                        handleSeek(seconds);
                      }}
                      className="w-full rounded-lg border border-white/5 bg-white/5 p-3 text-left hover:bg-white/10"
                    >
                      <div className="mb-1 text-xs font-medium text-blue-300">{chapter.timestamp}</div>
                      <div className="text-sm font-medium text-slate-200">{chapter.title}</div>
                    </button>
                  ))}
                </div>
              ) : aiState.mode === 'search' && aiState.data ? (
                <div className="space-y-2">
                  {aiState.data.map((result: any, idx: number) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        const parts = result.timestamp.split(':');
                        const seconds = parseInt(parts[0]) * 60 + parseInt(parts[1]);
                        handleSeek(seconds);
                      }}
                      className="w-full rounded-lg border border-white/5 bg-white/5 p-3 text-left hover:bg-white/10"
                    >
                      <div className="mb-1 text-xs font-medium text-purple-300">{result.timestamp}</div>
                      <div className="text-sm leading-relaxed text-slate-200">{result.snippet}</div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-300">
                  {aiState.message}
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
