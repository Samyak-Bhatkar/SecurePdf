import React from 'react';
import { ShieldCheck, Moon, Sun, Settings, ArrowLeft } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import type { ToolId } from '../types';

interface NavbarProps {
  currentTool: ToolId | null;
  onSelectTool: (toolId: ToolId | null) => void;
  onOpenPrivacy: () => void;
  onOpenSettings: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTool,
  onSelectTool,
  onOpenPrivacy,
  onOpenSettings,
  isDarkMode,
  onToggleDarkMode,
}) => {
  return (
    <header className="sticky top-0 z-40 border-b-[1.5px] border-[var(--ink)] bg-[var(--bg)] transition-colors">
      <div className="flex h-16 w-full items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 lg:px-8">
        {/* Left: Editorial Wordmark + Local-Only Engine Pill */}
        <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={() => onSelectTool(null)}
            className="font-display text-sm sm:text-xl md:text-2xl font-extrabold uppercase tracking-[-0.04em] text-[var(--ink)] hover:text-[var(--accent)] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-[4px]"
            aria-label="PrivatePDF Home"
          >
            PRIVATE<span className="text-[var(--accent)]">PDF</span>
          </button>

          <button
            type="button"
            onClick={onOpenPrivacy}
            className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[#059669] bg-[#e7f6f2] px-3 py-1 text-[11px] font-semibold tracking-wide text-[#047857] hover:brightness-95 dark:border-emerald-500/70 dark:bg-emerald-950/50 dark:text-emerald-300 transition whitespace-nowrap shrink-0"
            title="Click for details on client-side security"
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>LOCAL-ONLY ENGINE</span>
          </button>
        </div>

        {/* Right: All Tools + Divider + Theme + Settings */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {currentTool && (
            <>
              <button
                type="button"
                onClick={() => onSelectTool(null)}
                className="inline-flex min-h-[36px] sm:min-h-[38px] items-center gap-1.5 rounded-[4px] border border-[var(--ink)] bg-transparent px-2.5 sm:px-4 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] transition whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                aria-label="Back to all tools"
              >
                <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">All Tools</span>
                <span className="sm:hidden">Tools</span>
              </button>
              <div className="hidden sm:block h-7 w-px bg-[var(--ink-faint)]" />
            </>
          )}

          {!currentTool && (
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="flex md:hidden h-9 w-9 items-center justify-center rounded-[4px] border border-[#059669]/40 bg-[#e7f6f2] text-[#047857] dark:bg-emerald-950/50 dark:text-emerald-300"
              aria-label="Privacy information"
            >
              <ShieldCheck className="h-4 w-4" />
            </button>
          )}

          <PWAInstallButton />

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-[var(--ink-faint)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            {isDarkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open Settings"
            className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-[var(--ink-faint)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
