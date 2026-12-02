import React from 'react';
import { ShieldCheck, HardDrive, Cpu, Heart } from 'lucide-react';
import type { ToolId } from '../types';

interface FooterProps {
  onSelectTool: (id: ToolId) => void;
  onOpenPrivacy: () => void;
  compact?: boolean;
}

export const Footer: React.FC<FooterProps> = ({
  onSelectTool,
  onOpenPrivacy,
  compact = false,
}) => {
  if (compact) {
    return (
      <footer className="border-t-[1.5px] border-[var(--ink)] bg-[var(--bg)] px-4 sm:px-6 lg:px-8 py-2.5 text-[var(--ink)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <div className="text-xs font-extrabold tracking-tight text-[var(--ink)]">
              <span className="text-[var(--accent)] mr-1">■</span>ENGINE V1.0
            </div>
            <span className="hidden md:inline font-mono-label text-[var(--ink-muted)]">
              NO SERVER UPLOADS — ALL IN-MEMORY RAM PROCESSING
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenPrivacy}
            className="inline-flex items-center gap-2 font-mono-label text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors"
          >
            <Heart className="h-3.5 w-3.5 text-[var(--accent)] fill-[var(--accent)] shrink-0" />
            <span>BUILT FOR PRIVACY ARCHITECTURE</span>
          </button>
        </div>
      </footer>
    );
  }

  return (
    <footer className="mt-auto border-t-[1.5px] border-[var(--ink)] bg-[var(--bg)] py-12 text-xs text-[var(--ink-muted)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 pb-8 border-b border-[var(--ink-faint)]">
          <div>
            <div className="flex items-center gap-2 font-display font-extrabold text-sm text-[var(--ink)] mb-2 uppercase">
              <span className="text-[var(--accent)]">■</span> PrivatePDF Local Engine
            </div>
            <p className="leading-relaxed">
              Every single PDF operation—rasterization, page stitching, compression, watermarking—is executed entirely within your browser&apos;s sandboxed JavaScript runtime.
            </p>
          </div>

          <div>
            <h4 className="font-mono-label text-[var(--ink)] font-bold mb-3">Top Converters</h4>
            <ul className="space-y-1.5">
              <li>
                <button
                  onClick={() => onSelectTool('image-to-pdf')}
                  className="hover:text-[var(--accent)] transition"
                >
                  Image to PDF (JPG, PNG, WEBP)
                </button>
              </li>
              <li>
                <button
                  onClick={() => onSelectTool('pdf-to-images')}
                  className="hover:text-[var(--accent)] transition"
                >
                  PDF to Images (JPG / PNG)
                </button>
              </li>
              <li>
                <button
                  onClick={() => onSelectTool('merge-pdf')}
                  className="hover:text-[var(--accent)] transition"
                >
                  Merge Multiple PDFs
                </button>
              </li>
              <li>
                <button
                  onClick={() => onSelectTool('split-pdf')}
                  className="hover:text-[var(--accent)] transition"
                >
                  Split PDF Pages
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-mono-label text-[var(--ink)] font-bold mb-3">Edit & Secure</h4>
            <ul className="space-y-1.5">
              <li>
                <button
                  onClick={() => onSelectTool('organize-pdf')}
                  className="hover:text-[var(--accent)] transition"
                >
                  Organize & Reorder Pages
                </button>
              </li>
              <li>
                <button
                  onClick={() => onSelectTool('compress-pdf')}
                  className="hover:text-[var(--accent)] transition"
                >
                  Compress PDF Size
                </button>
              </li>
              <li>
                <button
                  onClick={() => onSelectTool('sign-pdf')}
                  className="hover:text-[var(--accent)] transition"
                >
                  Sign PDF Online
                </button>
              </li>
              <li>
                <button
                  onClick={() => onSelectTool('watermark')}
                  className="hover:text-[var(--accent)] transition"
                >
                  Add Custom Watermark
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-mono-label text-[var(--ink)] font-bold mb-3">Security Architecture</h4>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[#047857] dark:text-emerald-400 font-semibold">
                <ShieldCheck className="h-4 w-4" />
                <span>Zero Data Transmission</span>
              </div>
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4" />
                <span>Local WebAssembly & Canvas</span>
              </div>
              <div className="flex items-center gap-2">
                <HardDrive className="h-4 w-4" />
                <span>In-Memory RAM Only</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <p className="flex items-center justify-center gap-1.5 font-mono-label">
            <span className="text-[var(--accent)]">■</span> ENGINE V1.0 — NO SERVER UPLOADS
          </p>
          <div className="flex items-center gap-4">
            <button
              onClick={onOpenPrivacy}
              className="inline-flex items-center gap-1.5 font-mono-label text-[var(--ink)] hover:text-[var(--accent)] transition"
            >
              <Heart className="h-3.5 w-3.5 text-[var(--accent)] fill-[var(--accent)]" />
              <span>Privacy Architecture</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
