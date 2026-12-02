import React, { useState, useEffect } from 'react';
import {
  FileImage,
  Layers,
  Scissors,
  ArrowUpDown,
  Minimize2,
  Image as ImageIcon,
  RotateCw,
  Hash,
  Stamp,
  Crop,
  PenTool,
  Lock,
  Search,
  ShieldCheck,
  Zap,
  HardDrive,
  Clock,
  Trash2,
  ArrowRight,
  ExternalLink,
  LayoutTemplate,
} from 'lucide-react';
import type { ToolDef, ToolId, ToolCategory, RecentProject } from '../types';
import { getRecentProjects, deleteRecentProject } from '../utils/storage';
import { formatBytes } from '../utils/imageEngine';

export const TOOLS: ToolDef[] = [
  {
    id: 'linkedin-carousel',
    name: 'LinkedIn Carousel',
    category: 'edit',
    description: 'All-in-one carousel studio: mix PDFs and images, organize, crop, paste screenshots, and export.',
    badge: 'Studio',
    iconColor: '#E5322D',
    bgColor: 'bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400',
  },
  {
    id: 'image-to-pdf',
    name: 'Image to PDF',
    category: 'convert',
    description: 'Convert JPG, PNG, WEBP, GIF, and camera photos into clean PDFs.',
    badge: 'Popular',
    iconColor: '#E5322D',
    bgColor: 'bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400',
  },
  {
    id: 'merge-pdf',
    name: 'Merge PDF',
    category: 'organize',
    description: 'Combine multiple PDFs into a single document in any custom order.',
    badge: 'Fast',
    iconColor: '#EF4444',
    bgColor: 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400',
  },
  {
    id: 'split-pdf',
    name: 'Split PDF',
    category: 'organize',
    description: 'Extract selected pages, page ranges, or separate into chunks.',
    iconColor: '#F97316',
    bgColor: 'bg-orange-50 text-orange-600 dark:bg-orange-950/40 dark:text-orange-400',
  },
  {
    id: 'organize-pdf',
    name: 'Organize Pages',
    category: 'organize',
    description: 'Sort, drag-and-drop, delete, rotate, and insert blank pages.',
    badge: 'Interactive',
    iconColor: '#3B82F6',
    bgColor: 'bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400',
  },
  {
    id: 'compress-pdf',
    name: 'Compress PDF',
    category: 'optimize',
    description: 'Shrink file size locally with Extreme, Recommended, or Low presets.',
    iconColor: '#10B981',
    bgColor: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400',
  },
  {
    id: 'pdf-to-images',
    name: 'PDF to Images',
    category: 'convert',
    description: 'Render every PDF page into high-resolution JPG or PNG pictures.',
    iconColor: '#8B5CF6',
    bgColor: 'bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400',
  },
  {
    id: 'rotate-pdf',
    name: 'Rotate PDF',
    category: 'edit',
    description: 'Permanently rotate pages 90°, 180°, or 270° clockwise or counterclockwise.',
    iconColor: '#EC4899',
    bgColor: 'bg-pink-50 text-pink-600 dark:bg-pink-950/40 dark:text-pink-400',
  },
  {
    id: 'page-numbers',
    name: 'Add Page Numbers',
    category: 'edit',
    description: 'Insert customizable numbers, positions, and page counts.',
    iconColor: '#6366F1',
    bgColor: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400',
  },
  {
    id: 'watermark',
    name: 'Add Watermark',
    category: 'edit',
    description: 'Stamp diagonal text marks or transparent image logos over pages.',
    iconColor: '#14B8A6',
    bgColor: 'bg-teal-50 text-teal-600 dark:bg-teal-950/40 dark:text-teal-400',
  },
  {
    id: 'crop-pdf',
    name: 'Crop Pages',
    category: 'edit',
    description: 'Trim margins and crop PDF page dimensions with real-time visual frames.',
    iconColor: '#F59E0B',
    bgColor: 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400',
  },
  {
    id: 'sign-pdf',
    name: 'Sign PDF',
    category: 'edit',
    description: 'Draw, type cursive, or upload your signature and stamp onto any page.',
    badge: 'Touch-Friendly',
    iconColor: '#06B6D4',
    bgColor: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-950/40 dark:text-cyan-400',
  },
  {
    id: 'protect-pdf',
    name: 'Protect PDF',
    category: 'security',
    description: 'Set password policies and local document restriction permissions.',
    iconColor: '#64748B',
    bgColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
];

const CATEGORIES: { id: ToolCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All Tools' },
  { id: 'convert', label: 'Convert' },
  { id: 'organize', label: 'Organize' },
  { id: 'edit', label: 'Edit' },
  { id: 'optimize', label: 'Optimize' },
  { id: 'security', label: 'Security' },
];

export const HomePage: React.FC<{
  onSelectTool: (id: ToolId) => void;
  onOpenPrivacy: () => void;
}> = ({ onSelectTool, onOpenPrivacy }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ToolCategory | 'all'>('all');
  const [recentProjects, setRecentProjects] = useState<RecentProject[]>([]);

  useEffect(() => {
    (async () => {
      const recents = await getRecentProjects();
      setRecentProjects(recents);
    })();
  }, []);

  const handleDeleteRecent = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    await deleteRecentProject(id);
    setRecentProjects((prev) => prev.filter((p) => p.id !== id));
  };

  const filteredTools = TOOLS.filter((tool) => {
    const matchesCat = selectedCategory === 'all' || tool.category === selectedCategory;
    const matchesSearch =
      tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tool.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const getToolIcon = (id: ToolId) => {
    switch (id) {
      case 'linkedin-carousel':
        return <LayoutTemplate className="h-6 w-6" />;
      case 'image-to-pdf':
        return <FileImage className="h-6 w-6" />;
      case 'merge-pdf':
        return <Layers className="h-6 w-6" />;
      case 'split-pdf':
        return <Scissors className="h-6 w-6" />;
      case 'organize-pdf':
        return <ArrowUpDown className="h-6 w-6" />;
      case 'compress-pdf':
        return <Minimize2 className="h-6 w-6" />;
      case 'pdf-to-images':
        return <ImageIcon className="h-6 w-6" />;
      case 'rotate-pdf':
        return <RotateCw className="h-6 w-6" />;
      case 'page-numbers':
        return <Hash className="h-6 w-6" />;
      case 'watermark':
        return <Stamp className="h-6 w-6" />;
      case 'crop-pdf':
        return <Crop className="h-6 w-6" />;
      case 'sign-pdf':
        return <PenTool className="h-6 w-6" />;
      case 'protect-pdf':
        return <Lock className="h-6 w-6" />;
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      {/* Hero Section */}
      <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14">
        <div className="inline-flex items-center gap-2 font-mono-label text-[#047857] dark:text-emerald-400 mb-4">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>[ 100% IN-BROWSER PRIVACY · ZERO SERVER UPLOADS ]</span>
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-[-0.04em] text-[var(--ink)] leading-[1.02]">
          Every tool you need to work with PDFs{' '}
          <span className="text-[var(--accent)]">100% Privately.</span>
        </h1>

        <p className="mt-4 text-sm sm:text-base text-[var(--ink-muted)] max-w-2xl mx-auto leading-relaxed">
          Convert, merge, split, compress, organize, watermark, and sign PDF documents directly in your browser. Your files never leave your device.
        </p>

        {/* Search Bar */}
        <div className="mt-8 relative max-w-lg mx-auto">
          <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-[var(--ink-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search all 13 PDF tools (e.g., LinkedIn Carousel, Merge, Compress...)"
            className="w-full rounded-[4px] border-[1.5px] border-[var(--ink)] bg-[var(--surface)] py-3 pl-10 pr-14 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none transition"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-3 font-mono-label text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              Clear
            </button>
          )}
        </div>

        {/* Category Filter Bar */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`rounded-[4px] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider transition ${
                selectedCategory === cat.id
                  ? 'bg-[var(--ink)] text-[var(--bg)] border border-[var(--ink)]'
                  : 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--ink-faint)] hover:border-[var(--ink)]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Recent Projects Row if any exist */}
      {recentProjects.length > 0 && searchQuery === '' && selectedCategory === 'all' && (
        <div className="mb-10 rounded-[4px] border border-[var(--ink)] bg-[var(--surface)] p-5">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--ink-faint)]">
            <h3 className="font-mono-label font-bold text-[var(--ink)] flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Recent Local Projects</span>
            </h3>
            <span className="font-mono-label text-[var(--ink-muted)]">IndexedDB Local</span>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
            {recentProjects.slice(0, 4).map((proj) => (
              <div
                key={proj.id}
                onClick={() => onSelectTool(proj.toolId)}
                className="group flex items-center justify-between rounded-[4px] border border-[var(--ink-faint)] bg-[var(--bg)] p-3 hover:border-[var(--ink)] cursor-pointer transition"
              >
                <div className="min-w-0 pr-2">
                  <p className="truncate text-xs font-bold text-[var(--ink)] group-hover:text-[var(--accent)] transition">
                    {proj.name}
                  </p>
                  <p className="font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">
                    {proj.itemCount} pages {proj.fileSizeTotal ? `· ${formatBytes(proj.fileSizeTotal)}` : ''}
                  </p>
                </div>
                <button
                  onClick={(e) => handleDeleteRecent(e, proj.id)}
                  title="Remove from history"
                  className="rounded-[4px] p-1 text-[var(--ink-muted)] hover:text-[var(--accent)] transition"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tool Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
        {filteredTools.map((tool) => (
          <button
            key={tool.id}
            onClick={() => onSelectTool(tool.id)}
            className="group relative flex flex-col text-left rounded-[4px] border border-[var(--ink-faint)] bg-[var(--surface)] p-5 hover:border-[var(--ink)] hover:-translate-y-0.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            {/* Top row with icon and mono badge */}
            <div className="flex items-start justify-between">
              <div
                className="flex h-11 w-11 items-center justify-center rounded-[4px] border border-[var(--ink-faint)] bg-[var(--bg)] text-[var(--ink)] group-hover:bg-[var(--ink)] group-hover:text-[var(--bg)] group-hover:border-[var(--ink)] transition-colors"
              >
                {getToolIcon(tool.id)}
              </div>

              {tool.badge && (
                <span className="font-mono-label text-[var(--accent)] font-bold">
                  {tool.badge}
                </span>
              )}
            </div>

            {/* Title & Description */}
            <h3 className="mt-5 font-display text-lg font-extrabold text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
              {tool.name}
            </h3>
            <p className="mt-1.5 text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
              {tool.description}
            </p>

            {/* Bottom action indicator */}
            <div className="mt-auto pt-5 flex items-center font-mono-label font-bold text-[var(--ink)] group-hover:text-[var(--accent)] group-hover:translate-x-0.5 transition-all">
              <span>Open tool</span>
              <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </div>
          </button>
        ))}
      </div>

      {/* Privacy Banner Highlight */}
      <div className="mt-14 rounded-[4px] border-[1.5px] border-[var(--ink)] bg-[var(--surface)] p-6 sm:p-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] border border-[#059669] bg-[#e7f6f2] text-[#047857] dark:bg-emerald-950/50 dark:text-emerald-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-extrabold text-[var(--ink)]">
                Guaranteed Complete Privacy
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-[var(--ink-muted)] max-w-xl leading-relaxed">
                Most PDF converters secretly upload your personal tax forms, invoices, contracts, and IDs to remote cloud servers. PrivatePDF executes 100% inside your local browser memory.
              </p>
            </div>
          </div>

          <button
            onClick={onOpenPrivacy}
            className="shrink-0 inline-flex items-center gap-2 rounded-[4px] border border-[var(--ink)] bg-[var(--ink)] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--bg)] hover:bg-[var(--accent)] hover:border-[var(--accent)] hover:text-white transition"
          >
            <span>Learn How It Works</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
