'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { Activity, Cpu, HardDrive, Network, Zap, TrendingUp, AlertCircle, Sparkles } from 'lucide-react';
import { useDesktopStore } from '@/components/desktop/use-desktop-store';
import { useAI } from '@/lib/ai/client';

type Tab = 'overview' | 'cpu' | 'memory' | 'network' | 'storage';

interface PerformanceMemory {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
}

interface ProcessInfo {
  id: string;
  name: string;
  status: string;
}

interface CPUDataPoint {
  timestamp: number;
  usage: number;
}

interface MemoryDataPoint {
  timestamp: number;
  used: number;
  total: number;
}

interface NetworkStats {
  sent: number;
  received: number;
  sentRate: number;
  receivedRate: number;
}

// Simulate CPU usage with realistic fluctuation
function getSimulatedCPU(): number {
  const baseUsage = 15 + Math.random() * 20;
  const spike = Math.random() > 0.9 ? Math.random() * 30 : 0;
  return Math.min(95, Math.max(5, baseUsage + spike));
}

// Get memory info from performance.memory API (Chrome only)
function getMemoryInfo(): PerformanceMemory | null {
  if ('memory' in performance) {
    const memory = (performance as any).memory;
    return {
      usedJSHeapSize: memory.usedJSHeapSize,
      totalJSHeapSize: memory.totalJSHeapSize,
      jsHeapSizeLimit: memory.jsHeapSizeLimit,
    };
  }
  return null;
}

// Format bytes to human readable
function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
}

// Format number with commas
function formatNumber(num: number): string {
  return num.toLocaleString();
}

