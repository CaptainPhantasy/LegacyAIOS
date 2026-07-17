'use client';
export const dynamic = 'force-dynamic';

import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import webcontainer from '@/lib/webcontainer/manager';
import { UnifiedAIService } from '@/lib/ai/unified-service';
import {
  ChevronRight,
  ChevronDown,
  Folder,
  FolderOpen,
  File as FileIcon,
  FileText,
  FileCode,
  Image as ImageIcon,
  FileJson,
  Search,
  Plus,
  Trash2,
  Copy,
  Edit2,
  FolderPlus,
  ArrowLeft,
  ArrowRight,
  Home,
  Sparkles,
  Loader2,
  RefreshCw,
  Settings,
  Lightbulb,
  Tag,
  FileSearch,
  X,
  CheckCircle,
} from 'lucide-react';

// File system types
interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
  modified?: Date;
  children?: FileNode[];
  aiSummary?: string;
  aiTags?: string[];
  aiRelevance?: number; // 0-1 for semantic search
}

interface AISettings {
  semanticSearchEnabled: boolean;
  autoSummaryEnabled: boolean;
  autoTaggingEnabled: boolean;
  smartSuggestionsEnabled: boolean;
  cacheResults: boolean;
}

interface OrganizationSuggestion {
  type: 'group' | 'rename' | 'delete' | 'move';
  files: string[];
  suggestion: string;
  reason: string;
  newName?: string;
  targetFolder?: string;
}

type SortField = 'name' | 'date' | 'size' | 'type';
type SortOrder = 'asc' | 'desc';

interface ContextMenuProps {
  x: number;
  y: number;
  items: Array<{
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
    danger?: boolean;
  }>;
  onClose: () => void;
}

// Context Menu Component
function ContextMenu({ x, y, items, onClose }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  return (
    <div
      ref={menuRef}
      className="fixed z-[9999] min-w-[200px] rounded-lg border border-black/20 bg-white shadow-xl"
      style={{ left: x, top: y }}
    >
      {items.map((item, idx) => (
        <button
          key={idx}
          onClick={() => {
            item.onClick();
            onClose();
          }}
          className={`flex w-full items-center gap-3 px-4 py-2 text-left text-sm hover:bg-black/5 first:rounded-t-lg last:rounded-b-lg ${
            item.danger ? 'text-rose-600' : 'text-slate-700'
          }`}
        >
          {item.icon}
          {item.label}
        </button>
      ))}
    </div>
  );
}

// Get file icon based on extension
function getFileIcon(fileName: string, size = 16) {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  const iconProps = { size, className: 'text-slate-500' };

  if (['js', 'ts', 'tsx', 'jsx', 'py', 'go', 'rs', 'java'].includes(ext)) {
    return <FileCode {...iconProps} />;
  }
  if (['json', 'yaml', 'yml', 'toml'].includes(ext)) {
    return <FileJson {...iconProps} />;
  }
  if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'].includes(ext)) {
    return <ImageIcon {...iconProps} />;
  }
  if (['txt', 'md', 'mdx', 'doc', 'pdf'].includes(ext)) {
    return <FileText {...iconProps} />;
  }
  return <FileIcon {...iconProps} />;
}

// Tree View Component
interface TreeNodeProps {
  node: FileNode;
  level: number;
  expandedDirs: Set<string>;
  selectedPath: string | null;
  onToggle: (path: string) => void;
  onSelect: (path: string) => void;
  onContextMenu: (e: React.MouseEvent, node: FileNode) => void;
}

