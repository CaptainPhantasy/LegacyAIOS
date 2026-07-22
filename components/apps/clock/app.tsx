'use client';

import { useCallback, useEffect, useState, useRef } from 'react';
import { Clock, Timer, Timer as StopwatchIcon, Bell, Play, Pause, RotateCcw, Plus, Trash2, Check, Wand2, Globe, X } from 'lucide-react';
import { aiClient } from '@/lib/ai/client';
import { appEvents } from '@/lib/events/app-event-bus';

type Tab = 'clock' | 'timer' | 'stopwatch' | 'alarm';

interface WorldClock {
  id: string;
  timezone: string;
  label: string;
}

interface Alarm {
  id: string;
  time: string;
  label: string;
  enabled: boolean;
  days: number[];
}

interface LapTime {
  id: string;
  time: number;
  lapDuration: number;
}

const TIMER_PRESETS = [
  { label: '5 min', seconds: 300 },
  { label: '10 min', seconds: 600 },
  { label: '25 min (Pomodoro)', seconds: 1500 },
  { label: '30 min', seconds: 1800 },
  { label: '45 min', seconds: 2700 },
  { label: '60 min', seconds: 3600 },
];

const COMMON_TIMEZONES = [
  { value: 'America/New_York', label: 'New York (EST)' },
  { value: 'America/Chicago', label: 'Chicago (CST)' },
  { value: 'America/Denver', label: 'Denver (MST)' },
  { value: 'America/Los_Angeles', label: 'Los Angeles (PST)' },
  { value: 'Europe/London', label: 'London (GMT)' },
  { value: 'Europe/Paris', label: 'Paris (CET)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { value: 'Asia/Shanghai', label: 'Shanghai (CST)' },
  { value: 'Asia/Dubai', label: 'Dubai (GST)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEDT)' },
];

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatTime(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hrs > 0) {
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function formatStopwatchTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const milliseconds = Math.floor((ms % 1000) / 10);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const hours = Math.floor(totalSeconds / 3600);

  if (hours > 0) {
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${milliseconds.toString().padStart(2, '0')}`;
  }
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${milliseconds.toString().padStart(2, '0')}`;
}

export default function ClockApp() {
  const [activeTab, setActiveTab] = useState<Tab>('clock');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [worldClocks, setWorldClocks] = useState<WorldClock[]>([
    { id: '1', timezone: 'America/New_York', label: 'New York' },
    { id: '2', timezone: 'Europe/London', label: 'London' },
  ]);

  // Timer state
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerInitialSeconds, setTimerInitialSeconds] = useState(0);
  const [timerInput, setTimerInput] = useState('');

  // Stopwatch state
  const [stopwatchMs, setStopwatchMs] = useState(0);
  const [stopwatchRunning, setStopwatchRunning] = useState(false);
  const [lapTimes, setLapTimes] = useState<LapTime[]>([]);

  // Alarm state
  const [alarms, setAlarms] = useState<Alarm[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('clock-alarms');
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });
  const [newAlarmTime, setNewAlarmTime] = useState('12:00');
  const [newAlarmLabel, setNewAlarmLabel] = useState('');

  // Clock update
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Persist alarms to localStorage
  useEffect(() => {
    localStorage.setItem('clock-alarms', JSON.stringify(alarms));
  }, [alarms]);

  // Timer complete handler
  const handleTimerComplete = useCallback(() => {
    appEvents.emit('calendar.event.starting', {
      id: 'timer-' + Date.now(),
      title: 'Timer Complete',
      startTime: new Date().toISOString(),
      minutesUntilStart: 0,
    });

    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Timer Complete', {
        body: 'Your timer has finished!',
        icon: '/favicon.ico',
      });
    }
    playSound();
  }, []);

  // Timer countdown
  useEffect(() => {
    if (timerRunning && timerSeconds > 0) {
      const interval = setInterval(() => {
        setTimerSeconds((prev) => {
          if (prev <= 1) {
            setTimerRunning(false);
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [timerRunning, timerSeconds, handleTimerComplete]);

  // Stopwatch
  useEffect(() => {
    if (stopwatchRunning) {
      const interval = setInterval(() => {
        setStopwatchMs((prev) => prev + 10);
      }, 10);
      return () => clearInterval(interval);
    }
  }, [stopwatchRunning]);

  // Trigger alarm handler
  const triggerAlarm = useCallback((alarm: Alarm) => {
    appEvents.emit('calendar.event.starting', {
      id: 'alarm-' + alarm.id,
      title: alarm.label || 'Alarm',
      startTime: new Date().toISOString(),
      minutesUntilStart: 0,
    });

    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(alarm.label || 'Alarm', {
        body: `Alarm set for ${alarm.time}`,
        icon: '/favicon.ico',
      });
    }
    playSound();
  }, []);

  // Alarm checking
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
      const currentDay = now.getDay();

      alarms.forEach((alarm) => {
        if (alarm.enabled && alarm.time === currentTime && (alarm.days.length === 0 || alarm.days.includes(currentDay))) {
          triggerAlarm(alarm);
        }
      });
    }, 30000); // Check every 30 seconds

    return () => clearInterval(interval);
  }, [alarms, triggerAlarm]);

  const showNotification = (title: string, body: string) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, icon: '/favicon.ico' });
    }
  };

  const playSound = () => {
    // Simple beep using Web Audio API
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = 800;
    oscillator.type = 'sine';

    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
  };

  const requestNotificationPermission = async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
  };

  useEffect(() => {
    requestNotificationPermission();
  }, []);

  // Timer functions
  const startTimer = useCallback((seconds: number) => {
    setTimerSeconds(seconds);
    setTimerInitialSeconds(seconds);
    setTimerRunning(true);
  }, []);

  const toggleTimer = useCallback(() => {
    setTimerRunning((prev) => !prev);
  }, []);

  const resetTimer = useCallback(() => {
    setTimerRunning(false);
    setTimerSeconds(timerInitialSeconds);
  }, [timerInitialSeconds]);

  const clearTimer = useCallback(() => {
    setTimerRunning(false);
    setTimerSeconds(0);
    setTimerInitialSeconds(0);
  }, []);

  // AI timer parsing
  const parseTimerInput = useCallback(async (input: string) => {
    const trimmed = input.trim().toLowerCase();

    // Try simple patterns first
    const minutesMatch = trimmed.match(/^(\d+)\s*(?:min|minutes?)$/);
    if (minutesMatch) {
      return parseInt(minutesMatch[1], 10) * 60;
    }

    const secondsMatch = trimmed.match(/^(\d+)\s*(?:sec|seconds?)$/);
    if (secondsMatch) {
      return parseInt(secondsMatch[1], 10);
    }

    const hoursMatch = trimmed.match(/^(\d+)\s*(?:hr|hours?)$/);
    if (hoursMatch) {
      return parseInt(hoursMatch[1], 10) * 3600;
    }

    // Use AI for complex parsing
    try {
      const response = await aiClient.complete(
        `Convert this time description to total seconds. Return ONLY a number, nothing else: "${input}"`,
        { model: 'openai/gpt-4o-mini', maxTokens: 50 }
      );
      const parsed = parseInt(response.content.trim(), 10);
      if (!isNaN(parsed) && parsed > 0) {
        return parsed;
      }
    } catch (error) {
      console.error('AI timer parsing failed:', error);
    }

    return null;
  }, []);

  const handleAITimerSet = useCallback(async () => {
    if (!timerInput.trim()) return;

    const seconds = await parseTimerInput(timerInput);
    if (seconds) {
      startTimer(seconds);
      setTimerInput('');
    } else {
      alert('Could not parse timer input. Try "5 minutes" or "30 sec"');
    }
  }, [timerInput, parseTimerInput, startTimer]);

  // Stopwatch functions
  const toggleStopwatch = useCallback(() => {
    setStopwatchRunning((prev) => !prev);
  }, []);

  const resetStopwatch = useCallback(() => {
    setStopwatchRunning(false);
    setStopwatchMs(0);
    setLapTimes([]);
  }, []);

  const recordLap = useCallback(() => {
    setLapTimes((prev) => {
      const lapId = Date.now().toString();
      const prevLapTime = prev.length > 0 ? prev[0].time : 0;
      const lapDuration = stopwatchMs - prevLapTime;

      return [
        { id: lapId, time: stopwatchMs, lapDuration },
        ...prev,
      ];
    });
  }, [stopwatchMs]);

  // World clock functions
  const addWorldClock = useCallback((timezone: string, label: string) => {
    const id = Date.now().toString();
    setWorldClocks((prev) => [...prev, { id, timezone, label }]);
  }, []);

  const removeWorldClock = useCallback((id: string) => {
    setWorldClocks((prev) => prev.filter((clock) => clock.id !== id));
  }, []);

  // Alarm functions
  const addAlarm = useCallback(() => {
    if (!newAlarmTime) return;

    const id = Date.now().toString();
    setAlarms((prev) => [
      ...prev,
      {
        id,
        time: newAlarmTime,
        label: newAlarmLabel || 'Alarm',
        enabled: true,
        days: [0, 1, 2, 3, 4, 5, 6], // All days by default
      },
    ]);
    setNewAlarmTime('12:00');
    setNewAlarmLabel('');
  }, [newAlarmTime, newAlarmLabel]);

  const toggleAlarm = useCallback((id: string) => {
    setAlarms((prev) => prev.map((alarm) =>
      alarm.id === id ? { ...alarm, enabled: !alarm.enabled } : alarm
    ));
  }, []);

  const deleteAlarm = useCallback((id: string) => {
    setAlarms((prev) => prev.filter((alarm) => alarm.id !== id));
  }, []);

  const toggleAlarmDay = useCallback((alarmId: string, day: number) => {
    setAlarms((prev) => prev.map((alarm) => {
      if (alarm.id !== alarmId) return alarm;

      const days = alarm.days.includes(day)
        ? alarm.days.filter((d) => d !== day)
        : [...alarm.days, day].sort();

      return { ...alarm, days };
    }));
  }, []);

  const getTimeInTimezone = (timezone: string): string => {
    try {
      return new Date().toLocaleTimeString('en-US', {
        timeZone: timezone,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
    } catch {
      return 'Invalid timezone';
    }
  };

  const getDateInTimezone = (timezone: string): string => {
    try {
      return new Date().toLocaleDateString('en-US', {
        timeZone: timezone,
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return '';
    }
  };

  const tabs = [
    { id: 'clock' as Tab, icon: Clock, label: 'Clock' },
    { id: 'timer' as Tab, icon: Timer, label: 'Timer' },
    { id: 'stopwatch' as Tab, icon: StopwatchIcon, label: 'Stopwatch' },
    { id: 'alarm' as Tab, icon: Bell, label: 'Alarm' },
  ];

  const timerProgress = timerInitialSeconds > 0 ? ((timerInitialSeconds - timerSeconds) / timerInitialSeconds) * 100 : 0;

  return (
    <div className="flex h-full flex-col bg-slate-950 text-slate-100">
      <header className="flex items-center gap-3 border-b border-white/10 bg-slate-900/80 px-6 py-4">
        <Clock className="h-5 w-5 text-blue-300" />
        <div>
          <h1 className="text-lg font-semibold text-white">Clock</h1>
          <p className="text-xs text-slate-400">Time utilities for productivity and time tracking.</p>
        </div>
      </header>

      <div className="flex border-b border-white/10 bg-slate-900/60">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-6 py-3 text-sm font-medium transition ${
                activeTab === tab.id
                  ? 'border-b-2 border-blue-400 text-blue-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-auto">
        {activeTab === 'clock' && (
          <div className="space-y-6 p-6">
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-8 text-center">
              <div className="text-6xl font-light text-white">
                {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}
              </div>
              <div className="mt-3 text-xl text-slate-400">
                {currentTime.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </div>
            </div>

            <div>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">World Clocks</h2>
                <select
                  onChange={(e) => {
                    if (e.target.value) {
                      const tz = COMMON_TIMEZONES.find((t) => t.value === e.target.value);
                      if (tz) addWorldClock(tz.value, tz.label);
                      e.target.value = '';
                    }
                  }}
                  className="rounded-md border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-200"
                >
                  <option value="">Add timezone...</option>
                  {COMMON_TIMEZONES.map((tz) => (
                    <option key={tz.value} value={tz.value}>{tz.label}</option>
                  ))}
                </select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {worldClocks.map((clock) => (
                  <div key={clock.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-xs text-slate-400">{clock.label}</div>
                        <div className="mt-1 text-3xl font-light text-white">{getTimeInTimezone(clock.timezone)}</div>
                        <div className="mt-1 text-xs text-slate-500">{getDateInTimezone(clock.timezone)}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeWorldClock(clock.id)}
                        className="text-slate-400 hover:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'timer' && (
          <div className="space-y-6 p-6">
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-8">
              <div className="text-center">
                <div className="text-7xl font-light text-white">{formatTime(timerSeconds)}</div>
                {timerInitialSeconds > 0 && (
                  <div className="mx-auto mt-6 h-2 w-full max-w-md overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-300"
                      style={{ width: `${timerProgress}%` }}
                    />
                  </div>
                )}
              </div>

              <div className="mt-8 flex justify-center gap-3">
                {timerSeconds > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={toggleTimer}
                      className="inline-flex items-center gap-2 rounded-xl border border-blue-400/40 bg-blue-500/20 px-6 py-3 text-blue-200 hover:bg-blue-500/30"
                    >
                      {timerRunning ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                      {timerRunning ? 'Pause' : 'Resume'}
                    </button>
                    <button
                      type="button"
                      onClick={resetTimer}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-6 py-3 text-slate-200 hover:bg-white/10"
                    >
                      <RotateCcw className="h-5 w-5" />
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={clearTimer}
                      className="inline-flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/20 px-6 py-3 text-rose-200 hover:bg-rose-500/30"
                    >
                      <Trash2 className="h-5 w-5" />
                      Clear
                    </button>
                  </>
                )}
              </div>
            </div>

            <div>
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">Quick Presets</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {TIMER_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => startTimer(preset.seconds)}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-center text-sm font-medium text-slate-200 transition hover:border-blue-400/40 hover:bg-blue-500/10 hover:text-blue-200"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">Custom Timer</h2>
              <div className="flex gap-3">
                <input
                  type="number"
                  min="1"
                  placeholder="Minutes"
                  className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-slate-200 placeholder:text-slate-500 focus:border-blue-400/40 focus:outline-none"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const minutes = parseInt(e.currentTarget.value);
                      if (minutes > 0) {
                        startTimer(minutes * 60);
                        e.currentTarget.value = '';
                      }
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={(e) => {
                    const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                    const minutes = parseInt(input.value);
                    if (minutes > 0) {
                      startTimer(minutes * 60);
                      input.value = '';
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-blue-400/40 bg-blue-500/20 px-6 py-3 text-blue-200 hover:bg-blue-500/30"
                >
                  <Play className="h-5 w-5" />
                  Start
                </button>
              </div>
            </div>

            <div>
              <div className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
                <Wand2 className="h-4 w-4 text-purple-300" />
                AI Timer
              </div>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={timerInput}
                  onChange={(e) => setTimerInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleAITimerSet();
                    }
                  }}
                  placeholder="e.g., &quot;5 minutes&quot; or &quot;30 seconds&quot;"
                  className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-slate-200 placeholder:text-slate-500 focus:border-purple-400/40 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAITimerSet}
                  className="inline-flex items-center gap-2 rounded-xl border border-purple-400/40 bg-purple-500/20 px-6 py-3 text-purple-200 hover:bg-purple-500/30"
                >
                  <Wand2 className="h-5 w-5" />
                  Set
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'stopwatch' && (
          <div className="space-y-6 p-6">
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-8 text-center">
              <div className="text-7xl font-light text-white">{formatStopwatchTime(stopwatchMs)}</div>

              <div className="mt-8 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={toggleStopwatch}
                  className={`inline-flex items-center gap-2 rounded-xl border px-8 py-4 text-lg font-medium transition ${
                    stopwatchRunning
                      ? 'border-rose-400/40 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
                      : 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                  }`}
                >
                  {stopwatchRunning ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6" />}
                  {stopwatchRunning ? 'Stop' : 'Start'}
                </button>

                {stopwatchRunning && (
                  <button
                    type="button"
                    onClick={recordLap}
                    className="inline-flex items-center gap-2 rounded-xl border border-blue-400/40 bg-blue-500/20 px-8 py-4 text-lg font-medium text-blue-200 hover:bg-blue-500/30"
                  >
                    <Plus className="h-6 w-6" />
                    Lap
                  </button>
                )}

                {!stopwatchRunning && stopwatchMs > 0 && (
                  <button
                    type="button"
                    onClick={resetStopwatch}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-8 py-4 text-lg font-medium text-slate-200 hover:bg-white/10"
                  >
                    <RotateCcw className="h-6 w-6" />
                    Reset
                  </button>
                )}
              </div>
            </div>

            {lapTimes.length > 0 && (
              <div>
                <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">Lap Times</h2>
                <div className="space-y-2">
                  {lapTimes.map((lap, index) => (
                    <div key={lap.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                      <span className="text-sm text-slate-400">Lap {lapTimes.length - index}</span>
                      <div className="flex gap-6">
                        <span className="text-sm text-slate-300">{formatStopwatchTime(lap.lapDuration)}</span>
                        <span className="font-mono text-sm text-white">{formatStopwatchTime(lap.time)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'alarm' && (
          <div className="space-y-6 p-6">
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6">
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">New Alarm</h2>
              <div className="flex flex-col gap-3">
                <input
                  type="time"
                  value={newAlarmTime}
                  onChange={(e) => setNewAlarmTime(e.target.value)}
                  className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-slate-200 focus:border-blue-400/40 focus:outline-none"
                />
                <input
                  type="text"
                  value={newAlarmLabel}
                  onChange={(e) => setNewAlarmLabel(e.target.value)}
                  placeholder="Label (optional)"
                  className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-slate-200 placeholder:text-slate-500 focus:border-blue-400/40 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addAlarm}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-400/40 bg-blue-500/20 px-6 py-3 text-blue-200 hover:bg-blue-500/30"
                >
                  <Plus className="h-5 w-5" />
                  Add Alarm
                </button>
              </div>
            </div>

            <div>
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">Alarms</h2>
              {alarms.length === 0 ? (
                <p className="text-center text-sm text-slate-500">No alarms set.</p>
              ) : (
                <div className="space-y-3">
                  {alarms.map((alarm) => (
                    <div
                      key={alarm.id}
                      className={`rounded-xl border p-4 transition ${
                        alarm.enabled
                          ? 'border-blue-400/40 bg-blue-500/10'
                          : 'border-white/10 bg-white/5'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <div className={`text-3xl font-light ${alarm.enabled ? 'text-white' : 'text-slate-500'}`}>
                              {alarm.time}
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleAlarm(alarm.id)}
                              className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                                alarm.enabled
                                  ? 'bg-emerald-500/20 text-emerald-200'
                                  : 'bg-white/10 text-slate-400'
                              }`}
                            >
                              {alarm.enabled ? 'ON' : 'OFF'}
                            </button>
                          </div>
                          <div className={`mt-2 text-sm ${alarm.enabled ? 'text-slate-300' : 'text-slate-500'}`}>
                            {alarm.label}
                          </div>
                          <div className="mt-3 flex gap-1">
                            {DAYS.map((day, index) => (
                              <button
                                key={day}
                                type="button"
                                onClick={() => toggleAlarmDay(alarm.id, index)}
                                className={`h-7 w-7 rounded-full text-xs font-medium transition ${
                                  alarm.days.includes(index)
                                    ? 'bg-blue-500/30 text-blue-200'
                                    : 'bg-white/5 text-slate-500 hover:bg-white/10'
                                }`}
                              >
                                {day[0]}
                              </button>
                            ))}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteAlarm(alarm.id)}
                          className="text-slate-400 hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {Notification.permission === 'default' && (
              <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-4 text-sm text-amber-200">
                <p>Enable notifications to receive alarm alerts.</p>
                <button
                  type="button"
                  onClick={requestNotificationPermission}
                  className="mt-2 rounded-lg border border-amber-400/40 bg-amber-500/20 px-3 py-1 text-xs hover:bg-amber-500/30"
                >
                  Enable Notifications
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}