export default function SystemMonitorApp() {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const { windows } = useDesktopStore();
  const ai = useAI();

  // CPU state
  const [cpuHistory, setCpuHistory] = useState<CPUDataPoint[]>([]);
  const [currentCpu, setCurrentCpu] = useState(0);

  // Memory state
  const [memoryHistory, setMemoryHistory] = useState<MemoryDataPoint[]>([]);
  const [memoryInfo, setMemoryInfo] = useState<PerformanceMemory | null>(null);

  // Network state (simulated)
  const [networkStats, setNetworkStats] = useState<NetworkStats>({
    sent: 0,
    received: 0,
    sentRate: 0,
    receivedRate: 0,
  });

  // Process list
  const [processes, setProcesses] = useState<ProcessInfo[]>([]);

  // Storage info (simulated)
  const [storageUsed, setStorageUsed] = useState(0);
  const [storageTotal, setStorageTotal] = useState(0);

  // AI analysis state
  const [aiAnalysis, setAiAnalysis] = useState<string>('');
  const [aiAnalyzing, setAiAnalyzing] = useState(false);

  const updateIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const networkIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const aiAnalysisTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Update system metrics
  useEffect(() => {
    const updateMetrics = () => {
      const now = Date.now();

      // Update CPU
      const cpuUsage = getSimulatedCPU();
      setCurrentCpu(cpuUsage);
      setCpuHistory((prev) => {
        const newHistory = [...prev, { timestamp: now, usage: cpuUsage }];
        return newHistory.slice(-30); // Keep last 30 data points (60 seconds)
      });

      // Update Memory
      const memInfo = getMemoryInfo();
      setMemoryInfo(memInfo);
      if (memInfo) {
        setMemoryHistory((prev) => {
          const newHistory = [
            ...prev,
            {
              timestamp: now,
              used: memInfo.usedJSHeapSize,
              total: memInfo.totalJSHeapSize,
            },
          ];
          return newHistory.slice(-30); // Keep last 30 data points (60 seconds)
        });
      }

      // Update processes from window registry
      const activeProcesses: ProcessInfo[] = windows.map((win) => ({
        id: win.id,
        name: win.title,
        status: win.state === 'minimized' ? 'Background' : 'Active',
      }));
      setProcesses(activeProcesses);

      // Simulate storage (localStorage usage)
      try {
        let totalSize = 0;
        for (let key in localStorage) {
          if (localStorage.hasOwnProperty(key)) {
            totalSize += localStorage[key].length + key.length;
          }
        }
        setStorageUsed(totalSize * 2); // Rough estimate in bytes (UTF-16)
        setStorageTotal(5 * 1024 * 1024); // Typical 5MB localStorage limit
      } catch (e) {
        setStorageUsed(0);
        setStorageTotal(5 * 1024 * 1024);
      }
    };

    // Initial update
    updateMetrics();

    // Update every 2 seconds as per spec
    updateIntervalRef.current = setInterval(updateMetrics, 2000);

    return () => {
      if (updateIntervalRef.current) {
        clearInterval(updateIntervalRef.current);
      }
    };
  }, [windows]);

  // Simulate network activity
  useEffect(() => {
    const updateNetwork = () => {
      setNetworkStats((prev) => {
        // Simulate network activity with random fluctuations
        const sentRate = Math.random() * 50000 + 10000; // 10-60 KB/s
        const receivedRate = Math.random() * 100000 + 20000; // 20-120 KB/s

        return {
          sent: prev.sent + sentRate,
          received: prev.received + receivedRate,
          sentRate,
          receivedRate,
        };
      });
    };

    // Update every second
    networkIntervalRef.current = setInterval(updateNetwork, 1000);

    return () => {
      if (networkIntervalRef.current) {
        clearInterval(networkIntervalRef.current);
      }
    };
  }, []);

  // AI performance analysis function
  const analyzePerformance = useCallback(async () => {
    if (aiAnalyzing || cpuHistory.length < 5) return;

    setAiAnalyzing(true);
    try {
      const metrics = {
        cpu: {
          current: currentCpu.toFixed(1),
          average: (cpuHistory.reduce((sum, d) => sum + d.usage, 0) / cpuHistory.length).toFixed(1),
          max: Math.max(...cpuHistory.map(d => d.usage)).toFixed(1),
        },
        memory: memoryInfo ? {
          usedMB: (memoryInfo.usedJSHeapSize / 1024 / 1024).toFixed(1),
          totalMB: (memoryInfo.totalJSHeapSize / 1024 / 1024).toFixed(1),
          limitMB: (memoryInfo.jsHeapSizeLimit / 1024 / 1024).toFixed(1),
          percentage: Math.round((memoryInfo.usedJSHeapSize / memoryInfo.jsHeapSizeLimit) * 100),
        } : null,
        processes: processes.length,
        storage: {
          usedKB: (storageUsed / 1024).toFixed(1),
          percentage: storageTotal > 0 ? Math.round((storageUsed / storageTotal) * 100) : 0,
        },
      };

      const result = await ai.analyze(
        JSON.stringify(metrics, null, 2),
        'summary',
        { model: 'openai/gpt-4o-mini', maxLength: 150 }
      );

      if (result && typeof result === 'object' && 'summary' in result) {
        setAiAnalysis(result.summary as string);
      }
    } catch (error) {
      console.error('AI analysis failed:', error);
      setAiAnalysis('AI analysis unavailable at this time.');
    } finally {
      setAiAnalyzing(false);
    }
  }, [ai, aiAnalyzing, cpuHistory, currentCpu, memoryInfo, processes.length, storageUsed, storageTotal]);

  // Trigger AI analysis periodically
  useEffect(() => {
    if (cpuHistory.length >= 10) {
      aiAnalysisTimeoutRef.current = setTimeout(() => {
        analyzePerformance();
      }, 5000);
    }

    return () => {
      if (aiAnalysisTimeoutRef.current) {
        clearTimeout(aiAnalysisTimeoutRef.current);
      }
    };
  }, [cpuHistory.length, analyzePerformance]);

  const tabs = [
    { id: 'overview' as Tab, icon: Activity, label: 'Overview' },
    { id: 'cpu' as Tab, icon: Cpu, label: 'CPU' },
    { id: 'memory' as Tab, icon: Zap, label: 'Memory' },
    { id: 'network' as Tab, icon: Network, label: 'Network' },
    { id: 'storage' as Tab, icon: HardDrive, label: 'Storage' },
  ];

  // Calculate percentages
  const cpuPercent = Math.round(currentCpu);
  const memoryPercent = memoryInfo
    ? Math.round((memoryInfo.usedJSHeapSize / memoryInfo.jsHeapSizeLimit) * 100)
    : 0;
  const storagePercent = storageTotal > 0 ? Math.round((storageUsed / storageTotal) * 100) : 0;

  // Render simple line chart
  const renderLineChart = (data: { timestamp: number; value: number }[], color: string, maxValue: number = 100) => {
    if (data.length === 0) return null;

    const width = 100;
    const height = 60;
    const padding = 5;

    const xScale = (width - padding * 2) / Math.max(data.length - 1, 1);
    const yScale = (height - padding * 2) / maxValue;

    const points = data
      .map((d, i) => {
        const x = padding + i * xScale;
        const y = height - padding - d.value * yScale;
        return `${x},${y}`;
      })
      .join(' ');

    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="h-16 w-full">
        <polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polyline
          points={`0,${height} ${points} ${width},${height}`}
          fill={color}
          fillOpacity="0.1"
          stroke="none"
        />
      </svg>
    );
  };

  return (
    <div className="flex h-full flex-col bg-slate-950 text-slate-100">
      <header className="flex items-center gap-3 border-b border-white/10 bg-slate-900/80 px-6 py-4">
        <Activity className="h-5 w-5 text-emerald-300" />
        <div>
          <h1 className="text-lg font-semibold text-white">System Monitor</h1>
          <p className="text-xs text-slate-400">Real-time resource usage and performance metrics.</p>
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
                  ? 'border-b-2 border-emerald-400 text-emerald-300'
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
        {activeTab === 'overview' && (
          <div className="space-y-6 p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              {/* CPU Card */}
              <div className="rounded-xl border border-white/10 bg-slate-900/60 p-5">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Cpu className="h-5 w-5 text-blue-300" />
                    <h3 className="font-semibold text-white">CPU Usage</h3>
                  </div>
                  <span className="text-2xl font-bold text-blue-300">{cpuPercent}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-500"
                    style={{ width: `${cpuPercent}%` }}
                  />
                </div>
                <div className="mt-3">
                  {renderLineChart(
                    cpuHistory.map((d) => ({ timestamp: d.timestamp, value: d.usage })),
                    '#60a5fa',
                    100
                  )}
                </div>
              </div>

              {/* Memory Card */}
              <div className="rounded-xl border border-white/10 bg-slate-900/60 p-5">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Zap className="h-5 w-5 text-purple-300" />
                    <h3 className="font-semibold text-white">Memory</h3>
                  </div>
                  <span className="text-2xl font-bold text-purple-300">{memoryPercent}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full bg-gradient-to-r from-purple-500 to-pink-400 transition-all duration-500"
                    style={{ width: `${memoryPercent}%` }}
                  />
                </div>
                {memoryInfo ? (
                  <div className="mt-3">
                    {renderLineChart(
                      memoryHistory.map((d) => ({
                        timestamp: d.timestamp,
                        value: (d.used / memoryInfo.jsHeapSizeLimit) * 100,
                      })),
                      '#a78bfa',
                      100
                    )}
                  </div>
                ) : (
                  <div className="mt-3 flex items-center gap-2 text-xs text-amber-300">
                    <AlertCircle className="h-4 w-4" />
                    <span>Memory API not available</span>
                  </div>
                )}
              </div>

              {/* Network Card */}
              <div className="rounded-xl border border-white/10 bg-slate-900/60 p-5">
                <div className="mb-3 flex items-center gap-2">
                  <Network className="h-5 w-5 text-emerald-300" />
                  <h3 className="font-semibold text-white">Network</h3>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-400">Download</span>
                    <span className="text-sm font-medium text-emerald-300">
                      {formatBytes(networkStats.receivedRate)}/s
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-400">Upload</span>
                    <span className="text-sm font-medium text-blue-300">
                      {formatBytes(networkStats.sentRate)}/s
                    </span>
                  </div>
                  <div className="border-t border-white/10 pt-3">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Total Received</span>
                      <span>{formatBytes(networkStats.received)}</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                      <span>Total Sent</span>
                      <span>{formatBytes(networkStats.sent)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Storage Card */}
              <div className="rounded-xl border border-white/10 bg-slate-900/60 p-5">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <HardDrive className="h-5 w-5 text-orange-300" />
                    <h3 className="font-semibold text-white">Storage</h3>
                  </div>
                  <span className="text-2xl font-bold text-orange-300">{storagePercent}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-500"
                    style={{ width: `${storagePercent}%` }}
                  />
                </div>
                <div className="mt-3 flex items-center justify-between text-sm">
                  <span className="text-slate-400">{formatBytes(storageUsed)} used</span>
                  <span className="text-slate-500">{formatBytes(storageTotal)} total</span>
                </div>
              </div>
            </div>

            {/* AI Performance Analysis */}
            <div className="rounded-xl border border-purple-400/40 bg-purple-500/10 p-5">
              <div className="mb-4 flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-purple-300" />
                <h3 className="font-semibold text-white">AI Performance Analysis</h3>
                {aiAnalyzing && (
                  <span className="ml-auto text-xs text-purple-300">Analyzing...</span>
                )}
              </div>
              {aiAnalysis ? (
                <p className="text-sm leading-relaxed text-slate-300">{aiAnalysis}</p>
              ) : (
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <AlertCircle className="h-4 w-4" />
                  <span>Collecting metrics for AI analysis...</span>
                </div>
              )}
              {!aiAnalyzing && cpuHistory.length >= 5 && (
                <button
                  type="button"
                  onClick={analyzePerformance}
                  className="mt-3 inline-flex items-center gap-2 rounded-lg border border-purple-400/40 bg-purple-500/20 px-4 py-2 text-xs font-medium text-purple-200 transition hover:bg-purple-500/30"
                >
                  <Sparkles className="h-4 w-4" />
                  Refresh Analysis
                </button>
              )}
            </div>

            {/* Active Processes */}
            <div className="rounded-xl border border-white/10 bg-slate-900/60 p-5">
              <div className="mb-4 flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-slate-300" />
                <h3 className="font-semibold text-white">Active Processes</h3>
                <span className="ml-auto text-sm text-slate-400">{processes.length} running</span>
              </div>
              <div className="space-y-2">
                {processes.length === 0 ? (
                  <p className="text-center text-sm text-slate-500">No active processes</p>
                ) : (
                  processes.map((proc) => (
                    <div
                      key={proc.id}
                      className="flex items-center justify-between rounded-lg border border-white/5 bg-white/5 px-4 py-2"
                    >
                      <span className="text-sm text-slate-200">{proc.name}</span>
                      <span
                        className={`text-xs font-medium ${
                          proc.status === 'Active' ? 'text-emerald-300' : 'text-slate-400'
                        }`}
                      >
                        {proc.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'cpu' && (
          <div className="space-y-6 p-6">
            <div className="rounded-xl border border-white/10 bg-slate-900/60 p-6">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-2xl font-semibold text-white">CPU Usage</h2>
                <span className="text-4xl font-bold text-blue-300">{cpuPercent}%</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-500"
                  style={{ width: `${cpuPercent}%` }}
                />
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-slate-900/60 p-6">
              <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">
                Usage History (Last 60 seconds)
              </h3>
              <div className="h-64">
                {cpuHistory.length > 0 ? (
                  <div className="h-full">
                    {renderLineChart(
                      cpuHistory.map((d) => ({ timestamp: d.timestamp, value: d.usage })),
                      '#60a5fa',
                      100
                    )}
                  </div>
                ) : (
                  <p className="flex h-full items-center justify-center text-sm text-slate-500">
                    Collecting data...
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-slate-900/60 p-6">
              <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">
                CPU Information
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">Browser Engine</span>
                  <span className="text-sm text-slate-200">
                    {typeof navigator !== 'undefined' ? navigator.userAgent.split(' ')[0] : 'Unknown'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">Hardware Concurrency</span>
                  <span className="text-sm text-slate-200">
                    {typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 'Unknown' : 'Unknown'} cores
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-400">Current Usage</span>
                  <span className="text-sm font-medium text-blue-300">{cpuPercent}%</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'memory' && (
          <div className="space-y-6 p-6">
            {memoryInfo ? (
              <>
                <div className="rounded-xl border border-white/10 bg-slate-900/60 p-6">
                  <div className="mb-6 flex items-center justify-between">
                    <h2 className="text-2xl font-semibold text-white">Memory Usage</h2>
                    <span className="text-4xl font-bold text-purple-300">{memoryPercent}%</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full bg-gradient-to-r from-purple-500 to-pink-400 transition-all duration-500"
                      style={{ width: `${memoryPercent}%` }}
                    />
                  </div>
                  <div className="mt-4 flex items-center justify-between text-sm">
                    <span className="text-slate-400">{formatBytes(memoryInfo.usedJSHeapSize)} used</span>
                    <span className="text-slate-500">{formatBytes(memoryInfo.jsHeapSizeLimit)} limit</span>
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-slate-900/60 p-6">
                  <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">
                    Memory History (Last 60 seconds)
                  </h3>
                  <div className="h-64">
                    {memoryHistory.length > 0 ? (
                      <div className="h-full">
                        {renderLineChart(
                          memoryHistory.map((d) => ({
                            timestamp: d.timestamp,
                            value: (d.used / memoryInfo.jsHeapSizeLimit) * 100,
                          })),
                          '#a78bfa',
                          100
                        )}
                      </div>
                    ) : (
                      <p className="flex h-full items-center justify-center text-sm text-slate-500">
                        Collecting data...
                      </p>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-slate-900/60 p-6">
                  <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">
                    Heap Memory Details
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-400">Used JS Heap Size</span>
                      <span className="text-sm text-purple-300">{formatBytes(memoryInfo.usedJSHeapSize)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-400">Total JS Heap Size</span>
                      <span className="text-sm text-slate-200">{formatBytes(memoryInfo.totalJSHeapSize)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-400">JS Heap Size Limit</span>
                      <span className="text-sm text-slate-200">{formatBytes(memoryInfo.jsHeapSizeLimit)}</span>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-6">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-amber-300" />
                  <div>
                    <h3 className="font-semibold text-amber-200">Memory API Not Available</h3>
                    <p className="mt-1 text-sm text-amber-300">
                      The performance.memory API is only available in Chrome-based browsers. Please use Chrome,
                      Edge, or another Chromium-based browser to view detailed memory statistics.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'network' && (
          <div className="space-y-6 p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-slate-900/60 p-6">
                <div className="mb-3 flex items-center gap-2">
                  <Network className="h-5 w-5 text-emerald-300" />
                  <h3 className="font-semibold text-white">Download Rate</h3>
                </div>
                <div className="text-4xl font-bold text-emerald-300">
                  {formatBytes(networkStats.receivedRate)}/s
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-slate-900/60 p-6">
                <div className="mb-3 flex items-center gap-2">
                  <Network className="h-5 w-5 text-blue-300" />
                  <h3 className="font-semibold text-white">Upload Rate</h3>
                </div>
                <div className="text-4xl font-bold text-blue-300">{formatBytes(networkStats.sentRate)}/s</div>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-slate-900/60 p-6">
              <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">
                Total Network Activity
              </h3>
              <div className="space-y-4">
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm text-slate-400">Total Downloaded</span>
                    <span className="text-lg font-semibold text-emerald-300">
                      {formatBytes(networkStats.received)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full w-3/4 bg-gradient-to-r from-emerald-500 to-teal-400" />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm text-slate-400">Total Uploaded</span>
                    <span className="text-lg font-semibold text-blue-300">{formatBytes(networkStats.sent)}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full w-1/3 bg-gradient-to-r from-blue-500 to-cyan-400" />
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-blue-400/40 bg-blue-500/10 p-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-blue-300" />
                <div>
                  <h3 className="font-semibold text-blue-200">Simulated Network Data</h3>
                  <p className="mt-1 text-sm text-blue-300">
                    Network statistics are simulated for demonstration purposes. Real network monitoring
                    requires browser extensions or native system access.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'storage' && (
          <div className="space-y-6 p-6">
            <div className="rounded-xl border border-white/10 bg-slate-900/60 p-6">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-2xl font-semibold text-white">Storage Usage</h2>
                <span className="text-4xl font-bold text-orange-300">{storagePercent}%</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-500"
                  style={{ width: `${storagePercent}%` }}
                />
              </div>
              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="text-slate-400">{formatBytes(storageUsed)} used</span>
                <span className="text-slate-500">{formatBytes(storageTotal)} available</span>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-slate-900/60 p-6">
              <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-400">
                Storage Breakdown
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-lg border border-white/5 bg-white/5 px-4 py-3">
                  <span className="text-sm text-slate-400">localStorage</span>
                  <span className="text-sm font-medium text-orange-300">{formatBytes(storageUsed)}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-white/5 bg-white/5 px-4 py-3">
                  <span className="text-sm text-slate-400">sessionStorage</span>
                  <span className="text-sm text-slate-500">
                    {formatBytes(
                      Object.keys(sessionStorage)
                        .map((key) => sessionStorage[key].length)
                        .reduce((a, b) => a + b, 0) * 2
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-white/5 bg-white/5 px-4 py-3">
                  <span className="text-sm text-slate-400">IndexedDB</span>
                  <span className="text-sm text-slate-500">Not available</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-amber-300" />
                <div>
                  <h3 className="font-semibold text-amber-200">Browser Storage Limits</h3>
                  <p className="mt-1 text-sm text-amber-300">
                    This shows browser storage usage (localStorage). Typical limit is around 5-10MB depending on
                    the browser. For actual disk storage information, native system access is required.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}