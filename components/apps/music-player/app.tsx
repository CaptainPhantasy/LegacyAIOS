'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import {
  Music2,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Repeat,
  Shuffle,
  List,
  Plus,
  Trash2,
  X,
  Sparkles,
} from 'lucide-react';
import { useAI } from '@/lib/ai/client';

interface Track {
  id: string;
  title: string;
  artist: string;
  albumArt?: string;
  url: string;
  duration?: number;
  genre?: string;
  mood?: string;
  bpm?: number;
}

interface Playlist {
  id: string;
  name: string;
  tracks: Track[];
  mood?: string;
}

const STORAGE_KEY = 'legacyai-music-playlists';

// Sample tracks for demo
const DEMO_TRACKS: Track[] = [
  {
    id: 'demo-1',
    title: 'Sample Track 1',
    artist: 'Demo Artist',
    url: '', // Empty URL for demo
  },
  {
    id: 'demo-2',
    title: 'Sample Track 2',
    artist: 'Demo Artist',
    url: '',
  },
];

function formatTime(seconds: number): string {
  if (!isFinite(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function MusicPlayerApp() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const aiClient = useAI();
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [currentPlaylist, setCurrentPlaylist] = useState<Playlist | null>(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.7);
  const [isMuted, setIsMuted] = useState(false);
  const [repeatMode, setRepeatMode] = useState<'off' | 'all' | 'one'>('off');
  const [shuffleMode, setShuffleMode] = useState(false);
  const [showPlaylistPanel, setShowPlaylistPanel] = useState(true);
  const [isAddingTrack, setIsAddingTrack] = useState(false);
  const [newTrackUrl, setNewTrackUrl] = useState('');
  const [newTrackTitle, setNewTrackTitle] = useState('');
  const [newTrackArtist, setNewTrackArtist] = useState('');
  const [isGeneratingPlaylist, setIsGeneratingPlaylist] = useState(false);
  const [playlistMood, setPlaylistMood] = useState('');

  // Load playlists from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setPlaylists(parsed);
        if (parsed.length > 0) {
          setCurrentPlaylist(parsed[0]);
        }
      } else {
        // Create default playlist with demo tracks
        const defaultPlaylist: Playlist = {
          id: 'default',
          name: 'My Playlist',
          tracks: DEMO_TRACKS,
        };
        setPlaylists([defaultPlaylist]);
        setCurrentPlaylist(defaultPlaylist);
        localStorage.setItem(STORAGE_KEY, JSON.stringify([defaultPlaylist]));
      }
    } catch (error) {
      console.error('Failed to load playlists:', error);
    }
  }, []);

  // Save playlists to localStorage
  useEffect(() => {
    if (playlists.length > 0) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(playlists));
      } catch (error) {
        console.error('Failed to save playlists:', error);
      }
    }
  }, [playlists]);

  const currentTrack = currentPlaylist?.tracks[currentTrackIndex];

  // Memoized handlers
  const handleNext = useCallback(() => {
    if (!currentPlaylist) return;

    if (repeatMode === 'one') {
      audioRef.current?.play();
      return;
    }

    let nextIndex: number;
    if (shuffleMode) {
      nextIndex = Math.floor(Math.random() * currentPlaylist.tracks.length);
    } else {
      nextIndex = currentTrackIndex + 1;
      if (nextIndex >= currentPlaylist.tracks.length) {
        nextIndex = repeatMode === 'all' ? 0 : currentTrackIndex;
      }
    }

    setCurrentTrackIndex(nextIndex);
  }, [currentPlaylist, currentTrackIndex, repeatMode, shuffleMode]);

  const handlePrevious = useCallback(() => {
    if (!currentPlaylist) return;

    // If more than 3 seconds into the track, restart it
    if (currentTime > 3) {
      const audio = audioRef.current;
      if (audio) audio.currentTime = 0;
      return;
    }

    let prevIndex: number;
    if (shuffleMode) {
      prevIndex = Math.floor(Math.random() * currentPlaylist.tracks.length);
    } else {
      prevIndex = currentTrackIndex - 1;
      if (prevIndex < 0) {
        prevIndex = repeatMode === 'all' ? currentPlaylist.tracks.length - 1 : 0;
      }
    }

    setCurrentTrackIndex(prevIndex);
  }, [currentPlaylist, currentTrackIndex, currentTime, repeatMode, shuffleMode]);

  const handlePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack?.url) return;

    if (isPlaying) {
      audio.pause();
    } else {
      audio.play().catch((error) => {
        console.error('Playback failed:', error);
        setIsPlaying(false);
      });
    }
  }, [currentTrack?.url, isPlaying]);

  // AI Playlist Generation
  const generateAIPlaylist = useCallback(async () => {
    if (!playlistMood.trim()) return;

    setIsGeneratingPlaylist(true);
    try {
      const existingTracks = currentPlaylist?.tracks || [];
      const context = `Generate a music playlist based on mood: "${playlistMood}".

Existing tracks in library: ${existingTracks.map(t => `${t.title} by ${t.artist}`).join(', ') || 'None'}

Create 8-10 recommended song suggestions that match this mood. For each song include:
- title
- artist
- genre
- mood description
- estimated BPM (beats per minute)

Format as JSON array with objects containing: title, artist, genre, mood, bpm (number)`;

      const response = await aiClient.chat(
        [{ role: 'user', content: context }],
        {
          model: 'openai/gpt-4o-mini',
          responseFormat: 'json_object',
          maxTokens: 1500,
        }
      );

      const result = JSON.parse(response.content);
      const suggestions = result.songs || result.tracks || result.playlist || [];

      if (Array.isArray(suggestions) && suggestions.length > 0) {
        const newTracks: Track[] = suggestions.map((song: any, index: number) => ({
          id: `ai-${Date.now()}-${index}`,
          title: song.title || 'Unknown Title',
          artist: song.artist || 'Unknown Artist',
          url: '', // User will need to add URL
          genre: song.genre,
          mood: song.mood || playlistMood,
          bpm: song.bpm || undefined,
        }));

        const aiPlaylist: Playlist = {
          id: `playlist-${Date.now()}`,
          name: `${playlistMood} Playlist`,
          tracks: newTracks,
          mood: playlistMood,
        };

        setPlaylists((prev) => [...prev, aiPlaylist]);
        setCurrentPlaylist(aiPlaylist);
        setPlaylistMood('');
      }
    } catch (error) {
      console.error('Failed to generate AI playlist:', error);
    } finally {
      setIsGeneratingPlaylist(false);
    }
  }, [playlistMood, currentPlaylist?.tracks, aiClient]);

  // Audio event listeners
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleDurationChange = () => setDuration(audio.duration);
    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('durationchange', handleDurationChange);
    audio.addEventListener('ended', handleNext);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('durationchange', handleDurationChange);
      audio.removeEventListener('ended', handleNext);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
    };
  }, [handleNext]);

  // Update audio source when track changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentPlaylist?.tracks[currentTrackIndex]) return;

    const track = currentPlaylist.tracks[currentTrackIndex];
    if (track.url) {
      audio.src = track.url;
      if (isPlaying) {
        audio.play().catch((error) => {
          console.error('Playback failed:', error);
          setIsPlaying(false);
        });
      }
    }
  }, [currentTrackIndex, currentPlaylist, isPlaying]);

  // Update volume
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const handleSeek = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const newTime = parseFloat(event.target.value);
    audio.currentTime = newTime;
    setCurrentTime(newTime);
  }, []);

  const handleVolumeChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(event.target.value);
    setVolume(newVolume);
    if (newVolume > 0) setIsMuted(false);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted(!isMuted);
  }, [isMuted]);

  const toggleRepeat = useCallback(() => {
    setRepeatMode((prev) => {
      if (prev === 'off') return 'all';
      if (prev === 'all') return 'one';
      return 'off';
    });
  }, []);

  const toggleShuffle = useCallback(() => {
    setShuffleMode(!shuffleMode);
  }, [shuffleMode]);

  const selectTrack = useCallback((index: number) => {
    setCurrentTrackIndex(index);
    setIsPlaying(true);
  }, []);

  const addTrack = useCallback(() => {
    if (!currentPlaylist || !newTrackUrl.trim()) return;

    const newTrack: Track = {
      id: `track-${Date.now()}`,
      title: newTrackTitle.trim() || 'Untitled',
      artist: newTrackArtist.trim() || 'Unknown Artist',
      url: newTrackUrl.trim(),
    };

    const updatedPlaylist: Playlist = {
      ...currentPlaylist,
      tracks: [...currentPlaylist.tracks, newTrack],
    };

    setPlaylists((prev) =>
      prev.map((p) => (p.id === currentPlaylist.id ? updatedPlaylist : p))
    );
    setCurrentPlaylist(updatedPlaylist);

    setNewTrackUrl('');
    setNewTrackTitle('');
    setNewTrackArtist('');
    setIsAddingTrack(false);
  }, [currentPlaylist, newTrackUrl, newTrackTitle, newTrackArtist]);

  const removeTrack = useCallback((trackId: string) => {
    if (!currentPlaylist) return;

    const updatedTracks = currentPlaylist.tracks.filter((t) => t.id !== trackId);
    const updatedPlaylist: Playlist = {
      ...currentPlaylist,
      tracks: updatedTracks,
    };

    setPlaylists((prev) =>
      prev.map((p) => (p.id === currentPlaylist.id ? updatedPlaylist : p))
    );
    setCurrentPlaylist(updatedPlaylist);

    // Adjust current track index if needed
    if (currentTrackIndex >= updatedTracks.length) {
      setCurrentTrackIndex(Math.max(0, updatedTracks.length - 1));
    }
  }, [currentPlaylist, currentTrackIndex]);

  return (
    <div className="flex h-full flex-col bg-slate-950 text-slate-100">
      {/* Header */}
      <header className="flex items-center gap-3 border-b border-white/10 bg-slate-900/80 px-6 py-4">
        <Music2 className="h-5 w-5 text-purple-400" />
        <div className="flex-1">
          <h1 className="text-lg font-semibold text-white">Music Player</h1>
          <p className="text-xs text-slate-400">HTML5 audio player with playlist support</p>
        </div>
        <button
          type="button"
          onClick={() => setShowPlaylistPanel(!showPlaylistPanel)}
          className={`rounded-md border px-3 py-1.5 text-xs transition ${
            showPlaylistPanel
              ? 'border-purple-400/50 bg-purple-500/20 text-purple-200'
              : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/20'
          }`}
        >
          <List className="inline h-3.5 w-3.5" />
        </button>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Main Player Area */}
        <div className="flex flex-1 flex-col">
          {/* Now Playing Display */}
          <div className="flex flex-1 flex-col items-center justify-center gap-6 px-8 py-8">
            {/* Album Art */}
            <div className="flex h-64 w-64 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-purple-900/30 to-slate-900/50 shadow-2xl">
              {currentTrack?.albumArt ? (
                <Image
                  src={currentTrack.albumArt}
                  alt="Album art"
                  width={256}
                  height={256}
                  className="h-full w-full rounded-2xl object-cover"
                  unoptimized
                />
              ) : (
                <Music2 className="h-24 w-24 text-purple-300/30" />
              )}
            </div>

            {/* Track Info */}
            <div className="text-center">
              <h2 className="text-2xl font-semibold text-white">
                {currentTrack?.title || 'No Track Selected'}
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                {currentTrack?.artist || 'Unknown Artist'}
              </p>
            </div>

            {/* Progress Bar */}
            <div className="w-full max-w-lg">
              <input
                type="range"
                min="0"
                max={duration || 0}
                value={currentTime}
                onChange={handleSeek}
                disabled={!currentTrack?.url}
                className="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/10 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-purple-400"
              />
              <div className="mt-2 flex justify-between text-xs text-slate-400">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={toggleShuffle}
                className={`rounded-lg p-2 transition ${
                  shuffleMode
                    ? 'bg-purple-500/20 text-purple-300'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                }`}
              >
                <Shuffle className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={handlePrevious}
                disabled={!currentTrack?.url}
                className="rounded-lg p-2 text-slate-200 transition hover:bg-white/5 disabled:opacity-30"
              >
                <SkipBack className="h-6 w-6" />
              </button>

              <button
                type="button"
                onClick={handlePlayPause}
                disabled={!currentTrack?.url}
                className="rounded-full border-2 border-purple-400 bg-purple-500/20 p-4 text-purple-200 transition hover:bg-purple-500/30 disabled:opacity-30"
              >
                {isPlaying ? (
                  <Pause className="h-8 w-8" />
                ) : (
                  <Play className="h-8 w-8" />
                )}
              </button>

              <button
                type="button"
                onClick={handleNext}
                disabled={!currentTrack?.url}
                className="rounded-lg p-2 text-slate-200 transition hover:bg-white/5 disabled:opacity-30"
              >
                <SkipForward className="h-6 w-6" />
              </button>

              <button
                type="button"
                onClick={toggleRepeat}
                className={`rounded-lg p-2 transition ${
                  repeatMode !== 'off'
                    ? 'bg-purple-500/20 text-purple-300'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                }`}
              >
                <Repeat className="h-5 w-5" />
                {repeatMode === 'one' && (
                  <span className="absolute ml-3 mt-1 text-[10px] font-bold">1</span>
                )}
              </button>
            </div>

            {/* Volume Control */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={toggleMute}
                className="text-slate-400 transition hover:text-slate-200"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-5 w-5" />
                ) : (
                  <Volume2 className="h-5 w-5" />
                )}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="h-2 w-32 cursor-pointer appearance-none rounded-full bg-white/10 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-purple-400"
              />
            </div>
          </div>
        </div>

        {/* Playlist Panel */}
        {showPlaylistPanel && (
          <aside className="flex w-80 flex-col border-l border-white/10 bg-slate-900/60">
            <div className="flex items-center justify-between border-b border-white/5 px-4 py-3">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                Playlist
              </h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddingTrack(!isAddingTrack)}
                  className="rounded-md border border-purple-400/40 bg-purple-500/10 p-1.5 text-purple-200 transition hover:bg-purple-500/20"
                  title="Add track manually"
                >
                  {isAddingTrack ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* AI Playlist Generator */}
            <div className="border-b border-white/10 bg-gradient-to-r from-purple-950/30 to-slate-950/50 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-4 w-4 text-purple-400" />
                <h4 className="text-xs font-semibold uppercase tracking-wide text-purple-300">
                  AI Playlist Generator
                </h4>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={playlistMood}
                  onChange={(e) => setPlaylistMood(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && generateAIPlaylist()}
                  placeholder="Enter mood (e.g., &quot;energetic&quot;, &quot;chill&quot;)"
                  disabled={isGeneratingPlaylist}
                  className="flex-1 rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-purple-400/50 focus:outline-none disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={generateAIPlaylist}
                  disabled={!playlistMood.trim() || isGeneratingPlaylist}
                  className="rounded-md border border-purple-400/40 bg-purple-500/20 px-3 py-2 text-sm text-purple-200 transition hover:bg-purple-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Generate AI playlist"
                >
                  {isGeneratingPlaylist ? (
                    <span className="flex items-center gap-1">
                      <Sparkles className="h-4 w-4 animate-pulse" />
                    </span>
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                </button>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                AI will suggest songs matching your mood
              </p>
            </div>

            {/* Add Track Form */}
            {isAddingTrack && (
              <div className="border-b border-white/10 bg-slate-950/50 p-4">
                <input
                  type="text"
                  value={newTrackTitle}
                  onChange={(e) => setNewTrackTitle(e.target.value)}
                  placeholder="Track title"
                  className="mb-2 w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-purple-400/50 focus:outline-none"
                />
                <input
                  type="text"
                  value={newTrackArtist}
                  onChange={(e) => setNewTrackArtist(e.target.value)}
                  placeholder="Artist name"
                  className="mb-2 w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-purple-400/50 focus:outline-none"
                />
                <input
                  type="text"
                  value={newTrackUrl}
                  onChange={(e) => setNewTrackUrl(e.target.value)}
                  placeholder="Audio file URL (MP3, WAV, OGG)"
                  className="mb-3 w-full rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-purple-400/50 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addTrack}
                  disabled={!newTrackUrl.trim()}
                  className="w-full rounded-md border border-purple-400/40 bg-purple-500/20 px-3 py-2 text-sm text-purple-200 transition hover:bg-purple-500/30 disabled:opacity-50"
                >
                  Add Track
                </button>
              </div>
            )}

            {/* Track List */}
            <div className="flex-1 overflow-y-auto">
              {currentPlaylist && currentPlaylist.tracks.length > 0 ? (
                <div className="divide-y divide-white/5">
                  {currentPlaylist.tracks.map((track, index) => (
                    <div
                      key={track.id}
                      className={`group flex items-center gap-3 px-4 py-3 transition ${
                        index === currentTrackIndex
                          ? 'bg-purple-500/10 text-purple-200'
                          : 'text-slate-300 hover:bg-white/5'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => selectTrack(index)}
                        className="flex flex-1 items-start gap-3 text-left"
                      >
                        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-md bg-white/5">
                          {index === currentTrackIndex && isPlaying ? (
                            <Pause className="h-4 w-4" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                        </div>
                        <div className="flex-1 overflow-hidden">
                          <div className="truncate text-sm font-medium">
                            {track.title}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-400">
                            <span className="truncate">{track.artist}</span>
                            {track.bpm && (
                              <span className="flex-shrink-0 rounded bg-purple-500/10 px-1.5 py-0.5 text-[10px] text-purple-300">
                                {track.bpm} BPM
                              </span>
                            )}
                            {track.mood && (
                              <span className="flex-shrink-0 rounded bg-blue-500/10 px-1.5 py-0.5 text-[10px] text-blue-300">
                                {track.mood}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTrack(track.id)}
                        className="opacity-0 transition group-hover:opacity-100"
                      >
                        <Trash2 className="h-4 w-4 text-rose-400 hover:text-rose-300" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center p-8 text-center">
                  <Music2 className="mb-3 h-12 w-12 text-slate-600" />
                  <p className="text-sm text-slate-400">No tracks in playlist</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Click the + button to add tracks
                  </p>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Hidden Audio Element */}
      <audio ref={audioRef} />
    </div>
  );
}