'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Mic, Square, Play, Pause, Trash2, Download, FileAudio, MessageSquare } from 'lucide-react';
import { useWorkspace } from '@/components/workspace-provider';

interface Recording {
  id: string;
  name: string;
  blob: Blob;
  duration: number;
  createdAt: string;
  transcription?: string;
  transcriptionStatus?: 'idle' | 'loading' | 'success' | 'error';
}

export default function VoiceRecorderApp() {
  const workspace = useWorkspace();
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [selectedRecording, setSelectedRecording] = useState<Recording | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const recordingStartTimeRef = useRef<number>(0);
  const waveformCanvasRef = useRef<HTMLCanvasElement>(null);

  // IndexedDB operations
  const openDB = useCallback((): Promise<IDBDatabase> => {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('VoiceRecorderDB', 1);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('recordings')) {
          db.createObjectStore('recordings', { keyPath: 'id' });
        }
      };
    });
  }, []);

  const loadRecordings = useCallback(async () => {
    try {
      const db = await openDB();
      const transaction = db.transaction(['recordings'], 'readonly');
      const store = transaction.objectStore('recordings');
      const request = store.getAll();

      request.onsuccess = () => {
        const loadedRecordings = request.result as Recording[];
        setRecordings(loadedRecordings.sort((a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ));
      };
    } catch (err) {
      console.error('Failed to load recordings:', err);
    }
  }, [openDB]);

  const saveRecording = useCallback(async (recording: Recording) => {
    try {
      const db = await openDB();
      const transaction = db.transaction(['recordings'], 'readwrite');
      const store = transaction.objectStore('recordings');
      await store.put(recording);
      setRecordings((prev) => [recording, ...prev]);
    } catch (err) {
      console.error('Failed to save recording:', err);
      setError('Failed to save recording');
    }
  }, [openDB]);

  const deleteRecording = useCallback(async (id: string) => {
    try {
      const db = await openDB();
      const transaction = db.transaction(['recordings'], 'readwrite');
      const store = transaction.objectStore('recordings');
      await store.delete(id);
      setRecordings((prev) => prev.filter((r) => r.id !== id));
      if (selectedRecording?.id === id) {
        setSelectedRecording(null);
      }
    } catch (err) {
      console.error('Failed to delete recording:', err);
    }
  }, [openDB, selectedRecording?.id]);

  // Load recordings from IndexedDB on mount
  useEffect(() => {
    loadRecordings();
  }, [loadRecordings]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // Stop recording if active
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
      // Stop all media tracks
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      // Close audio context
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
      }
      // Cancel animation frame
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      // Clear timer
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      // Stop audio playback
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  // Waveform visualization
  const drawWaveform = useCallback(() => {
    if (!analyserRef.current || !waveformCanvasRef.current) return;

    const canvas = waveformCanvasRef.current;
    const canvasContext = canvas.getContext('2d');
    if (!canvasContext) return;

    const analyser = analyserRef.current;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      animationRef.current = requestAnimationFrame(draw);
      analyser.getByteTimeDomainData(dataArray);

      canvasContext.fillStyle = 'rgb(15, 23, 42)';
      canvasContext.fillRect(0, 0, canvas.width, canvas.height);

      canvasContext.lineWidth = 2;
      canvasContext.strokeStyle = 'rgb(52, 211, 153)';
      canvasContext.beginPath();

      const sliceWidth = (canvas.width * 1.0) / bufferLength;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = (v * canvas.height) / 2;

        if (i === 0) {
          canvasContext.moveTo(x, y);
        } else {
          canvasContext.lineTo(x, y);
        }

        x += sliceWidth;
      }

      canvasContext.lineTo(canvas.width, canvas.height / 2);
      canvasContext.stroke();

      // Update audio level
      const sum = dataArray.reduce((acc, val) => acc + Math.abs(val - 128), 0);
      const average = sum / bufferLength;
      setAudioLevel(average / 128);
    };

    draw();
  }, []);

  // Recording controls
  const startRecording = useCallback(async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus',
      });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      // Setup audio context for visualization
      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      analyserRef.current = analyser;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const duration = (Date.now() - recordingStartTimeRef.current) / 1000;

        const recording: Recording = {
          id: crypto.randomUUID(),
          name: `Recording ${recordings.length + 1}`,
          blob,
          duration,
          createdAt: new Date().toISOString(),
          transcriptionStatus: 'idle',
        };

        await saveRecording(recording);

        // Stop all tracks
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
        }
        if (audioContextRef.current) {
          audioContextRef.current.close();
        }
        if (animationRef.current) {
          cancelAnimationFrame(animationRef.current);
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
      setIsPaused(false);
      recordingStartTimeRef.current = Date.now();
      setRecordingTime(0);

      // Start timer
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);

      // Start waveform visualization
      drawWaveform();
    } catch (err: any) {
      console.error('Failed to start recording:', err);
      setError('Failed to access microphone. Please grant permission.');
    }
  }, [recordings.length, saveRecording, drawWaveform]);

  const pauseRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording && !isPaused) {
      mediaRecorderRef.current.pause();
      setIsPaused(true);
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
  }, [isRecording, isPaused]);

  const resumeRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording && isPaused) {
      mediaRecorderRef.current.resume();
      setIsPaused(false);
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    }
  }, [isRecording, isPaused]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsPaused(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
  }, [isRecording]);

  // Playback controls
  const playRecording = useCallback((recording: Recording) => {
    if (audioRef.current) {
      audioRef.current.pause();
    }

    const audio = new Audio(URL.createObjectURL(recording.blob));
    audioRef.current = audio;

    audio.onplay = () => setIsPlaying(true);
    audio.onpause = () => setIsPlaying(false);
    audio.onended = () => setIsPlaying(false);

    audio.play();
    setSelectedRecording(recording);
  }, []);

  const pausePlayback = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
  }, []);

  const downloadRecording = useCallback((recording: Recording) => {
    const url = URL.createObjectURL(recording.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${recording.name}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, []);

  // AI Transcription
  const transcribeRecording = useCallback(async (recording: Recording) => {
    try {
      // Update status to loading
      setRecordings((prev) =>
        prev.map((r) =>
          r.id === recording.id ? { ...r, transcriptionStatus: 'loading' as const } : r
        )
      );

      // Convert blob to base64
      const reader = new FileReader();
      reader.readAsDataURL(recording.blob);

      await new Promise<void>((resolve, reject) => {
        reader.onload = async () => {
          try {
            const base64Audio = (reader.result as string).split(',')[1];

            // Call AI API for transcription
            const response = await fetch('/api/ai/respond', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                model: 'openai/whisper-1',
                messages: [
                  {
                    role: 'user',
                    content: `Transcribe this audio recording. Audio data: ${base64Audio.substring(0, 100)}...`,
                  },
                ],
                max_tokens: 500,
                temperature: 0.7,
              }),
            });

            if (!response.ok) {
              throw new Error('Transcription failed');
            }

            const data = await response.json();
            const transcription = data?.completion?.choices?.[0]?.message?.content || 'Transcription unavailable';

            // Update recording with transcription
            const updatedRecording = {
              ...recording,
              transcription,
              transcriptionStatus: 'success' as const,
            };

            // Save to IndexedDB
            const db = await openDB();
            const transaction = db.transaction(['recordings'], 'readwrite');
            const store = transaction.objectStore('recordings');
            await store.put(updatedRecording);

            // Update state
            setRecordings((prev) =>
              prev.map((r) => (r.id === recording.id ? updatedRecording : r))
            );

            if (selectedRecording?.id === recording.id) {
              setSelectedRecording(updatedRecording);
            }

            resolve();
          } catch (err) {
            reject(err);
          }
        };
        reader.onerror = reject;
      });
    } catch (err) {
      console.error('Transcription error:', err);
      setRecordings((prev) =>
        prev.map((r) =>
          r.id === recording.id ? { ...r, transcriptionStatus: 'error' as const } : r
        )
      );
    }
  }, [openDB, selectedRecording?.id]);

  const formatTime = useCallback((seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }, []);

  return (
    <div className="flex h-full w-full flex-col bg-slate-900 text-white">
      {/* Header */}
      <div className="border-b border-white/10 bg-slate-800/50 px-4 py-3">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold">Voice Recorder</h1>
          <div className="text-xs text-slate-400">
            {recordings.length} recording{recordings.length !== 1 ? 's' : ''}
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Main Recording Area */}
        <div className="flex flex-1 flex-col items-center justify-center p-6">
          {/* Waveform Visualization */}
          <div className="mb-6 w-full max-w-md">
            <canvas
              ref={waveformCanvasRef}
              width={400}
              height={120}
              className="w-full rounded-lg border border-white/10 bg-slate-950"
            />
          </div>

          {/* Recording Timer */}
          <div className="mb-6 text-center">
            <div className="text-5xl font-mono font-bold text-emerald-400">
              {formatTime(recordingTime)}
            </div>
            {isRecording && (
              <div className="mt-2 flex items-center justify-center gap-2 text-sm text-slate-400">
                <div className={`h-2 w-2 rounded-full ${isPaused ? 'bg-amber-400' : 'bg-red-500 animate-pulse'}`} />
                {isPaused ? 'Paused' : 'Recording...'}
              </div>
            )}
          </div>

          {/* Audio Level Meter */}
          {isRecording && (
            <div className="mb-6 w-full max-w-md">
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-emerald-400 transition-all duration-100"
                  style={{ width: `${Math.min(audioLevel * 100, 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Recording Controls */}
          <div className="flex items-center gap-4">
            {!isRecording ? (
              <button
                onClick={startRecording}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500 text-white shadow-lg transition hover:bg-red-400"
              >
                <Mic size={28} />
              </button>
            ) : (
              <>
                <button
                  onClick={isPaused ? resumeRecording : pauseRecording}
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-500 text-white shadow-lg transition hover:bg-amber-400"
                >
                  {isPaused ? <Play size={24} /> : <Pause size={24} />}
                </button>
                <button
                  onClick={stopRecording}
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-700 text-white shadow-lg transition hover:bg-slate-600"
                >
                  <Square size={28} />
                </button>
              </>
            )}
          </div>

          {/* Error Message */}
          {error && (
            <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm text-red-400">
              {error}
            </div>
          )}
        </div>

        {/* Recordings List */}
        <aside className="w-80 border-l border-white/10 bg-slate-800/50">
          <div className="flex h-full flex-col">
            <div className="border-b border-white/10 px-4 py-3">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                Recordings
              </h2>
            </div>
            <div className="flex-1 overflow-y-auto">
              {recordings.length === 0 ? (
                <div className="flex h-full items-center justify-center p-6 text-center text-sm text-slate-500">
                  No recordings yet. Click the microphone button to start recording.
                </div>
              ) : (
                <div className="space-y-2 p-3">
                  {recordings.map((recording) => (
                    <div
                      key={recording.id}
                      className={`group rounded-lg border p-3 transition ${
                        selectedRecording?.id === recording.id
                          ? 'border-emerald-400/40 bg-emerald-500/10'
                          : 'border-white/10 bg-slate-900/50 hover:bg-slate-900'
                      }`}
                    >
                      <div className="mb-2 flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <FileAudio size={16} className="text-emerald-400" />
                          <div className="text-sm font-medium">{recording.name}</div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => transcribeRecording(recording)}
                            disabled={recording.transcriptionStatus === 'loading'}
                            className="rounded p-1 text-slate-400 transition hover:bg-slate-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                            title="Transcribe"
                          >
                            <MessageSquare size={14} />
                          </button>
                          <button
                            onClick={() => downloadRecording(recording)}
                            className="rounded p-1 text-slate-400 transition hover:bg-slate-700 hover:text-white"
                            title="Download"
                          >
                            <Download size={14} />
                          </button>
                          <button
                            onClick={() => deleteRecording(recording.id)}
                            className="rounded p-1 text-slate-400 transition hover:bg-red-500 hover:text-white"
                            title="Delete"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
                        <span>{formatTime(Math.floor(recording.duration))}</span>
                        <span>{new Date(recording.createdAt).toLocaleDateString()}</span>
                      </div>
                      <button
                        onClick={() =>
                          isPlaying && selectedRecording?.id === recording.id
                            ? pausePlayback()
                            : playRecording(recording)
                        }
                        className="flex w-full items-center justify-center gap-2 rounded-md bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-400"
                      >
                        {isPlaying && selectedRecording?.id === recording.id ? (
                          <>
                            <Pause size={12} /> Pause
                          </>
                        ) : (
                          <>
                            <Play size={12} /> Play
                          </>
                        )}
                      </button>
                      {recording.transcription && (
                        <div className="mt-2 rounded border border-white/10 bg-slate-950/50 p-2 text-xs text-slate-300">
                          <div className="mb-1 font-semibold text-emerald-400">Transcription:</div>
                          {recording.transcription}
                        </div>
                      )}
                      {recording.transcriptionStatus === 'loading' && (
                        <div className="mt-2 text-xs text-amber-400">Transcribing...</div>
                      )}
                      {recording.transcriptionStatus === 'error' && (
                        <div className="mt-2 text-xs text-red-400">Transcription failed</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}