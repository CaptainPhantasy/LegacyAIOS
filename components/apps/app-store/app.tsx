'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import {
  Store,
  Search,
  Download,
  CheckCircle2,
  X,
  Sparkles,
  ChevronRight,
  Star,
  TrendingUp,
  Package,
  Shield,
  Zap
} from 'lucide-react';
import { windowDefinitions, WindowDefinition, WindowCategory } from '@/components/desktop/window-registry';
import { LucideIcon } from 'lucide-react';
import { useAI } from '@/lib/ai/client';

interface AppStoreApp {
  id: string;
  appId: string;
  name: string;
  icon: LucideIcon;
  description: string;
  category: WindowCategory;
  version: string;
  screenshots: string[];
  features: string[];
  size: string;
  keywords: string[];
  isFeatured?: boolean;
  isNew?: boolean;
  rating?: number;
  downloads?: number;
}

// Convert window definitions to app store format
function convertToAppStoreApps(definitions: WindowDefinition[]): AppStoreApp[] {
  return definitions.map((def) => ({
    id: def.id,
    appId: def.appId,
    name: def.title,
    icon: def.icon,
    description: def.description || 'No description available',
    category: def.category || 'utilities',
    version: '1.0.0',
    screenshots: [],
    features: extractFeatures(def.description || ''),
    size: '2.3 MB',
    keywords: def.keywords || [],
    isFeatured: ['ai-chat', 'agent-studio', 'automation', 'prompt-studio'].includes(def.appId),
    isNew: ['calculator', 'notepad', 'app-store'].includes(def.appId),
    rating: 4.5 + Math.random() * 0.5,
    downloads: Math.floor(Math.random() * 10000) + 1000,
  }));
}

function extractFeatures(description: string): string[] {
  const features: string[] = [];
  if (description.toLowerCase().includes('ai')) features.push('AI-Powered');
  if (description.toLowerCase().includes('natural language')) features.push('Natural Language Processing');
  if (description.toLowerCase().includes('secure')) features.push('Secure');
  if (description.toLowerCase().includes('real-time')) features.push('Real-time Updates');
  if (!features.length) features.push('Fast & Reliable');
  return features;
}

const CATEGORIES: { id: WindowCategory | 'all' | 'featured'; label: string; icon: LucideIcon }[] = [
  { id: 'all', label: 'All Apps', icon: Package },
  { id: 'featured', label: 'Featured', icon: Star },
  { id: 'ai', label: 'AI', icon: Sparkles },
  { id: 'workspace', label: 'Workspace', icon: Package },
  { id: 'development', label: 'Development', icon: Package },
  { id: 'utilities', label: 'Utilities', icon: Package },
  { id: 'automation', label: 'Automation', icon: Package },
  { id: 'data', label: 'Data', icon: Package },
  { id: 'internet', label: 'Internet', icon: Package },
  { id: 'files', label: 'Files', icon: Package },
  { id: 'system', label: 'System', icon: Package },
];

