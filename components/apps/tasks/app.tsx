'use client';

import { useEffect, useState, useMemo } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  CheckSquare,
  Square,
  Plus,
  Calendar,
  Trash2,
  ChevronDown,
  ChevronRight,
  GripVertical,
  Sparkles,
  List,
  LayoutGrid,
  Search,
  Filter,
  SortAsc,
  TrendingUp,
  Clock,
  AlertCircle,
  Tag,
} from 'lucide-react';
import { useEventBus, useEventBusEmit } from '@/lib/events/use-event-bus';
import { UnifiedAIService } from '@/lib/ai/unified-service';

const supabase = createClientComponentClient();

interface Task {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  priority: 'low' | 'medium' | 'high';
  status: 'active' | 'completed';
  project_id: string | null;
  parent_id: string | null;
  order: number;
  created_at: string;
  updated_at: string;
}

type FilterStatus = 'all' | 'active' | 'completed';
type ViewMode = 'list' | 'board';
type SortBy = 'order' | 'priority' | 'due_date' | 'created_at';

export default function TasksApp() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [aiInput, setAiInput] = useState('');
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [eventMessage, setEventMessage] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [sortBy, setSortBy] = useState<SortBy>('order');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPriority, setSelectedPriority] = useState<'low' | 'medium' | 'high' | null>(null);
  const [showStats, setShowStats] = useState(false);

  // Drag and drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Event bus emitters
  const emitTaskCreated = useEventBusEmit('task.created');
  const emitTaskCompleted = useEventBusEmit('task.completed');
  const emitTaskUpdated = useEventBusEmit('task.updated');
  const emitTaskDeleted = useEventBusEmit('task.deleted');

  // Listen for contact.created events to auto-create follow-up tasks
  useEventBus('contact.created', (contact) => {
    setEventMessage(`New contact "${contact.name}" added! Consider creating a follow-up task.`);
    setTimeout(() => setEventMessage(null), 5000);
  });

  // Listen for note.created events to suggest task creation
  useEventBus('note.created', (note) => {
    if (note.title.toLowerCase().includes('todo') || note.title.toLowerCase().includes('task')) {
      setEventMessage(`Note "${note.title}" might contain tasks. Review and create tasks if needed.`);
      setTimeout(() => setEventMessage(null), 5000);
    }
  });

  // Listen for calendar events starting soon
  useEventBus('calendar.event.starting', (event) => {
    if (event.minutesUntilStart <= 15) {
      setEventMessage(`Upcoming event: "${event.title}" starts in ${event.minutesUntilStart} minutes!`);
      setTimeout(() => setEventMessage(null), 8000);
    }
  });

  // Fetch tasks from Supabase
  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setError('Not authenticated');
        return;
      }

      const { data, error: fetchError } = await supabase
        .from('tasks')
        .select('*')
        .order('order', { ascending: true });

      if (fetchError) throw fetchError;

      setTasks(data || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  // Get unique projects
  const projects = useMemo(() => {
    const projectSet = new Set<string>();
    tasks.forEach((task) => {
      if (task.project_id) projectSet.add(task.project_id);
    });
    return Array.from(projectSet);
  }, [tasks]);

  // Filter and sort tasks
  const filteredTasks = useMemo(() => {
    let filtered = tasks.filter((task) => !task.parent_id); // Only show top-level tasks

    // Filter by status
    if (filterStatus !== 'all') {
      filtered = filtered.filter((task) => task.status === filterStatus);
    }

    // Filter by project
    if (selectedProject) {
      filtered = filtered.filter((task) => task.project_id === selectedProject);
    }

    // Filter by priority
    if (selectedPriority) {
      filtered = filtered.filter((task) => task.priority === selectedPriority);
    }

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (task) =>
          task.title.toLowerCase().includes(query) ||
          task.description?.toLowerCase().includes(query) ||
          task.project_id?.toLowerCase().includes(query)
      );
    }

    // Sort tasks
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'priority': {
          const priorityOrder = { high: 0, medium: 1, low: 2 };
          return priorityOrder[a.priority] - priorityOrder[b.priority];
        }
        case 'due_date':
          if (!a.due_date) return 1;
          if (!b.due_date) return -1;
          return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
        case 'created_at':
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case 'order':
        default:
          return a.order - b.order;
      }
    });

    return filtered;
  }, [tasks, filterStatus, selectedProject, selectedPriority, searchQuery, sortBy]);

  // Calculate statistics
  const stats = useMemo(() => {
    const activeTasks = tasks.filter((t) => t.status === 'active');
    const completedTasks = tasks.filter((t) => t.status === 'completed');
    const overdueTasks = activeTasks.filter((t) => {
      if (!t.due_date) return false;
      return new Date(t.due_date) < new Date();
    });
    const dueSoonTasks = activeTasks.filter((t) => {
      if (!t.due_date) return false;
      const dueDate = new Date(t.due_date);
      const today = new Date();
      const diffDays = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      return diffDays >= 0 && diffDays <= 3;
    });
    const highPriorityTasks = activeTasks.filter((t) => t.priority === 'high');

    return {
      total: tasks.length,
      active: activeTasks.length,
      completed: completedTasks.length,
      overdue: overdueTasks.length,
      dueSoon: dueSoonTasks.length,
      highPriority: highPriorityTasks.length,
      completionRate: tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 100) : 0,
    };
  }, [tasks]);

  // Get subtasks for a parent task
  const getSubtasks = (parentId: string) => {
    return tasks.filter((task) => task.parent_id === parentId);
  };

  // Create new task
  const createTask = async () => {
    if (!newTaskTitle.trim()) return;

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const maxOrder = tasks.length > 0 ? Math.max(...tasks.map((t) => t.order)) : 0;

      const { data, error: insertError } = await supabase
        .from('tasks')
        .insert({
          title: newTaskTitle,
          user_id: session.user.id,
          order: maxOrder + 1,
          status: 'active',
          priority: 'medium',
        })
        .select()
        .single();

      if (insertError) throw insertError;

      setTasks([...tasks, data]);
      setNewTaskTitle('');

      // Emit task.created event
      emitTaskCreated({
        id: data.id,
        title: data.title,
        description: data.description,
        priority: data.priority,
        dueDate: data.due_date,
        projectId: data.project_id,
      });
    } catch (err: any) {
      setError(err.message || 'Failed to create task');
    }
  };

  // Toggle task completion
  const toggleTask = async (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    const newStatus = task.status === 'active' ? 'completed' : 'active';

    try {
      const { error: updateError } = await supabase
        .from('tasks')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', taskId);

      if (updateError) throw updateError;

      setTasks(
        tasks.map((t) =>
          t.id === taskId ? { ...t, status: newStatus, updated_at: new Date().toISOString() } : t
        )
      );

      // Emit task.completed event
      if (newStatus === 'completed') {
        const timeTaken = new Date().getTime() - new Date(task.created_at).getTime();
        emitTaskCompleted({
          id: task.id,
          title: task.title,
          completedAt: new Date().toISOString(),
          timeTaken,
        });
      }
    } catch (err: any) {
      setError(err.message || 'Failed to update task');
    }
  };

  // Delete task
  const deleteTask = async (taskId: string) => {
    try {
      const taskToDelete = tasks.find((t) => t.id === taskId);
      const { error: deleteError } = await supabase.from('tasks').delete().eq('id', taskId);

      if (deleteError) throw deleteError;

      setTasks(tasks.filter((t) => t.id !== taskId && t.parent_id !== taskId));

      // Emit task.deleted event
      if (taskToDelete) {
        emitTaskDeleted({
          id: taskToDelete.id,
          title: taskToDelete.title,
        });
      }
    } catch (err: any) {
      setError(err.message || 'Failed to delete task');
    }
  };

  // Handle drag end
  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    const oldIndex = filteredTasks.findIndex((t) => t.id === active.id);
    const newIndex = filteredTasks.findIndex((t) => t.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(filteredTasks, oldIndex, newIndex);

    // Update order values
    const updatedTasks = reordered.map((task, index) => ({
      ...task,
      order: index,
    }));

    // Optimistically update UI
    setTasks((prev) => {
      const taskMap = new Map(updatedTasks.map((t) => [t.id, t]));
      return prev.map((t) => taskMap.get(t.id) || t);
    });

    // Update in database
    try {
      const updates = updatedTasks.map((task) =>
        supabase.from('tasks').update({ order: task.order }).eq('id', task.id)
      );

      await Promise.all(updates);
    } catch (err: any) {
      setError(err.message || 'Failed to reorder tasks');
      // Revert on error
      fetchTasks();
    }
  };

  // AI task parsing with improved natural language understanding
  const parseTaskWithAI = async () => {
    if (!aiInput.trim()) return;

    setIsAiProcessing(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      // Use UnifiedAIService for parsing
      const aiService = new UnifiedAIService({ userId: session.user.id });

      const systemPrompt = `You are an expert task parser for a productivity app. Parse natural language into structured tasks.

Extract the following information:
- title: The main task description (required, concise)
- description: Additional details if mentioned (optional)
- priority: Infer from urgency words like "urgent", "important", "asap" → "high"; "when you can", "sometime" → "low"; default "medium"
- due_date: Parse relative dates ("tomorrow", "next Monday", "in 3 days") or absolute dates ("Jan 15", "2024-01-15") into ISO 8601 format. Use current time: ${new Date().toISOString()}
- project_id: Extract project name if mentioned (e.g., "for Project X" → "Project X")
- tags: Extract any tags or categories mentioned

Examples:
- "Buy groceries tomorrow" → {title: "Buy groceries", due_date: <tomorrow's date>, priority: "medium"}
- "Call John next Monday at 3pm - important" → {title: "Call John", due_date: <next Monday 3pm>, priority: "high"}
- "Review code for project Alpha when you can" → {title: "Review code", project_id: "Alpha", priority: "low"}

Return ONLY valid JSON with NO markdown formatting:
{"title": "...", "description": "...", "priority": "low|medium|high", "due_date": "ISO date or null", "project_id": "string or null", "tags": ["tag1", "tag2"]}`;

      const result = await aiService.chat(
        [{ role: 'user', content: aiInput }],
        {
          systemPrompt,
          model: 'openai/gpt-4o-mini',
          temperature: 0.3,
          responseFormat: 'json_object',
        }
      );

      // Parse the JSON response
      let parsed;
      try {
        parsed = JSON.parse(result.content);
      } catch {
        // Try to extract JSON from markdown code blocks
        const jsonMatch = result.content.match(/```json\n?([\s\S]*?)\n?```|(\{[\s\S]*\})/);
        if (jsonMatch) {
          parsed = JSON.parse(jsonMatch[1] || jsonMatch[2]);
        } else {
          throw new Error('Could not parse AI response as JSON');
        }
      }

      const maxOrder = tasks.length > 0 ? Math.max(...tasks.map((t) => t.order)) : 0;

      const { data, error: insertError } = await supabase
        .from('tasks')
        .insert({
          title: parsed.title || aiInput,
          description: parsed.description || null,
          priority: parsed.priority || 'medium',
          due_date: parsed.due_date || null,
          project_id: parsed.project_id || null,
          user_id: session.user.id,
          order: maxOrder + 1,
          status: 'active',
        })
        .select()
        .single();

      if (insertError) throw insertError;

      setTasks([...tasks, data]);
      setAiInput('');

      // Emit task.created event
      emitTaskCreated({
        id: data.id,
        title: data.title,
        description: data.description,
        priority: data.priority,
        dueDate: data.due_date,
        projectId: data.project_id,
      });
    } catch (err: any) {
      console.error('AI parsing error:', err);
      setError(err.message || 'AI task creation failed');
    } finally {
      setIsAiProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center bg-black/5 text-slate-800">
        <div className="text-sm">Loading tasks...</div>
      </div>
    );
  }

  return (
    <div className="flex h-full bg-black/5">
      {/* Sidebar */}
      <aside className="w-64 border-r border-black/10 bg-white/5 px-4 py-6 overflow-y-auto">
        {/* Statistics Dashboard */}
        <div className="mb-6">
          <button
            onClick={() => setShowStats(!showStats)}
            className="flex w-full items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500 hover:text-slate-700 transition"
          >
            <span>Statistics</span>
            <TrendingUp className="h-4 w-4" />
          </button>
          {showStats && (
            <div className="mt-4 space-y-3">
              <div className="rounded-lg bg-white/50 p-3">
                <div className="text-2xl font-bold text-emerald-600">{stats.completionRate}%</div>
                <div className="text-xs text-slate-600">Completion Rate</div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-blue-500/10 p-2">
                  <div className="text-lg font-semibold text-blue-700">{stats.active}</div>
                  <div className="text-xs text-blue-600">Active</div>
                </div>
                <div className="rounded-lg bg-emerald-500/10 p-2">
                  <div className="text-lg font-semibold text-emerald-700">{stats.completed}</div>
                  <div className="text-xs text-emerald-600">Done</div>
                </div>
                <div className="rounded-lg bg-rose-500/10 p-2">
                  <div className="text-lg font-semibold text-rose-700">{stats.overdue}</div>
                  <div className="text-xs text-rose-600">Overdue</div>
                </div>
                <div className="rounded-lg bg-orange-500/10 p-2">
                  <div className="text-lg font-semibold text-orange-700">{stats.dueSoon}</div>
                  <div className="text-xs text-orange-600">Due Soon</div>
                </div>
              </div>
              <div className="rounded-lg bg-purple-500/10 p-2">
                <div className="text-lg font-semibold text-purple-700">{stats.highPriority}</div>
                <div className="text-xs text-purple-600">High Priority Tasks</div>
              </div>
            </div>
          )}
        </div>

        {/* Status Filters */}
        <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Status</h2>
        <div className="mt-4 space-y-2">
          <button
            onClick={() => setFilterStatus('all')}
            className={`w-full rounded-lg px-3 py-2 text-left text-sm transition ${
              filterStatus === 'all'
                ? 'bg-emerald-500/10 text-emerald-600 font-semibold'
                : 'text-slate-700 hover:bg-black/5'
            }`}
          >
            All Tasks ({tasks.length})
          </button>
          <button
            onClick={() => setFilterStatus('active')}
            className={`w-full rounded-lg px-3 py-2 text-left text-sm transition ${
              filterStatus === 'active'
                ? 'bg-emerald-500/10 text-emerald-600 font-semibold'
                : 'text-slate-700 hover:bg-black/5'
            }`}
          >
            Active ({stats.active})
          </button>
          <button
            onClick={() => setFilterStatus('completed')}
            className={`w-full rounded-lg px-3 py-2 text-left text-sm transition ${
              filterStatus === 'completed'
                ? 'bg-emerald-500/10 text-emerald-600 font-semibold'
                : 'text-slate-700 hover:bg-black/5'
            }`}
          >
            Completed ({stats.completed})
          </button>
        </div>

        {/* Priority Filters */}
        <h2 className="mt-6 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Priority
        </h2>
        <div className="mt-4 space-y-2">
          <button
            onClick={() => setSelectedPriority(null)}
            className={`w-full rounded-lg px-3 py-2 text-left text-sm transition ${
              selectedPriority === null
                ? 'bg-emerald-500/10 text-emerald-600 font-semibold'
                : 'text-slate-700 hover:bg-black/5'
            }`}
          >
            All Priorities
          </button>
          <button
            onClick={() => setSelectedPriority('high')}
            className={`w-full rounded-lg px-3 py-2 text-left text-sm transition ${
              selectedPriority === 'high'
                ? 'bg-rose-500/10 text-rose-600 font-semibold'
                : 'text-slate-700 hover:bg-black/5'
            }`}
          >
            High Priority
          </button>
          <button
            onClick={() => setSelectedPriority('medium')}
            className={`w-full rounded-lg px-3 py-2 text-left text-sm transition ${
              selectedPriority === 'medium'
                ? 'bg-blue-500/10 text-blue-600 font-semibold'
                : 'text-slate-700 hover:bg-black/5'
            }`}
          >
            Medium Priority
          </button>
          <button
            onClick={() => setSelectedPriority('low')}
            className={`w-full rounded-lg px-3 py-2 text-left text-sm transition ${
              selectedPriority === 'low'
                ? 'bg-slate-500/10 text-slate-600 font-semibold'
                : 'text-slate-700 hover:bg-black/5'
            }`}
          >
            Low Priority
          </button>
        </div>

        {/* Project Filters */}
        {projects.length > 0 && (
          <>
            <h2 className="mt-6 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Projects
            </h2>
            <div className="mt-4 space-y-2">
              <button
                onClick={() => setSelectedProject(null)}
                className={`w-full rounded-lg px-3 py-2 text-left text-sm transition ${
                  selectedProject === null
                    ? 'bg-emerald-500/10 text-emerald-600 font-semibold'
                    : 'text-slate-700 hover:bg-black/5'
                }`}
              >
                All Projects
              </button>
              {projects.map((project) => (
                <button
                  key={project}
                  onClick={() => setSelectedProject(project)}
                  className={`w-full rounded-lg px-3 py-2 text-left text-sm transition ${
                    selectedProject === project
                      ? 'bg-emerald-500/10 text-emerald-600 font-semibold'
                      : 'text-slate-700 hover:bg-black/5'
                  }`}
                >
                  {project}
                </button>
              ))}
            </div>
          </>
        )}
      </aside>

      {/* Main content */}
      <main className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <div className="border-b border-black/10 bg-white/5 px-6 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold text-slate-900">Tasks</h1>
            <div className="flex items-center gap-2">
              {/* View Toggle */}
              <div className="flex items-center rounded-lg border border-black/10 bg-white/50">
                <button
                  onClick={() => setViewMode('list')}
                  className={`rounded-l-lg px-3 py-1.5 text-sm transition ${
                    viewMode === 'list'
                      ? 'bg-emerald-500 text-white'
                      : 'text-slate-700 hover:bg-black/5'
                  }`}
                  title="List View"
                >
                  <List className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewMode('board')}
                  className={`rounded-r-lg px-3 py-1.5 text-sm transition ${
                    viewMode === 'board'
                      ? 'bg-emerald-500 text-white'
                      : 'text-slate-700 hover:bg-black/5'
                  }`}
                  title="Board View"
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
              </div>

              {/* Sort Dropdown */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortBy)}
                className="rounded-lg border border-black/10 bg-white/50 px-3 py-1.5 text-sm text-slate-700 focus:border-emerald-400 focus:outline-none"
              >
                <option value="order">Sort: Manual</option>
                <option value="priority">Sort: Priority</option>
                <option value="due_date">Sort: Due Date</option>
                <option value="created_at">Sort: Created Date</option>
              </select>
            </div>
          </div>

          {/* Search Bar */}
          <div className="mt-3 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks by title, description, or project..."
                className="w-full rounded-lg border border-black/10 bg-white/50 py-2 pl-10 pr-4 text-sm text-slate-800 placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  ×
                </button>
              )}
            </div>
          </div>

          {error && (
            <div className="mt-3 rounded-md bg-rose-500/10 px-3 py-2 text-sm text-rose-600">
              {error}
            </div>
          )}
          {eventMessage && (
            <div className="mt-3 rounded-md bg-blue-500/10 px-3 py-2 text-sm text-blue-700 flex items-start gap-2">
              <Sparkles className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <span>{eventMessage}</span>
            </div>
          )}

          {/* Active Filters Display */}
          {(selectedProject || selectedPriority || searchQuery) && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500">Active filters:</span>
              {selectedProject && (
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 px-2 py-1 text-xs text-blue-700">
                  Project: {selectedProject}
                  <button
                    onClick={() => setSelectedProject(null)}
                    className="hover:text-blue-900"
                  >
                    ×
                  </button>
                </span>
              )}
              {selectedPriority && (
                <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/10 px-2 py-1 text-xs text-purple-700">
                  Priority: {selectedPriority}
                  <button
                    onClick={() => setSelectedPriority(null)}
                    className="hover:text-purple-900"
                  >
                    ×
                  </button>
                </span>
              )}
              {searchQuery && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-500/10 px-2 py-1 text-xs text-slate-700">
                  Search: &quot;{searchQuery}&quot;
                  <button onClick={() => setSearchQuery('')} className="hover:text-slate-900">
                    ×
                  </button>
                </span>
              )}
              <button
                onClick={() => {
                  setSelectedProject(null);
                  setSelectedPriority(null);
                  setSearchQuery('');
                }}
                className="text-xs text-rose-600 hover:text-rose-700 underline"
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {/* AI Task Creation */}
        <div className="border-b border-black/10 bg-emerald-500/5 px-6 py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-600" />
            <input
              type="text"
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') parseTaskWithAI();
              }}
              placeholder="Natural language task (e.g., 'Meeting with John tomorrow at 3pm, high priority')"
              className="flex-1 rounded-md border border-black/10 bg-white/50 px-3 py-2 text-sm text-slate-800 placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
              disabled={isAiProcessing}
            />
            <button
              onClick={parseTaskWithAI}
              disabled={isAiProcessing || !aiInput.trim()}
              className="rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-400 disabled:opacity-50"
            >
              {isAiProcessing ? 'Creating...' : 'AI Create'}
            </button>
          </div>
        </div>

        {/* Quick Add */}
        <div className="border-b border-black/10 bg-white/5 px-6 py-4">
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') createTask();
              }}
              placeholder="Add a new task..."
              className="flex-1 rounded-md border border-black/10 bg-white/50 px-3 py-2 text-sm text-slate-800 placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
            />
            <button
              onClick={createTask}
              disabled={!newTaskTitle.trim()}
              className="rounded-md bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-400 disabled:opacity-50"
            >
              Add
            </button>
          </div>
        </div>

        {/* Task Views */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {filteredTasks.length === 0 ? (
            <div className="flex h-full items-center justify-center">
              <div className="text-center">
                <CheckSquare className="mx-auto h-12 w-12 text-slate-300" />
                <p className="mt-4 text-sm font-medium text-slate-700">
                  {searchQuery
                    ? 'No tasks match your search'
                    : filterStatus === 'completed'
                    ? 'No completed tasks yet'
                    : 'No tasks yet'}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {searchQuery
                    ? 'Try a different search term'
                    : 'Create a task using the form above to get started'}
                </p>
              </div>
            </div>
          ) : viewMode === 'list' ? (
            /* List View */
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext items={filteredTasks} strategy={verticalListSortingStrategy}>
                <div className="space-y-2">
                  {filteredTasks.map((task) => (
                    <TaskItem
                      key={task.id}
                      task={task}
                      subtasks={getSubtasks(task.id)}
                      onToggle={toggleTask}
                      onDelete={deleteTask}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          ) : (
            /* Board/Kanban View */
            <div className="grid h-full grid-cols-3 gap-4">
              {/* To Do Column */}
              <div className="flex flex-col">
                <div className="mb-3 flex items-center justify-between rounded-lg bg-slate-500/10 px-3 py-2">
                  <h3 className="text-sm font-semibold text-slate-700">To Do</h3>
                  <span className="rounded-full bg-slate-500/20 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {filteredTasks.filter((t) => t.status === 'active' && !t.due_date).length}
                  </span>
                </div>
                <div className="flex-1 space-y-2 overflow-y-auto">
                  {filteredTasks
                    .filter((t) => t.status === 'active' && !t.due_date)
                    .map((task) => (
                      <BoardTaskCard
                        key={task.id}
                        task={task}
                        onToggle={toggleTask}
                        onDelete={deleteTask}
                      />
                    ))}
                </div>
              </div>

              {/* In Progress (with due date) Column */}
              <div className="flex flex-col">
                <div className="mb-3 flex items-center justify-between rounded-lg bg-blue-500/10 px-3 py-2">
                  <h3 className="text-sm font-semibold text-blue-700">In Progress</h3>
                  <span className="rounded-full bg-blue-500/20 px-2 py-0.5 text-xs font-medium text-blue-700">
                    {filteredTasks.filter((t) => t.status === 'active' && t.due_date).length}
                  </span>
                </div>
                <div className="flex-1 space-y-2 overflow-y-auto">
                  {filteredTasks
                    .filter((t) => t.status === 'active' && t.due_date)
                    .map((task) => (
                      <BoardTaskCard
                        key={task.id}
                        task={task}
                        onToggle={toggleTask}
                        onDelete={deleteTask}
                      />
                    ))}
                </div>
              </div>

              {/* Done Column */}
              <div className="flex flex-col">
                <div className="mb-3 flex items-center justify-between rounded-lg bg-emerald-500/10 px-3 py-2">
                  <h3 className="text-sm font-semibold text-emerald-700">Done</h3>
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-medium text-emerald-700">
                    {filteredTasks.filter((t) => t.status === 'completed').length}
                  </span>
                </div>
                <div className="flex-1 space-y-2 overflow-y-auto">
                  {filteredTasks
                    .filter((t) => t.status === 'completed')
                    .map((task) => (
                      <BoardTaskCard
                        key={task.id}
                        task={task}
                        onToggle={toggleTask}
                        onDelete={deleteTask}
                      />
                    ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// Board Task Card Component (simplified for Kanban view)
function BoardTaskCard({
  task,
  onToggle,
  onDelete,
}: {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const priorityColor = {
    low: 'bg-slate-500/10 text-slate-700',
    medium: 'bg-blue-500/10 text-blue-700',
    high: 'bg-rose-500/10 text-rose-700',
  }[task.priority];

  const priorityBorder = {
    low: 'border-l-4 border-slate-400',
    medium: 'border-l-4 border-blue-500',
    high: 'border-l-4 border-rose-500',
  }[task.priority];

  const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status === 'active';
  const isDueSoon =
    task.due_date &&
    task.status === 'active' &&
    new Date(task.due_date) > new Date() &&
    Math.ceil((new Date(task.due_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) <= 3;

  return (
    <div
      className={`rounded-lg border border-black/10 bg-white/50 p-3 transition hover:border-black/20 hover:shadow-sm ${priorityBorder}`}
    >
      <div className="flex items-start gap-2">
        <button onClick={() => onToggle(task.id)} className="pt-0.5">
          {task.status === 'completed' ? (
            <CheckSquare className="h-5 w-5 text-emerald-600" />
          ) : (
            <Square className="h-5 w-5 text-slate-400" />
          )}
        </button>

        <div className="flex-1">
          <h4
            className={`text-sm font-medium ${
              task.status === 'completed' ? 'text-slate-500 line-through' : 'text-slate-900'
            }`}
          >
            {task.title}
          </h4>

          {task.description && (
            <p className="mt-1 text-xs text-slate-600 line-clamp-2">{task.description}</p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span
              className={`rounded px-1.5 py-0.5 text-xs font-medium uppercase ${priorityColor}`}
            >
              {task.priority}
            </span>

            {task.due_date && (
              <span
                className={`flex items-center gap-1 text-xs ${
                  isOverdue
                    ? 'text-rose-600 font-semibold'
                    : isDueSoon
                    ? 'text-orange-600 font-medium'
                    : 'text-slate-500'
                }`}
              >
                <Calendar className="h-3 w-3" />
                {new Date(task.due_date).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                })}
                {isOverdue && <AlertCircle className="h-3 w-3" />}
                {isDueSoon && <Clock className="h-3 w-3" />}
              </span>
            )}

            {task.project_id && (
              <span className="rounded bg-blue-500/10 px-1.5 py-0.5 text-xs text-blue-700">
                {task.project_id}
              </span>
            )}
          </div>
        </div>

        <button
          onClick={() => onDelete(task.id)}
          className="text-slate-400 transition hover:text-rose-600"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

// List Task Item Component (original with enhancements)
function TaskItem({
  task,
  subtasks,
  onToggle,
  onDelete,
}: {
  task: Task;
  subtasks: Task[];
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const priorityColor = {
    low: 'text-slate-500',
    medium: 'text-blue-600',
    high: 'text-rose-600',
  }[task.priority];

  const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status === 'active';
  const isDueSoon =
    task.due_date &&
    task.status === 'active' &&
    new Date(task.due_date) > new Date() &&
    Math.ceil((new Date(task.due_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) <= 3;

  return (
    <div ref={setNodeRef} style={style}>
      <div className="rounded-lg border border-black/10 bg-white/50 px-4 py-3 transition hover:border-black/20">
        <div className="flex items-start gap-3">
          <div {...attributes} {...listeners} className="cursor-grab pt-1">
            <GripVertical className="h-4 w-4 text-slate-400" />
          </div>

          <button onClick={() => onToggle(task.id)} className="pt-0.5">
            {task.status === 'completed' ? (
              <CheckSquare className="h-5 w-5 text-emerald-600" />
            ) : (
              <Square className="h-5 w-5 text-slate-400" />
            )}
          </button>

          <div className="flex-1">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <h3
                  className={`text-sm font-medium ${
                    task.status === 'completed'
                      ? 'text-slate-500 line-through'
                      : 'text-slate-900'
                  }`}
                >
                  {task.title}
                </h3>
                {task.description && (
                  <p className="mt-1 text-xs text-slate-600">{task.description}</p>
                )}
                <div className="mt-2 flex items-center gap-3 text-xs flex-wrap">
                  <span className={`font-medium uppercase ${priorityColor}`}>{task.priority}</span>
                  {task.due_date && (
                    <span
                      className={`flex items-center gap-1 ${
                        isOverdue
                          ? 'text-rose-600 font-semibold'
                          : isDueSoon
                          ? 'text-orange-600 font-medium'
                          : 'text-slate-500'
                      }`}
                    >
                      <Calendar className="h-3 w-3" />
                      {new Date(task.due_date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: task.due_date.includes('T') ? 'numeric' : undefined,
                        minute: task.due_date.includes('T') ? 'numeric' : undefined,
                      })}
                      {isOverdue && (
                        <>
                          <AlertCircle className="h-3 w-3" />
                          <span className="text-xs">Overdue</span>
                        </>
                      )}
                      {isDueSoon && (
                        <>
                          <Clock className="h-3 w-3" />
                          <span className="text-xs">Due Soon</span>
                        </>
                      )}
                    </span>
                  )}
                  {task.project_id && (
                    <span className="rounded bg-blue-500/10 px-2 py-0.5 text-blue-700">
                      {task.project_id}
                    </span>
                  )}
                  {subtasks.length > 0 && (
                    <button
                      onClick={() => setExpanded(!expanded)}
                      className="flex items-center gap-1 text-slate-500 hover:text-slate-700"
                    >
                      {expanded ? (
                        <ChevronDown className="h-3 w-3" />
                      ) : (
                        <ChevronRight className="h-3 w-3" />
                      )}
                      {subtasks.length} subtasks
                    </button>
                  )}
                </div>
              </div>

              <button
                onClick={() => onDelete(task.id)}
                className="text-slate-400 transition hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            {/* Subtasks */}
            {expanded && subtasks.length > 0 && (
              <div className="mt-3 space-y-2 border-l-2 border-slate-200 pl-4">
                {subtasks.map((subtask) => (
                  <div key={subtask.id} className="flex items-start gap-2">
                    <button onClick={() => onToggle(subtask.id)} className="pt-0.5">
                      {subtask.status === 'completed' ? (
                        <CheckSquare className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-400" />
                      )}
                    </button>
                    <span
                      className={`text-sm ${
                        subtask.status === 'completed'
                          ? 'text-slate-500 line-through'
                          : 'text-slate-800'
                      }`}
                    >
                      {subtask.title}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}