function TreeNode({ node, level, expandedDirs, selectedPath, onToggle, onSelect, onContextMenu }: TreeNodeProps) {
  const isExpanded = expandedDirs.has(node.path);
  const isSelected = selectedPath === node.path;
  const isDirectory = node.type === 'directory';

  return (
    <div>
      <button
        className={`flex w-full items-center gap-2 px-2 py-1 text-left text-sm hover:bg-black/5 ${
          isSelected ? 'bg-emerald-500/10 text-emerald-700' : 'text-slate-700'
        }`}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
        onClick={() => {
          if (isDirectory) {
            onToggle(node.path);
          }
          onSelect(node.path);
        }}
        onContextMenu={(e) => onContextMenu(e, node)}
      >
        {isDirectory && (
          <span className="flex-shrink-0">
            {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </span>
        )}
        {isDirectory ? (
          isExpanded ? <FolderOpen size={16} className="text-amber-500" /> : <Folder size={16} className="text-amber-500" />
        ) : (
          getFileIcon(node.name, 16)
        )}
        <span className="truncate">{node.name}</span>
      </button>
      {isDirectory && isExpanded && node.children && (
        <div>
          {node.children.map((child) => (
            <TreeNode
              key={child.path}
              node={child}
              level={level + 1}
              expandedDirs={expandedDirs}
              selectedPath={selectedPath}
              onToggle={onToggle}
              onSelect={onSelect}
              onContextMenu={onContextMenu}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function FileExplorer() {
  // State
  const [rootNode, setRootNode] = useState<FileNode | null>(null);
  const [currentPath, setCurrentPath] = useState('/');
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [expandedDirs, setExpandedDirs] = useState<Set<string>>(new Set(['/']));
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [loading, setLoading] = useState(true);
  const [previewContent, setPreviewContent] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    node: FileNode;
  } | null>(null);
  const [clipboard, setClipboard] = useState<{ path: string; operation: 'copy' | 'cut' } | null>(null);
  const [pathHistory, setPathHistory] = useState<string[]>(['/']);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // AI-related state
  const [aiSettings, setAISettings] = useState<AISettings>({
    semanticSearchEnabled: false,
    autoSummaryEnabled: true,
    autoTaggingEnabled: false,
    smartSuggestionsEnabled: true,
    cacheResults: true,
  });
  const [aiService] = useState(() => new UnifiedAIService());
  const [aiLoading, setAILoading] = useState(false);
  const [aiSuggestions, setAISuggestions] = useState<OrganizationSuggestion[]>([]);
  const [showAIPanel, setShowAIPanel] = useState(false);
  const [showSettingsPanel, setShowSettingsPanel] = useState(false);
  const [semanticSearchResults, setSemanticSearchResults] = useState<Map<string, number>>(new Map());
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [duplicateGroups, setDuplicateGroups] = useState<FileNode[][]>([]);
  const [showDuplicatesPanel, setShowDuplicatesPanel] = useState(false);
  const [relationships, setRelationships] = useState<Record<string, string[]>>({});
  const [showRelationshipsPanel, setShowRelationshipsPanel] = useState(false);

  // Load file system from WebContainer
  const loadFileSystem = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Boot WebContainer
      await webcontainer.boot();

      // Build file tree recursively
      const buildTree = async (dirPath: string): Promise<FileNode> => {
        const entries = await webcontainer.readdir(dirPath);
        const children: FileNode[] = [];

        for (const entry of entries) {
          const fullPath = dirPath === '/' ? `/${entry.name}` : `${dirPath}/${entry.name}`;

          if (entry.isDirectory) {
            // Recursively load directory
            const subTree = await buildTree(fullPath);
            children.push(subTree);
          } else {
            // File entry
            const stats = await webcontainer.stat(fullPath);
            children.push({
              name: entry.name,
              path: fullPath,
              type: 'file',
              size: stats.size,
              modified: stats.mtime,
            });
          }
        }

        return {
          name: dirPath === '/' ? '/' : dirPath.split('/').pop() || '',
          path: dirPath,
          type: 'directory',
          children: children.sort((a, b) => {
            // Directories first, then files
            if (a.type === 'directory' && b.type === 'file') return -1;
            if (a.type === 'file' && b.type === 'directory') return 1;
            return a.name.localeCompare(b.name);
          }),
        };
      };

      const tree = await buildTree('/');
      setRootNode(tree);
    } catch (err) {
      console.error('Error loading file system:', err);
      setError(err instanceof Error ? err.message : 'Failed to load file system');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFileSystem();
  }, [loadFileSystem]);

  // Get current directory contents
  const currentDirContents = useMemo(() => {
    if (!rootNode) return [];

    const findNode = (node: FileNode, path: string): FileNode | null => {
      if (node.path === path) return node;
      if (node.children) {
        for (const child of node.children) {
          const found = findNode(child, path);
          if (found) return found;
        }
      }
      return null;
    };

    const node = findNode(rootNode, currentPath);
    return node?.children || [];
  }, [rootNode, currentPath]);

  // Filter and sort files
  const displayedFiles = useMemo(() => {
    let files = currentDirContents;

    // Apply search filter
    if (searchQuery.trim()) {
      if (aiSettings.semanticSearchEnabled && semanticSearchResults.size > 0) {
        // Filter by semantic relevance
        files = files.filter((file) => semanticSearchResults.has(file.path));
      } else {
        // Standard filename search
        files = files.filter((file) =>
          file.name.toLowerCase().includes(searchQuery.toLowerCase())
        );
      }
    }

    // Apply sorting
    files = [...files].sort((a, b) => {
      // If semantic search is active, sort by relevance first
      if (aiSettings.semanticSearchEnabled && semanticSearchResults.size > 0) {
        const relevanceA = semanticSearchResults.get(a.path) || 0;
        const relevanceB = semanticSearchResults.get(b.path) || 0;
        if (relevanceA !== relevanceB) {
          return relevanceB - relevanceA; // Higher relevance first
        }
      }

      // Standard sorting
      let comparison = 0;
      switch (sortField) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'date':
          comparison = (a.modified?.getTime() || 0) - (b.modified?.getTime() || 0);
          break;
        case 'size':
          comparison = (a.size || 0) - (b.size || 0);
          break;
        case 'type':
          comparison = a.type.localeCompare(b.type);
          break;
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return files;
  }, [currentDirContents, searchQuery, sortField, sortOrder, aiSettings.semanticSearchEnabled, semanticSearchResults]);

  // Breadcrumb navigation
  const pathSegments = useMemo(() => {
    const segments = currentPath.split('/').filter(Boolean);
    return [{ name: 'Home', path: '/' }, ...segments.map((seg, idx) => ({
      name: seg,
      path: '/' + segments.slice(0, idx + 1).join('/'),
    }))];
  }, [currentPath]);

  // Navigation handlers
  const navigateToPath = useCallback((path: string) => {
    setCurrentPath(path);
    setSelectedPath(null);
    setPreviewContent(null);

    // Update history
    const newHistory = pathHistory.slice(0, historyIndex + 1);
    newHistory.push(path);
    setPathHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [pathHistory, historyIndex]);

  const goBack = useCallback(() => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      setCurrentPath(pathHistory[newIndex]);
      setSelectedPath(null);
      setPreviewContent(null);
    }
  }, [historyIndex, pathHistory]);

  const goForward = useCallback(() => {
    if (historyIndex < pathHistory.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      setCurrentPath(pathHistory[newIndex]);
      setSelectedPath(null);
      setPreviewContent(null);
    }
  }, [historyIndex, pathHistory]);

  // File operations using WebContainer
  const createFolder = useCallback(async () => {
    const name = prompt('Enter folder name:');
    if (!name) return;

    try {
      const newPath = currentPath === '/' ? `/${name}` : `${currentPath}/${name}`;
      await webcontainer.mkdir(newPath);
      await loadFileSystem();
    } catch (err) {
      alert(`Failed to create folder: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  }, [currentPath, loadFileSystem]);

  const createFile = useCallback(async () => {
    const name = prompt('Enter file name:');
    if (!name) return;

    try {
      const newPath = currentPath === '/' ? `/${name}` : `${currentPath}/${name}`;
      await webcontainer.writeFile(newPath, '');
      await loadFileSystem();
    } catch (err) {
      alert(`Failed to create file: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  }, [currentPath, loadFileSystem]);

  const renameItem = useCallback(async (node: FileNode) => {
    const newName = prompt('Enter new name:', node.name);
    if (!newName || newName === node.name) return;

    try {
      const parentPath = node.path.substring(0, node.path.lastIndexOf('/')) || '/';
      const newPath = parentPath === '/' ? `/${newName}` : `${parentPath}/${newName}`;
      await webcontainer.rename(node.path, newPath);
      await loadFileSystem();
    } catch (err) {
      alert(`Failed to rename: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  }, [loadFileSystem]);

  const deleteItem = useCallback(async (node: FileNode) => {
    if (!confirm(`Are you sure you want to delete ${node.name}?`)) return;

    try {
      await webcontainer.rm(node.path, { recursive: node.type === 'directory' });
      await loadFileSystem();
    } catch (err) {
      alert(`Failed to delete: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  }, [loadFileSystem]);

  const copyItem = useCallback((node: FileNode) => {
    setClipboard({ path: node.path, operation: 'copy' });
  }, []);

  const pasteItem = useCallback(async () => {
    if (!clipboard) return;

    try {
      const fileName = clipboard.path.split('/').pop();
      const newPath = currentPath === '/' ? `/${fileName}` : `${currentPath}/${fileName}`;

      // Read source file
      const content = await webcontainer.readFile(clipboard.path, 'utf-8');

      // Write to destination
      await webcontainer.writeFile(newPath, content);

      // If cut, delete original
      if (clipboard.operation === 'cut') {
        await webcontainer.rm(clipboard.path);
      }

      setClipboard(null);
      await loadFileSystem();
    } catch (err) {
      alert(`Failed to paste: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  }, [clipboard, currentPath, loadFileSystem]);

  // AI File Summary - Generate intelligent summary of file content
  const generateFileSummary = useCallback(async (node: FileNode) => {
    if (node.type === 'directory' || !aiSettings.autoSummaryEnabled) return null;

    setAILoading(true);
    try {
      const content = await webcontainer.readFile(node.path, 'utf-8');
      if (typeof content !== 'string' || content.length === 0) {
        return '[Empty file]';
      }

      // Generate summary based on file type
      const ext = node.name.split('.').pop()?.toLowerCase() || '';
      let systemPrompt = 'You are a file content analyzer. Provide concise, helpful summaries.';
      let userPrompt = '';

      if (['js', 'ts', 'tsx', 'jsx', 'py', 'java', 'go'].includes(ext)) {
        userPrompt = `Summarize this ${ext} code file in 2-3 sentences. Describe what it does and key features.\n\nCode:\n${content.substring(0, 3000)}`;
      } else if (['md', 'txt', 'doc'].includes(ext)) {
        userPrompt = `Summarize this document in 2-3 sentences. Extract key points.\n\nContent:\n${content.substring(0, 3000)}`;
      } else if (['json', 'yaml', 'yml'].includes(ext)) {
        userPrompt = `Describe the structure and purpose of this configuration file in 2-3 sentences.\n\nContent:\n${content.substring(0, 2000)}`;
      } else {
        userPrompt = `Summarize this file content in 2-3 sentences.\n\nContent:\n${content.substring(0, 2000)}`;
      }

      const response = await aiService.chat(
        [{ role: 'user', content: userPrompt }],
        { systemPrompt, temperature: 0.5, maxTokens: 150 }
      );

      node.aiSummary = response.content;
      return response.content;
    } catch (error) {
      console.error('Error generating summary:', error);
      return '[Summary generation failed]';
    } finally {
      setAILoading(false);
    }
  }, [aiSettings.autoSummaryEnabled, aiService]);

  // Preview file with optional AI summary
  const previewFile = useCallback(async (node: FileNode) => {
    if (node.type === 'directory') return;

    try {
      const content = await webcontainer.readFile(node.path, 'utf-8');
      setPreviewContent(typeof content === 'string' ? content : '[Binary file]');

      // Auto-generate summary if enabled and not cached
      if (aiSettings.autoSummaryEnabled && !node.aiSummary && typeof content === 'string') {
        generateFileSummary(node);
      }
    } catch (err) {
      setPreviewContent(`Error loading file: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  }, [aiSettings.autoSummaryEnabled, generateFileSummary]);

  // Handle file selection
  const handleSelectFile = useCallback((path: string) => {
    setSelectedPath(path);
    const node = currentDirContents.find((n) => n.path === path);
    if (node) {
      if (node.type === 'directory') {
        navigateToPath(path);
      } else {
        previewFile(node);
      }
    }
  }, [currentDirContents, navigateToPath, previewFile]);

  // Toggle sort
  const toggleSort = useCallback((field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  }, [sortField, sortOrder]);

  // AI Functions

  // AI Semantic Search - Search files by meaning, not just filename
  const handleAISearch = useCallback(async () => {
    if (!searchQuery.trim() || !aiSettings.semanticSearchEnabled) return;

    setAILoading(true);
    const results = new Map<string, number>();

    try {
      // Recursively search through files
      const searchFiles = async (node: FileNode) => {
        if (node.type === 'file') {
          try {
            // Read file content
            const content = await webcontainer.readFile(node.path, 'utf-8');
            if (typeof content === 'string' && content.length > 0) {
              // Use AI to determine relevance
              const prompt = `Rate the relevance of this file content to the search query "${searchQuery}" on a scale of 0.0 to 1.0.

File: ${node.name}
Content: ${content.substring(0, 2000)}

Respond with only a number between 0.0 and 1.0, where 1.0 is highly relevant and 0.0 is not relevant.`;

              const response = await aiService.complete(prompt, {
                temperature: 0.3,
                maxTokens: 10,
              });

              const relevance = parseFloat(response.content.trim());
              if (!isNaN(relevance) && relevance > 0.3) {
                results.set(node.path, relevance);
                // Update node with relevance
                node.aiRelevance = relevance;
              }
            }
          } catch (err) {
            console.error(`Error reading file ${node.path}:`, err);
          }
        } else if (node.children) {
          // Recursively search directories
          for (const child of node.children) {
            await searchFiles(child);
          }
        }
      };

      if (rootNode) {
        await searchFiles(rootNode);
      }

      setSemanticSearchResults(results);

      if (results.size === 0) {
        alert(`No semantically relevant files found for "${searchQuery}"`);
      } else {
        alert(`Found ${results.size} relevant file(s)! Files are now sorted by relevance.`);
      }
    } catch (error) {
      console.error('AI search error:', error);
      alert('AI search failed. Please check your API keys in Settings.');
    } finally {
      setAILoading(false);
    }
  }, [searchQuery, aiSettings.semanticSearchEnabled, rootNode, aiService]);

  // Advanced Features

  // Detect Duplicate Files - Find files with identical or similar content
  const detectDuplicates = useCallback(async () => {
    if (!rootNode) return;

    setAILoading(true);
    setShowDuplicatesPanel(true);

    try {
      const fileHashes = new Map<string, FileNode[]>();

      // Recursive function to collect all files
      const collectFiles = async (node: FileNode): Promise<FileNode[]> => {
        if (node.type === 'file') {
          return [node];
        }
        if (node.children) {
          const allFiles: FileNode[] = [];
          for (const child of node.children) {
            const files = await collectFiles(child);
            allFiles.push(...files);
          }
          return allFiles;
        }
        return [];
      };

      const allFiles = await collectFiles(rootNode);

      // Hash file contents
      for (const file of allFiles) {
        try {
          const content = await webcontainer.readFile(file.path, 'utf-8');
          if (typeof content === 'string') {
            // Simple hash: use content length + first 100 chars
            const hash = `${content.length}-${content.substring(0, 100)}`;
            if (!fileHashes.has(hash)) {
              fileHashes.set(hash, []);
            }
            fileHashes.get(hash)!.push(file);
          }
        } catch (error) {
          console.error(`Error reading file ${file.path}:`, error);
        }
      }

      // Find duplicate groups (more than 1 file with same hash)
      const duplicates: FileNode[][] = [];
      fileHashes.forEach((files) => {
        if (files.length > 1) {
          duplicates.push(files);
        }
      });

      setDuplicateGroups(duplicates);

      if (duplicates.length === 0) {
        alert('No duplicate files found!');
      } else {
        alert(`Found ${duplicates.length} groups of duplicate files!`);
      }
    } catch (error) {
      console.error('Duplicate detection failed:', error);
      alert('Failed to detect duplicates');
    } finally {
      setAILoading(false);
    }
  }, [rootNode]);

  // Analyze File Relationships - Find imports/requires between files
  const analyzeRelationships = useCallback(async () => {
    if (!rootNode) return;

    setAILoading(true);
    setShowRelationshipsPanel(true);

    try {
      const fileRelationships: Record<string, string[]> = {};

      // Recursive function to collect all files
      const collectFiles = async (node: FileNode): Promise<FileNode[]> => {
        if (node.type === 'file') {
          return [node];
        }
        if (node.children) {
          const allFiles: FileNode[] = [];
          for (const child of node.children) {
            const files = await collectFiles(child);
            allFiles.push(...files);
          }
          return allFiles;
        }
        return [];
      };

      const allFiles = await collectFiles(rootNode);

      // Analyze each file for imports/requires
      for (const file of allFiles) {
        const ext = file.name.split('.').pop()?.toLowerCase();
        if (['js', 'ts', 'tsx', 'jsx', 'py'].includes(ext || '')) {
          try {
            const content = await webcontainer.readFile(file.path, 'utf-8');
            if (typeof content === 'string') {
              const imports: string[] = [];

              // Find ES6 imports
              const es6ImportMatches = Array.from(content.matchAll(/import\s+.*\s+from\s+['"](.+)['"]/g));
              for (const match of es6ImportMatches) {
                imports.push(match[1]);
              }

              // Find require statements
              const requireMatches = Array.from(content.matchAll(/require\(['"](.+)['"]\)/g));
              for (const match of requireMatches) {
                imports.push(match[1]);
              }

              // Find Python imports
              const pythonImportMatches = Array.from(content.matchAll(/(?:from|import)\s+([\w.]+)/g));
              for (const match of pythonImportMatches) {
                imports.push(match[1]);
              }

              if (imports.length > 0) {
                fileRelationships[file.path] = imports;
              }
            }
          } catch (error) {
            console.error(`Error reading file ${file.path}:`, error);
          }
        }
      }

      setRelationships(fileRelationships);

      const totalRelationships = Object.values(fileRelationships).reduce(
        (sum, imports) => sum + imports.length,
        0
      );

      if (totalRelationships === 0) {
        alert('No import relationships found!');
      } else {
        alert(`Found ${totalRelationships} import relationships across ${Object.keys(fileRelationships).length} files!`);
      }
    } catch (error) {
      console.error('Relationship analysis failed:', error);
      alert('Failed to analyze relationships');
    } finally {
      setAILoading(false);
    }
  }, [rootNode]);

  // Bulk Operations
  const toggleFileSelection = useCallback((path: string) => {
    setSelectedFiles((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(path)) {
        newSet.delete(path);
      } else {
        newSet.add(path);
      }
      return newSet;
    });
  }, []);

  const selectAll = useCallback(() => {
    const allPaths = displayedFiles.map((f) => f.path);
    setSelectedFiles(new Set(allPaths));
    setShowBulkActions(true);
  }, [displayedFiles]);

  const deselectAll = useCallback(() => {
    setSelectedFiles(new Set());
    setShowBulkActions(false);
  }, []);

  const bulkDelete = useCallback(async () => {
    if (selectedFiles.size === 0) return;

    if (!confirm(`Delete ${selectedFiles.size} selected files?`)) return;

    try {
      const pathsArray = Array.from(selectedFiles);
      for (const path of pathsArray) {
        const node = displayedFiles.find((f) => f.path === path);
        if (node) {
          await webcontainer.rm(path, { recursive: node.type === 'directory' });
        }
      }
      await loadFileSystem();
      deselectAll();
    } catch (error) {
      alert('Bulk delete failed');
    }
  }, [selectedFiles, displayedFiles, loadFileSystem, deselectAll]);

  const bulkMove = useCallback(async () => {
    if (selectedFiles.size === 0) return;

    const targetFolder = prompt('Enter target folder path:');
    if (!targetFolder) return;

    try {
      // Ensure target folder exists
      await webcontainer.mkdir(targetFolder, { recursive: true });

      const pathsArray = Array.from(selectedFiles);
      for (const path of pathsArray) {
        const fileName = path.split('/').pop();
        const newPath = `${targetFolder}/${fileName}`;

        const content = await webcontainer.readFile(path, 'utf-8');
        await webcontainer.writeFile(newPath, content as string);
        await webcontainer.rm(path);
      }

      await loadFileSystem();
      deselectAll();
      alert(`Moved ${selectedFiles.size} files to ${targetFolder}`);
    } catch (error) {
      alert('Bulk move failed');
    }
  }, [selectedFiles, loadFileSystem, deselectAll]);

  // Advanced Search with Regex
  const searchWithRegex = useCallback(async () => {
    const pattern = prompt('Enter regex pattern (e.g., /\\.(js|ts)$/ for JS/TS files):');
    if (!pattern) return;

    try {
      const regex = new RegExp(pattern.replace(/^\/|\/$/g, ''));
      const matches: FileNode[] = [];

      const searchNode = (node: FileNode) => {
        if (regex.test(node.name) || regex.test(node.path)) {
          matches.push(node);
        }
        if (node.children) {
          node.children.forEach(searchNode);
        }
      };

      if (rootNode) {
        searchNode(rootNode);
      }

      if (matches.length === 0) {
        alert('No files match the pattern');
      } else {
        alert(`Found ${matches.length} matching files`);
        // You could update the display to show only matches
        setSearchQuery(pattern);
      }
    } catch (error) {
      alert('Invalid regex pattern');
    }
  }, [rootNode]);

  // AI Organization Suggestions - Suggest better file structure
  const generateOrganizationSuggestions = useCallback(async () => {
    if (!rootNode || !aiSettings.smartSuggestionsEnabled) return;

    setAILoading(true);
    setShowAIPanel(true);

    try {
      // Build file structure description
      const buildStructure = (node: FileNode, level = 0): string => {
        const indent = '  '.repeat(level);
        let result = `${indent}- ${node.name} (${node.type})\n`;
        if (node.children) {
          for (const child of node.children) {
            result += buildStructure(child, level + 1);
          }
        }
        return result;
      };

      const structure = buildStructure(rootNode);
      const fileCount = currentDirContents.length;

      const prompt = `Analyze this file structure and suggest improvements. Provide 3-5 specific, actionable suggestions.

Current structure:
${structure}

Current directory: ${currentPath}
Files in view: ${fileCount}

Suggest:
1. Which files should be grouped together into folders
2. Files that should be renamed for clarity
3. Possible duplicate or temporary files to delete
4. Better folder organization

Respond with JSON: {"suggestions": [{"type": "group|rename|delete|move", "files": ["file1", "file2"], "suggestion": "what to do", "reason": "why"}]}`;

      const response = await aiService.chat(
        [{ role: 'user', content: prompt }],
        {
          systemPrompt: 'You are an expert at file organization and project structure.',
          temperature: 0.7,
          maxTokens: 800,
          responseFormat: 'json_object',
        }
      );

      const parsed = JSON.parse(response.content);
      setAISuggestions(parsed.suggestions || []);
    } catch (error) {
      console.error('Error generating suggestions:', error);
      alert('Failed to generate suggestions. Please check your API keys.');
    } finally {
      setAILoading(false);
    }
  }, [rootNode, currentPath, currentDirContents, aiSettings.smartSuggestionsEnabled, aiService]);

  // AI Smart Rename - Suggest better filename based on content
  const suggestSmartRename = useCallback(async (node: FileNode) => {
    if (node.type === 'directory') return;

    setAILoading(true);
    try {
      const content = await webcontainer.readFile(node.path, 'utf-8');
      if (typeof content !== 'string' || content.length === 0) {
        alert('Cannot analyze empty file');
        return;
      }

      const ext = node.name.split('.').pop();
      const prompt = `Based on this file's content, suggest a better, more descriptive filename. Keep the extension .${ext}.

Current name: ${node.name}
Content preview: ${content.substring(0, 1500)}

Respond with just the suggested filename, nothing else.`;

      const response = await aiService.complete(prompt, {
        temperature: 0.7,
        maxTokens: 50,
      });

      const suggestedName = response.content.trim().replace(/['"]/g, '');

      if (confirm(`Rename "${node.name}" to "${suggestedName}"?`)) {
        await renameItem({ ...node, name: suggestedName });
      }
    } catch (error) {
      console.error('Error suggesting rename:', error);
      alert('Failed to generate name suggestion');
    } finally {
      setAILoading(false);
    }
  }, [aiService, renameItem]);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-slate-600">
        <div className="text-center">
          <Loader2 size={48} className="animate-spin mx-auto mb-4 text-emerald-500" />
          <div className="text-lg font-semibold mb-2">Loading WebContainer File System</div>
          <div className="text-sm text-slate-500">Initializing virtual file system...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full items-center justify-center text-slate-600">
        <div className="max-w-md text-center">
          <div className="text-rose-500 mb-4">Error loading file system</div>
          <div className="text-sm text-slate-500 mb-4">{error}</div>
          <button
            onClick={loadFileSystem}
            className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-400"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full">
      {/* Sidebar - Tree View */}
      <aside className="w-64 flex-shrink-0 border-r border-black/10 bg-black/5 text-slate-800">
        <div className="border-b border-black/10 px-4 py-3 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            File Tree
          </h2>
          <button
            onClick={loadFileSystem}
            className="p-1 rounded hover:bg-black/5"
            title="Refresh"
          >
            <RefreshCw size={14} className="text-slate-500" />
          </button>
        </div>
        <div className="overflow-y-auto" style={{ height: 'calc(100% - 48px)' }}>
          {rootNode && (
            <TreeNode
              node={rootNode}
              level={0}
              expandedDirs={expandedDirs}
              selectedPath={selectedPath}
              onToggle={(path) => {
                const newExpanded = new Set(expandedDirs);
                if (newExpanded.has(path)) {
                  newExpanded.delete(path);
                } else {
                  newExpanded.add(path);
                }
                setExpandedDirs(newExpanded);
              }}
              onSelect={handleSelectFile}
              onContextMenu={(e, node) => {
                e.preventDefault();
                setContextMenu({ x: e.clientX, y: e.clientY, node });
              }}
            />
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col">
        {/* Toolbar */}
        <div className="flex items-center gap-2 border-b border-black/10 bg-black/5 px-4 py-2">
          {/* Navigation */}
          <div className="flex items-center gap-1">
            <button
              onClick={goBack}
              disabled={historyIndex === 0}
              className="rounded p-1 hover:bg-black/5 disabled:opacity-30"
              title="Back"
            >
              <ArrowLeft size={18} />
            </button>
            <button
              onClick={goForward}
              disabled={historyIndex === pathHistory.length - 1}
              className="rounded p-1 hover:bg-black/5 disabled:opacity-30"
              title="Forward"
            >
              <ArrowRight size={18} />
            </button>
            <button
              onClick={() => navigateToPath('/')}
              className="rounded p-1 hover:bg-black/5"
              title="Home"
            >
              <Home size={18} />
            </button>
          </div>

          {/* Breadcrumb */}
          <div className="flex flex-1 items-center gap-1 text-sm">
            {pathSegments.map((segment, idx) => (
              <div key={segment.path} className="flex items-center gap-1">
                {idx > 0 && <ChevronRight size={14} className="text-slate-400" />}
                <button
                  onClick={() => navigateToPath(segment.path)}
                  className="rounded px-2 py-1 hover:bg-black/5"
                >
                  {segment.name}
                </button>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1">
            <button
              onClick={createFolder}
              className="rounded p-1.5 hover:bg-black/5"
              title="New Folder"
            >
              <FolderPlus size={18} />
            </button>
            <button
              onClick={createFile}
              className="rounded p-1.5 hover:bg-black/5"
              title="New File"
            >
              <Plus size={18} />
            </button>
            {clipboard && (
              <button
                onClick={pasteItem}
                className="rounded bg-emerald-500/10 p-1.5 text-emerald-600 hover:bg-emerald-500/20"
                title="Paste"
              >
                <Copy size={18} />
              </button>
            )}
            <div className="ml-2 h-6 w-px bg-black/10" />
            <button
              onClick={generateOrganizationSuggestions}
              disabled={aiLoading}
              className="flex items-center gap-1.5 rounded bg-emerald-500/10 px-2 py-1.5 text-sm font-medium text-emerald-600 hover:bg-emerald-500/20 disabled:opacity-50"
              title="AI Organization Suggestions"
            >
              <Lightbulb size={16} />
              <span className="hidden md:inline">AI Organize</span>
            </button>
            <button
              onClick={() => setShowSettingsPanel(!showSettingsPanel)}
              className="rounded p-1.5 hover:bg-black/5"
              title="AI Settings"
            >
              <Settings size={18} />
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="border-b border-black/10 bg-white/50 px-4 py-3">
          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    // Clear semantic results when query changes
                    if (!e.target.value.trim()) {
                      setSemanticSearchResults(new Map());
                    }
                  }}
                  placeholder={aiSettings.semanticSearchEnabled ? "Search by meaning..." : "Search files..."}
                  className="w-full rounded-lg border border-black/10 bg-white py-2 pl-10 pr-4 text-sm focus:border-emerald-400 focus:outline-none"
                />
              </div>
              {aiSettings.semanticSearchEnabled && (
                <button
                  onClick={handleAISearch}
                  disabled={!searchQuery.trim() || aiLoading}
                  className="flex items-center gap-2 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-600 hover:bg-emerald-500/20 disabled:opacity-50"
                >
                  {aiLoading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                  AI Search
                </button>
              )}
            </div>
            <div className="flex items-center gap-4 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={aiSettings.semanticSearchEnabled}
                  onChange={(e) => {
                    setAISettings({ ...aiSettings, semanticSearchEnabled: e.target.checked });
                    if (!e.target.checked) {
                      setSemanticSearchResults(new Map());
                    }
                  }}
                  className="rounded border-slate-300"
                />
                <FileSearch size={14} className="text-slate-500" />
                <span className="text-slate-600">Semantic Search</span>
              </label>
              {semanticSearchResults.size > 0 && (
                <span className="flex items-center gap-1 text-emerald-600">
                  <CheckCircle size={14} />
                  {semanticSearchResults.size} relevant files found
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* File List */}
          <div className="flex-1 overflow-y-auto">
            {/* Sort Header */}
            <div className="sticky top-0 z-10 flex items-center border-b border-black/10 bg-white/80 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500 backdrop-blur">
              <button
                onClick={() => toggleSort('name')}
                className="flex flex-1 items-center gap-1 hover:text-slate-700"
              >
                Name {sortField === 'name' && (sortOrder === 'asc' ? '↑' : '↓')}
              </button>
              <button
                onClick={() => toggleSort('date')}
                className="w-32 text-left hover:text-slate-700"
              >
                Modified {sortField === 'date' && (sortOrder === 'asc' ? '↑' : '↓')}
              </button>
              <button
                onClick={() => toggleSort('size')}
                className="w-24 text-left hover:text-slate-700"
              >
                Size {sortField === 'size' && (sortOrder === 'asc' ? '↑' : '↓')}
              </button>
              <button
                onClick={() => toggleSort('type')}
                className="w-24 text-left hover:text-slate-700"
              >
                Type {sortField === 'type' && (sortOrder === 'asc' ? '↑' : '↓')}
              </button>
            </div>

            {/* File Rows */}
            <div className="px-4 py-2">
              {displayedFiles.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-400">
                  {searchQuery ? 'No files match your search' : 'This folder is empty'}
                </div>
              ) : (
                displayedFiles.map((file) => (
                  <button
                    key={file.path}
                    onClick={() => handleSelectFile(file.path)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setContextMenu({ x: e.clientX, y: e.clientY, node: file });
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition hover:bg-black/5 ${
                      selectedPath === file.path ? 'bg-emerald-500/10' : ''
                    }`}
                  >
                    <div className="flex flex-1 items-center gap-2">
                      {file.type === 'directory' ? (
                        <Folder size={18} className="flex-shrink-0 text-amber-500" />
                      ) : (
                        getFileIcon(file.name, 18)
                      )}
                      <span className="truncate">{file.name}</span>
                      {semanticSearchResults.has(file.path) && (
                        <span className="flex items-center gap-1 text-xs font-medium text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                          <Sparkles size={10} />
                          {Math.round((semanticSearchResults.get(file.path) || 0) * 100)}%
                        </span>
                      )}
                      {file.aiTags && file.aiTags.length > 0 && (
                        <span className="flex items-center gap-1 text-xs text-slate-400">
                          <Tag size={10} />
                          {file.aiTags[0]}
                        </span>
                      )}
                    </div>
                    <div className="w-32 text-slate-500">
                      {file.modified ? new Date(file.modified).toLocaleDateString() : '-'}
                    </div>
                    <div className="w-24 text-slate-500">
                      {file.size ? `${(file.size / 1024).toFixed(1)} KB` : '-'}
                    </div>
                    <div className="w-24 text-slate-500">
                      {file.type === 'directory' ? 'Folder' : file.name.split('.').pop()?.toUpperCase() || 'File'}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Preview Panel */}
          <aside className="w-80 flex-shrink-0 border-l border-black/10 bg-black/5">
            <div className="border-b border-black/10 px-4 py-3">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Preview
              </h2>
            </div>
            <div className="overflow-y-auto p-4" style={{ height: 'calc(100% - 48px)' }}>
              {selectedPath && previewContent ? (
                <div className="space-y-4">
                  <div className="flex items-start gap-2">
                    {getFileIcon(selectedPath.split('/').pop() || '', 20)}
                    <div className="flex-1">
                      <div className="text-sm font-semibold text-slate-900">
                        {selectedPath.split('/').pop()}
                      </div>
                      <div className="text-xs text-slate-500">{selectedPath}</div>
                    </div>
                  </div>

                  {/* AI Summary Section */}
                  {aiSettings.autoSummaryEnabled && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
                      <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-emerald-700">
                        <Sparkles size={14} />
                        AI Summary
                      </div>
                      <div className="text-xs text-slate-600 leading-relaxed">
                        {(() => {
                          const node = displayedFiles.find(f => f.path === selectedPath);
                          if (node?.aiSummary) {
                            return node.aiSummary;
                          }
                          if (aiLoading) {
                            return (
                              <div className="flex items-center gap-2 text-slate-400">
                                <Loader2 size={12} className="animate-spin" />
                                Generating summary...
                              </div>
                            );
                          }
                          return 'Summary will appear here...';
                        })()}
                      </div>
                    </div>
                  )}

                  {/* File Content */}
                  <div>
                    <div className="mb-2 text-xs font-semibold text-slate-500">Content</div>
                    <pre className="rounded-lg border border-black/10 bg-white p-3 text-xs text-slate-700 overflow-x-auto max-h-96">
                      {previewContent.length > 5000
                        ? previewContent.substring(0, 5000) + '\n\n... (truncated)'
                        : previewContent}
                    </pre>
                  </div>
                </div>
              ) : (
                <div className="text-center text-sm text-slate-400">
                  Select a file to preview
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* AI Suggestions Panel */}
      {showAIPanel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-lg border border-black/10 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/10 px-6 py-4">
              <div className="flex items-center gap-2">
                <Lightbulb size={20} className="text-emerald-600" />
                <h2 className="text-lg font-semibold text-slate-900">AI Organization Suggestions</h2>
              </div>
              <button onClick={() => setShowAIPanel(false)} className="rounded p-1 hover:bg-black/5">
                <X size={20} />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto p-6">
              {aiLoading ? (
                <div className="flex flex-col items-center justify-center py-12 text-slate-500">
                  <Loader2 size={32} className="mb-4 animate-spin text-emerald-500" />
                  <div>Analyzing file structure...</div>
                </div>
              ) : aiSuggestions.length === 0 ? (
                <div className="py-12 text-center text-slate-400">
                  No suggestions yet. Click &quot;AI Organize&quot; to generate suggestions.
                </div>
              ) : (
                <div className="space-y-4">
                  {aiSuggestions.map((suggestion, idx) => (
                    <div key={idx} className="rounded-lg border border-black/10 bg-white p-4 hover:border-emerald-300">
                      <div className="mb-2 flex items-start gap-3">
                        <div className="flex-shrink-0 rounded-full bg-emerald-100 p-2">
                          {suggestion.type === 'group' && <FolderPlus size={16} className="text-emerald-600" />}
                          {suggestion.type === 'rename' && <Edit2 size={16} className="text-emerald-600" />}
                          {suggestion.type === 'delete' && <Trash2 size={16} className="text-rose-600" />}
                          {suggestion.type === 'move' && <Copy size={16} className="text-emerald-600" />}
                        </div>
                        <div className="flex-1">
                          <div className="mb-1 text-sm font-semibold text-slate-900">{suggestion.suggestion}</div>
                          <div className="mb-2 text-xs text-slate-500">{suggestion.reason}</div>
                          <div className="flex flex-wrap gap-1">
                            {suggestion.files.map((file, i) => (
                              <span key={i} className="rounded bg-slate-100 px-2 py-1 text-xs text-slate-600">
                                {file}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="border-t border-black/10 px-6 py-4">
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setShowAIPanel(false)}
                  className="rounded-lg border border-black/10 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-black/5"
                >
                  Close
                </button>
                {aiSuggestions.length > 0 && (
                  <button
                    onClick={generateOrganizationSuggestions}
                    disabled={aiLoading}
                    className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-400 disabled:opacity-50"
                  >
                    Regenerate
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AI Settings Panel */}
      {showSettingsPanel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-lg border border-black/10 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/10 px-6 py-4">
              <div className="flex items-center gap-2">
                <Settings size={20} className="text-emerald-600" />
                <h2 className="text-lg font-semibold text-slate-900">AI Settings</h2>
              </div>
              <button onClick={() => setShowSettingsPanel(false)} className="rounded p-1 hover:bg-black/5">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <label className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-slate-700">Semantic Search</div>
                  <div className="text-xs text-slate-500">Search files by meaning, not just filename</div>
                </div>
                <input
                  type="checkbox"
                  checked={aiSettings.semanticSearchEnabled}
                  onChange={(e) => setAISettings({ ...aiSettings, semanticSearchEnabled: e.target.checked })}
                  className="h-5 w-5 rounded border-slate-300"
                />
              </label>

              <label className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-slate-700">Auto Summary</div>
                  <div className="text-xs text-slate-500">Automatically generate file summaries</div>
                </div>
                <input
                  type="checkbox"
                  checked={aiSettings.autoSummaryEnabled}
                  onChange={(e) => setAISettings({ ...aiSettings, autoSummaryEnabled: e.target.checked })}
                  className="h-5 w-5 rounded border-slate-300"
                />
              </label>

              <label className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-slate-700">Auto Tagging</div>
                  <div className="text-xs text-slate-500">Generate tags for files automatically</div>
                </div>
                <input
                  type="checkbox"
                  checked={aiSettings.autoTaggingEnabled}
                  onChange={(e) => setAISettings({ ...aiSettings, autoTaggingEnabled: e.target.checked })}
                  className="h-5 w-5 rounded border-slate-300"
                />
              </label>

              <label className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-slate-700">Smart Suggestions</div>
                  <div className="text-xs text-slate-500">Get AI-powered organization suggestions</div>
                </div>
                <input
                  type="checkbox"
                  checked={aiSettings.smartSuggestionsEnabled}
                  onChange={(e) => setAISettings({ ...aiSettings, smartSuggestionsEnabled: e.target.checked })}
                  className="h-5 w-5 rounded border-slate-300"
                />
              </label>

              <label className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-slate-700">Cache Results</div>
                  <div className="text-xs text-slate-500">Save AI results for faster access</div>
                </div>
                <input
                  type="checkbox"
                  checked={aiSettings.cacheResults}
                  onChange={(e) => setAISettings({ ...aiSettings, cacheResults: e.target.checked })}
                  className="h-5 w-5 rounded border-slate-300"
                />
              </label>

              <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-700">
                <strong>Note:</strong> AI features require API keys to be configured in Settings app. Make sure your OpenAI, Anthropic, or OpenRouter API key is set up.
              </div>
            </div>
            <div className="border-t border-black/10 px-6 py-4">
              <button
                onClick={() => setShowSettingsPanel(false)}
                className="w-full rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-400"
              >
                Save Settings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Context Menu */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={[
            {
              label: 'Rename',
              icon: <Edit2 size={14} />,
              onClick: () => renameItem(contextMenu.node),
            },
            ...(contextMenu.node.type === 'file' ? [{
              label: 'AI Smart Rename',
              icon: <Sparkles size={14} />,
              onClick: () => suggestSmartRename(contextMenu.node),
            }] : []),
            {
              label: 'Copy',
              icon: <Copy size={14} />,
              onClick: () => copyItem(contextMenu.node),
            },
            {
              label: 'Delete',
              icon: <Trash2 size={14} />,
              onClick: () => deleteItem(contextMenu.node),
              danger: true,
            },
          ]}
          onClose={() => setContextMenu(null)}
        />
      )}
    </div>
  );
}
