'use client';
export const dynamic = 'force-dynamic';

import { useEffect, useState, useMemo, useCallback } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Calendar as CalendarIcon, Plus, ChevronLeft, ChevronRight, Clock, MapPin, X, Sparkles } from 'lucide-react';

const supabase = createClientComponentClient();

interface CalendarEvent {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  start_time: string;
  end_time: string;
  location: string | null;
  color: string;
  reminder_minutes: number;
  created_at: string;
  updated_at: string;
}

type ViewMode = 'month' | 'week' | 'day';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const COLORS = [
  '#3b82f6', // blue
  '#8b5cf6', // purple
  '#ec4899', // pink
  '#f59e0b', // amber
  '#10b981', // emerald
  '#ef4444', // red
  '#06b6d4', // cyan
];

export default function CalendarApp() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [showEventModal, setShowEventModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [aiInput, setAiInput] = useState('');
  const [aiProcessing, setAiProcessing] = useState(false);

  useEffect(() => {
    loadEvents();
    requestNotificationPermission();
  }, []);

  const requestNotificationPermission = async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
  };

  const loadEvents = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError('Not authenticated');
        return;
      }

      const { data, error: fetchError } = await supabase
        .from('calendar_events')
        .select('*')
        .order('start_time', { ascending: true });

      if (fetchError) throw fetchError;
      setEvents(data || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load events');
      console.error('Load events error:', err);
    } finally {
      setLoading(false);
    }
  };

  const createEvent = async (event: Partial<CalendarEvent>) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error: insertError } = await supabase
        .from('calendar_events')
        .insert([{ ...event, user_id: user.id }])
        .select()
        .single();

      if (insertError) throw insertError;
      setEvents([...events, data]);
      scheduleNotification(data);
      return data;
    } catch (err: any) {
      setError(err.message || 'Failed to create event');
      throw err;
    }
  };

  const updateEvent = async (id: string, updates: Partial<CalendarEvent>) => {
    try {
      const { data, error: updateError } = await supabase
        .from('calendar_events')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (updateError) throw updateError;
      setEvents(events.map(e => e.id === id ? data : e));
      scheduleNotification(data);
      return data;
    } catch (err: any) {
      setError(err.message || 'Failed to update event');
      throw err;
    }
  };

  const deleteEvent = async (id: string) => {
    try {
      const { error: deleteError } = await supabase
        .from('calendar_events')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;
      setEvents(events.filter(e => e.id !== id));
    } catch (err: any) {
      setError(err.message || 'Failed to delete event');
      throw err;
    }
  };

  const scheduleNotification = (event: CalendarEvent) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      const eventTime = new Date(event.start_time).getTime();
      const notifyTime = eventTime - (event.reminder_minutes * 60 * 1000);
      const now = Date.now();

      if (notifyTime > now) {
        setTimeout(() => {
          new Notification('Calendar Reminder', {
            body: `${event.title} starts in ${event.reminder_minutes} minutes`,
            icon: '/calendar-icon.png',
          });
        }, notifyTime - now);
      }
    }
  };

  const handleAIEventCreation = async () => {
    if (!aiInput.trim()) return;

    setAiProcessing(true);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const response = await fetch('/api/ai/parse-event', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ input: aiInput }),
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const parsed = await response.json();
      await createEvent(parsed);
      setAiInput('');
      setShowEventModal(false);
    } catch (err: any) {
      setError(err.message || 'Failed to parse event with AI');
    } finally {
      setAiProcessing(false);
    }
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const navigate = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    if (viewMode === 'month') {
      newDate.setMonth(newDate.getMonth() + (direction === 'next' ? 1 : -1));
    } else if (viewMode === 'week') {
      newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
    } else {
      newDate.setDate(newDate.getDate() + (direction === 'next' ? 1 : -1));
    }
    setCurrentDate(newDate);
  };

  const getMonthDays = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());

    const days: Date[] = [];
    const current = new Date(startDate);

    for (let i = 0; i < 42; i++) {
      days.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }

    return days;
  };

  const getEventsForDate = (date: Date) => {
    return events.filter(event => {
      const eventDate = new Date(event.start_time);
      return eventDate.toDateString() === date.toDateString();
    });
  };

  const formatDateHeader = () => {
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'long',
      ...(viewMode === 'day' && { day: 'numeric' })
    };
    return currentDate.toLocaleDateString('en-US', options);
  };

  return (
    <div className="flex h-full flex-col bg-black/5">
      {/* Header */}
      <div className="border-b border-black/10 bg-white/50 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <CalendarIcon className="h-5 w-5 text-emerald-600" />
            <h1 className="text-lg font-semibold text-slate-900">Calendar</h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={goToToday}
              className="rounded-md border border-black/10 bg-white/50 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-white/80"
            >
              Today
            </button>

            <div className="flex items-center gap-1 rounded-md border border-black/10 bg-white/50">
              <button
                onClick={() => navigate('prev')}
                className="p-1.5 hover:bg-black/5"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => navigate('next')}
                className="p-1.5 hover:bg-black/5"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="text-base font-semibold text-slate-900 min-w-[200px] text-center">
              {formatDateHeader()}
            </div>

            <div className="flex gap-1 rounded-md border border-black/10 bg-white/50 p-1">
              {(['month', 'week', 'day'] as ViewMode[]).map(mode => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  className={`rounded px-3 py-1 text-sm font-medium capitalize transition ${
                    viewMode === mode
                      ? 'bg-emerald-500 text-white'
                      : 'text-slate-700 hover:bg-black/5'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            <button
              onClick={() => {
                setSelectedEvent(null);
                setShowEventModal(true);
              }}
              className="flex items-center gap-2 rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600"
            >
              <Plus className="h-4 w-4" />
              New Event
            </button>
          </div>
        </div>
      </div>

      {/* AI Quick Add */}
      <div className="border-b border-black/10 bg-white/30 px-6 py-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-emerald-600" />
          <input
            type="text"
            value={aiInput}
            onChange={(e) => setAiInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAIEventCreation()}
            placeholder="Try: 'Meeting with John tomorrow at 3pm' or 'Dentist appointment next Monday at 10am'"
            className="flex-1 rounded-md border border-black/10 bg-white/50 px-3 py-1.5 text-sm placeholder:text-slate-400 focus:border-emerald-400 focus:outline-none"
            disabled={aiProcessing}
          />
          <button
            onClick={handleAIEventCreation}
            disabled={aiProcessing || !aiInput.trim()}
            className="rounded-md bg-emerald-500 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-600 disabled:opacity-50"
          >
            {aiProcessing ? 'Creating...' : 'Add'}
          </button>
        </div>
      </div>

      {error && (
        <div className="border-b border-red-200 bg-red-50 px-6 py-2 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Calendar View */}
      <div className="flex-1 overflow-auto p-6">
        {loading ? (
          <div className="flex h-full items-center justify-center text-slate-500">
            Loading calendar...
          </div>
        ) : viewMode === 'month' ? (
          <MonthView
            days={getMonthDays()}
            events={events}
            currentDate={currentDate}
            onEventClick={(event) => {
              setSelectedEvent(event);
              setShowEventModal(true);
            }}
            onDayClick={(date) => {
              setCurrentDate(date);
              setViewMode('day');
            }}
            getEventsForDate={getEventsForDate}
          />
        ) : (
          <div className="text-center text-slate-500">
            Week and Day views coming soon
          </div>
        )}
      </div>

      {/* Event Modal */}
      {showEventModal && (
        <EventModal
          event={selectedEvent}
          onClose={() => {
            setShowEventModal(false);
            setSelectedEvent(null);
          }}
          onSave={async (eventData) => {
            if (selectedEvent) {
              await updateEvent(selectedEvent.id, eventData);
            } else {
              await createEvent(eventData);
            }
            setShowEventModal(false);
            setSelectedEvent(null);
          }}
          onDelete={async () => {
            if (selectedEvent) {
              await deleteEvent(selectedEvent.id);
              setShowEventModal(false);
              setSelectedEvent(null);
            }
          }}
        />
      )}
    </div>
  );
}

interface MonthViewProps {
  days: Date[];
  events: CalendarEvent[];
  currentDate: Date;
  onEventClick: (event: CalendarEvent) => void;
  onDayClick: (date: Date) => void;
  getEventsForDate: (date: Date) => CalendarEvent[];
}

function MonthView({ days, events, currentDate, onEventClick, onDayClick, getEventsForDate }: MonthViewProps) {
  return (
    <div className="h-full">
      {/* Day headers */}
      <div className="grid grid-cols-7 gap-px rounded-t-lg border border-black/10 bg-black/10 overflow-hidden">
        {DAYS.map(day => (
          <div key={day} className="bg-white/80 px-2 py-2 text-center text-xs font-semibold text-slate-600">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-px rounded-b-lg border border-t-0 border-black/10 bg-black/10 overflow-hidden" style={{ height: 'calc(100% - 40px)' }}>
        {days.map((date, index) => {
          const isCurrentMonth = date.getMonth() === currentDate.getMonth();
          const isToday = date.toDateString() === new Date().toDateString();
          const dayEvents = getEventsForDate(date);

          return (
            <div
              key={index}
              onClick={() => onDayClick(date)}
              className={`min-h-[100px] cursor-pointer bg-white/50 p-2 transition hover:bg-white/80 ${
                !isCurrentMonth ? 'opacity-40' : ''
              }`}
            >
              <div className={`mb-1 flex h-6 w-6 items-center justify-center rounded-full text-sm ${
                isToday
                  ? 'bg-emerald-500 font-semibold text-white'
                  : 'text-slate-700'
              }`}>
                {date.getDate()}
              </div>

              <div className="space-y-1">
                {dayEvents.slice(0, 3).map(event => (
                  <button
                    key={event.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onEventClick(event);
                    }}
                    className="w-full truncate rounded px-1.5 py-0.5 text-left text-xs font-medium text-white transition hover:opacity-80"
                    style={{ backgroundColor: event.color }}
                  >
                    {new Date(event.start_time).toLocaleTimeString('en-US', {
                      hour: 'numeric',
                      minute: '2-digit'
                    })} {event.title}
                  </button>
                ))}
                {dayEvents.length > 3 && (
                  <div className="text-xs text-slate-500">
                    +{dayEvents.length - 3} more
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface EventModalProps {
  event: CalendarEvent | null;
  onClose: () => void;
  onSave: (event: Partial<CalendarEvent>) => Promise<void>;
  onDelete: () => Promise<void>;
}

function EventModal({ event, onClose, onSave, onDelete }: EventModalProps) {
  const [formData, setFormData] = useState({
    title: event?.title || '',
    description: event?.description || '',
    start_time: event?.start_time ? new Date(event.start_time).toISOString().slice(0, 16) : '',
    end_time: event?.end_time ? new Date(event.end_time).toISOString().slice(0, 16) : '',
    location: event?.location || '',
    color: event?.color || COLORS[0],
    reminder_minutes: event?.reminder_minutes || 15,
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        ...formData,
        start_time: new Date(formData.start_time).toISOString(),
        end_time: new Date(formData.end_time).toISOString(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-lg border border-black/10 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-black/10 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">
            {event ? 'Edit Event' : 'New Event'}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label className="block text-sm font-medium text-slate-700">Title</label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="mt-1 w-full rounded-md border border-black/10 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">Start Time</label>
              <input
                type="datetime-local"
                required
                value={formData.start_time}
                onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                className="mt-1 w-full rounded-md border border-black/10 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">End Time</label>
              <input
                type="datetime-local"
                required
                value={formData.end_time}
                onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                className="mt-1 w-full rounded-md border border-black/10 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="mt-1 w-full rounded-md border border-black/10 bg-white px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Location</label>
            <div className="relative mt-1">
              <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="w-full rounded-md border border-black/10 bg-white px-3 py-2 pl-9 text-sm focus:border-emerald-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">Color</label>
              <div className="mt-2 flex gap-2">
                {COLORS.map(color => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setFormData({ ...formData, color })}
                    className={`h-8 w-8 rounded-full border-2 transition ${
                      formData.color === color ? 'border-slate-900 scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Reminder</label>
              <div className="relative mt-1">
                <Clock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <select
                  value={formData.reminder_minutes}
                  onChange={(e) => setFormData({ ...formData, reminder_minutes: Number(e.target.value) })}
                  className="w-full rounded-md border border-black/10 bg-white px-3 py-2 pl-9 text-sm focus:border-emerald-400 focus:outline-none"
                >
                  <option value={0}>No reminder</option>
                  <option value={5}>5 minutes before</option>
                  <option value={15}>15 minutes before</option>
                  <option value={30}>30 minutes before</option>
                  <option value={60}>1 hour before</option>
                  <option value={1440}>1 day before</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex justify-between gap-3 pt-4">
            {event && (
              <button
                type="button"
                onClick={onDelete}
                className="rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-100"
              >
                Delete
              </button>
            )}
            <div className="ml-auto flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-black/10 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-black/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}