export default function AppStoreApp() {
  const ai = useAI();
  const [apps, setApps] = useState<AppStoreApp[]>([]);
  const [installedApps, setInstalledApps] = useState<Set<string>>(new Set());
  const [selectedCategory, setSelectedCategory] = useState<WindowCategory | 'all' | 'featured'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedApp, setSelectedApp] = useState<AppStoreApp | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [recommendations, setRecommendations] = useState<string[]>([]);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);

  useEffect(() => {
    // Initialize apps from window definitions
    const appStoreApps = convertToAppStoreApps(windowDefinitions);
    setApps(appStoreApps);

    // Load installed apps from localStorage
    const stored = localStorage.getItem('legacyai-installed-apps');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setInstalledApps(new Set(parsed));
      } catch (e) {
        console.error('Failed to parse installed apps:', e);
      }
    } else {
      // By default, all apps are "installed"
      const allAppIds = appStoreApps.map(app => app.appId);
      setInstalledApps(new Set(allAppIds));
      localStorage.setItem('legacyai-installed-apps', JSON.stringify(allAppIds));
    }
  }, []);

  const filteredApps = useMemo(() => {
    let filtered = apps;

    // Category filter
    if (selectedCategory === 'featured') {
      filtered = filtered.filter(app => app.isFeatured);
    } else if (selectedCategory !== 'all') {
      filtered = filtered.filter(app => app.category === selectedCategory);
    }

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(app =>
        app.name.toLowerCase().includes(query) ||
        app.description.toLowerCase().includes(query) ||
        app.keywords.some(kw => kw.toLowerCase().includes(query))
      );
    }

    return filtered;
  }, [apps, selectedCategory, searchQuery]);

  const handleInstall = (appId: string) => {
    const newInstalled = new Set(installedApps);
    newInstalled.add(appId);
    setInstalledApps(newInstalled);
    localStorage.setItem('legacyai-installed-apps', JSON.stringify(Array.from(newInstalled)));
  };

  const handleUninstall = (appId: string) => {
    const newInstalled = new Set(installedApps);
    newInstalled.delete(appId);
    setInstalledApps(newInstalled);
    localStorage.setItem('legacyai-installed-apps', JSON.stringify(Array.from(newInstalled)));
  };

  const isInstalled = (appId: string) => installedApps.has(appId);

  const featuredApps = useMemo(() => apps.filter(app => app.isFeatured).slice(0, 3), [apps]);

  // Get AI recommendations based on installed apps
  const getRecommendations = useCallback(async () => {
    const installed = Array.from(installedApps);
    if (installed.length === 0) return;

    setLoadingRecommendations(true);
    try {
      const installedAppNames = apps
        .filter(app => installedApps.has(app.appId))
        .map(app => app.name)
        .join(', ');

      const result = await ai.analyze(
        `Based on these installed apps: ${installedAppNames}. Recommend 3 other apps that would complement them well.`,
        'summary',
        { model: 'openai/gpt-4o-mini' }
      );

      // Simple recommendation parsing - look for app names in the summary
      const summary = (result as any).summary || '';
      const recommendedAppIds: string[] = [];

      apps.forEach(app => {
        if (!installedApps.has(app.appId) && summary.toLowerCase().includes(app.name.toLowerCase())) {
          recommendedAppIds.push(app.appId);
        }
      });

      setRecommendations(recommendedAppIds.slice(0, 3));
    } catch (error) {
      console.error('Failed to get recommendations:', error);
      setRecommendations([]);
    } finally {
      setLoadingRecommendations(false);
    }
  }, [installedApps, apps, ai]);

  return (
    <div className="flex h-full flex-col bg-gradient-to-br from-white via-slate-50 to-blue-50">
      {/* Header */}
      <div className="border-b border-slate-200 bg-white/80 backdrop-blur-xl px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 p-3 shadow-lg shadow-blue-500/25">
              <Store className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">App Store</h1>
              <p className="text-sm text-slate-600">Discover and manage your applications</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Package className="h-4 w-4" />
            <span>{installedApps.size} installed</span>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="border-b border-slate-200 bg-white/60 backdrop-blur-sm px-6 py-4">
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search apps by name, description, or keywords..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 shadow-sm transition-all focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        {/* Category Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {CATEGORIES.map(cat => {
            const Icon = cat.icon;
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-blue-500 text-white shadow-md shadow-blue-500/25'
                    : 'bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        {/* Featured Section - only show on 'all' or 'featured' */}
        {(selectedCategory === 'all' || selectedCategory === 'featured') && !searchQuery && featuredApps.length > 0 && (
          <div className="mb-8">
            <div className="mb-4 flex items-center gap-2">
              <Star className="h-5 w-5 text-amber-500 fill-amber-500" />
              <h2 className="text-xl font-bold text-slate-900">Featured Apps</h2>
            </div>
            <div className="grid grid-cols-1 gap-4">
              {featuredApps.map(app => {
                const Icon = app.icon;
                const installed = isInstalled(app.appId);
                return (
                  <div
                    key={app.id}
                    className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 p-[2px] shadow-lg hover:shadow-xl transition-all cursor-pointer"
                    onClick={() => setSelectedApp(app)}
                  >
                    <div className="rounded-2xl bg-white p-6 h-full">
                      <div className="flex items-start gap-4">
                        <div className="rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 p-4 shadow-md">
                          <Icon className="h-8 w-8 text-white" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-xl font-bold text-slate-900">{app.name}</h3>
                            {app.isNew && (
                              <span className="rounded-full bg-green-500 px-2 py-0.5 text-xs font-semibold text-white">
                                NEW
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-slate-600 mb-3">{app.description}</p>
                          <div className="flex flex-wrap gap-2 mb-4">
                            {app.features.slice(0, 3).map((feature, idx) => (
                              <span
                                key={idx}
                                className="rounded-lg bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700"
                              >
                                {feature}
                              </span>
                            ))}
                          </div>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (installed) {
                              handleUninstall(app.appId);
                            } else {
                              handleInstall(app.appId);
                            }
                          }}
                          className={`rounded-xl px-6 py-2.5 text-sm font-semibold transition-all ${
                            installed
                              ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                              : 'bg-blue-500 text-white hover:bg-blue-600 shadow-md shadow-blue-500/25'
                          }`}
                        >
                          {installed ? 'Installed' : 'Install'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* AI Recommendations Section */}
        {(selectedCategory === 'all' || selectedCategory === 'featured') && !searchQuery && installedApps.size > 0 && (
          <div className="mb-8">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-purple-500 fill-purple-500" />
                <h2 className="text-xl font-bold text-slate-900">AI Recommendations</h2>
              </div>
              <button
                onClick={getRecommendations}
                disabled={loadingRecommendations}
                className="rounded-lg bg-purple-500 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-600 disabled:opacity-50 transition-all"
              >
                {loadingRecommendations ? 'Loading...' : 'Get Recommendations'}
              </button>
            </div>
            {recommendations.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {recommendations.map(appId => {
                  const app = apps.find(a => a.appId === appId);
                  if (!app) return null;
                  const Icon = app.icon;
                  const installed = isInstalled(app.appId);
                  return (
                    <div
                      key={app.id}
                      className="group relative overflow-hidden rounded-2xl border-2 border-purple-200 bg-gradient-to-br from-purple-50 to-white p-5 shadow-sm hover:shadow-lg transition-all cursor-pointer"
                      onClick={() => setSelectedApp(app)}
                    >
                      <div className="flex items-start gap-4">
                        <div className="rounded-xl bg-gradient-to-br from-purple-400 to-purple-600 p-3 group-hover:from-purple-500 group-hover:to-purple-700 transition-all">
                          <Icon className="h-6 w-6 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold text-slate-900 truncate">{app.name}</h3>
                            <Sparkles className="h-3 w-3 text-purple-500" />
                          </div>
                          <p className="text-sm text-slate-600 line-clamp-2 mb-2">{app.description}</p>
                          <div className="flex items-center gap-3 text-xs text-slate-500">
                            <span className="flex items-center gap-1">
                              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                              {app.rating?.toFixed(1)}
                            </span>
                            <span className="capitalize">{app.category}</span>
                          </div>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (installed) {
                              handleUninstall(app.appId);
                            } else {
                              handleInstall(app.appId);
                            }
                          }}
                          className={`flex-shrink-0 rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                            installed
                              ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              : 'bg-purple-500 text-white hover:bg-purple-600 shadow-sm'
                          }`}
                        >
                          {installed ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <Download className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Apps Grid */}
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">
              {selectedCategory === 'all' ? 'All Apps' :
               selectedCategory === 'featured' ? 'Featured' :
               CATEGORIES.find(c => c.id === selectedCategory)?.label}
              <span className="ml-2 text-sm font-normal text-slate-500">
                ({filteredApps.length})
              </span>
            </h2>
          </div>

          {filteredApps.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Package className="h-16 w-16 text-slate-300 mb-4" />
              <p className="text-lg font-medium text-slate-600">No apps found</p>
              <p className="text-sm text-slate-500">Try adjusting your search or filters</p>
            </div>
          ) : (
            <div className={viewMode === 'grid'
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'
              : 'flex flex-col gap-3'
            }>
              {filteredApps.map(app => {
                const Icon = app.icon;
                const installed = isInstalled(app.appId);
                return (
                  <div
                    key={app.id}
                    className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-lg transition-all cursor-pointer"
                    onClick={() => setSelectedApp(app)}
                  >
                    <div className="flex items-start gap-4">
                      <div className="rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 p-3 group-hover:from-blue-500 group-hover:to-purple-600 transition-all">
                        <Icon className="h-6 w-6 text-slate-700 group-hover:text-white transition-colors" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-slate-900 truncate">{app.name}</h3>
                          {app.isNew && (
                            <span className="rounded-full bg-green-500 px-1.5 py-0.5 text-xs font-semibold text-white">
                              NEW
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-slate-600 line-clamp-2 mb-2">{app.description}</p>
                        <div className="flex items-center gap-3 text-xs text-slate-500">
                          <span className="flex items-center gap-1">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            {app.rating?.toFixed(1)}
                          </span>
                          <span className="capitalize">{app.category}</span>
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (installed) {
                            handleUninstall(app.appId);
                          } else {
                            handleInstall(app.appId);
                          }
                        }}
                        className={`flex-shrink-0 rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                          installed
                            ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            : 'bg-blue-500 text-white hover:bg-blue-600 shadow-sm'
                        }`}
                      >
                        {installed ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <Download className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* App Detail Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl">
            {/* Close Button */}
            <button
              onClick={() => setSelectedApp(null)}
              className="absolute right-4 top-4 z-10 rounded-lg bg-slate-100 p-2 text-slate-600 hover:bg-slate-200 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Header */}
            <div className="border-b border-slate-200 bg-gradient-to-br from-blue-50 to-purple-50 p-8">
              <div className="flex items-start gap-6">
                <div className="rounded-3xl bg-gradient-to-br from-blue-500 to-purple-600 p-6 shadow-lg">
                  {(() => {
                    const Icon = selectedApp.icon;
                    return <Icon className="h-12 w-12 text-white" />;
                  })()}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h2 className="text-3xl font-bold text-slate-900">{selectedApp.name}</h2>
                    {selectedApp.isNew && (
                      <span className="rounded-full bg-green-500 px-3 py-1 text-sm font-semibold text-white">
                        NEW
                      </span>
                    )}
                  </div>
                  <p className="text-slate-600 mb-4">{selectedApp.description}</p>
                  <div className="flex items-center gap-4 text-sm text-slate-600">
                    <span className="flex items-center gap-1">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      {selectedApp.rating?.toFixed(1)} rating
                    </span>
                    <span className="flex items-center gap-1">
                      <TrendingUp className="h-4 w-4" />
                      {(selectedApp.downloads || 0).toLocaleString()} downloads
                    </span>
                    <span className="capitalize">{selectedApp.category}</span>
                  </div>
                </div>
                <button
                  onClick={() => {
                    const installed = isInstalled(selectedApp.appId);
                    if (installed) {
                      handleUninstall(selectedApp.appId);
                    } else {
                      handleInstall(selectedApp.appId);
                    }
                  }}
                  className={`flex-shrink-0 rounded-xl px-8 py-3 text-sm font-semibold transition-all ${
                    isInstalled(selectedApp.appId)
                      ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                      : 'bg-blue-500 text-white hover:bg-blue-600 shadow-md shadow-blue-500/25'
                  }`}
                >
                  {isInstalled(selectedApp.appId) ? (
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5" />
                      Installed
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Download className="h-5 w-5" />
                      Install
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Details */}
            <div className="p-8">
              {/* Features */}
              <div className="mb-8">
                <h3 className="text-lg font-bold text-slate-900 mb-4">Features</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selectedApp.features.map((feature, idx) => (
                    <div key={idx} className="flex items-center gap-3 rounded-lg bg-slate-50 p-3">
                      <div className="rounded-lg bg-blue-100 p-2">
                        <Zap className="h-4 w-4 text-blue-600" />
                      </div>
                      <span className="text-sm font-medium text-slate-700">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Information */}
              <div className="mb-8">
                <h3 className="text-lg font-bold text-slate-900 mb-4">Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-lg bg-slate-50 p-4">
                    <div className="text-xs text-slate-600 mb-1">Version</div>
                    <div className="text-sm font-semibold text-slate-900">{selectedApp.version}</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-4">
                    <div className="text-xs text-slate-600 mb-1">Size</div>
                    <div className="text-sm font-semibold text-slate-900">{selectedApp.size}</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-4">
                    <div className="text-xs text-slate-600 mb-1">Category</div>
                    <div className="text-sm font-semibold text-slate-900 capitalize">{selectedApp.category}</div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-4">
                    <div className="text-xs text-slate-600 mb-1">Status</div>
                    <div className="text-sm font-semibold text-slate-900">
                      {isInstalled(selectedApp.appId) ? 'Installed' : 'Not Installed'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Keywords */}
              {selectedApp.keywords.length > 0 && (
                <div>
                  <h3 className="text-lg font-bold text-slate-900 mb-4">Keywords</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedApp.keywords.map((keyword, idx) => (
                      <span
                        key={idx}
                        className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm text-slate-700"
                      >
                        {keyword}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}