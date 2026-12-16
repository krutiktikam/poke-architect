import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useVisualQuality } from '../../context/useVisualQuality';
import type { QualityMode } from '../../context/VisualQuality.utils';
import type { SelectorPlacement } from './GameVersionSelector';

export interface VisualQualityToggleProps {
  placement?: SelectorPlacement;
  compact?: boolean;
  labelMode?: 'responsive' | 'always';
}

const PLACEMENT_CLASSES: Record<SelectorPlacement, string> = {
  'bottom-end': 'right-0 mt-2',
  'bottom-start': 'left-0 mt-2',
  'right-start': 'left-full ml-2 top-0',
  'right-end': 'left-full ml-2 bottom-0',
};

export const VisualQualityToggle: React.FC<VisualQualityToggleProps> = ({
  placement = 'bottom-end',
  compact = false,
  labelMode = 'responsive',
}) => {
  const { qualityMode, resolvedQuality, setQualityMode } = useVisualQuality();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const options: Array<{ mode: QualityMode; label: string; desc: string }> = [
    { mode: 'auto', label: 'Auto', desc: `Detects system (${resolvedQuality})` },
    { mode: 'high', label: 'High Quality', desc: 'Full blurs and 60fps animations' },
    { mode: 'low', label: 'Low Quality', desc: 'No blurs, battery & performance saver' },
  ];

  const triggerSizeClass = compact
    ? 'w-full justify-center p-2.5'
    : placement === 'bottom-end' && labelMode === 'responsive'
      ? 'p-2 md:px-3 md:py-2'
      : 'w-full justify-between px-3 py-2';

  const valueText = qualityMode === 'auto' ? `Auto (${resolvedQuality})` : qualityMode;

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        aria-label={`Visual quality mode: ${qualityMode}`}
        title={compact ? `Visual quality: ${qualityMode}` : undefined}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`rounded-[var(--radius-control)] bg-panel hover:bg-card border border-line text-ink transition-colors duration-[var(--duration-fast)] text-xs font-semibold flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${triggerSizeClass}`}
      >
        {!compact && labelMode === 'always' ? (
          <>
            <span className="flex items-center gap-2 min-w-0">
              <Sparkles
                size={16}
                aria-hidden="true"
                className={resolvedQuality === 'high' ? 'text-ink shrink-0' : 'text-ink-muted shrink-0'}
              />
              <span className="font-medium text-ink truncate">Visual quality</span>
            </span>
            <span className="font-mono text-[10px] uppercase text-ink-muted shrink-0">
              {valueText}
            </span>
          </>
        ) : (
          <>
            <Sparkles
              size={16}
              aria-hidden="true"
              className={resolvedQuality === 'high' ? 'text-ink shrink-0' : 'text-ink-muted shrink-0'}
            />
            {!compact && (
              <span className="hidden md:inline font-mono text-[10px] uppercase text-ink-muted truncate">
                {valueText}
              </span>
            )}
          </>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className={`absolute ${PLACEMENT_CLASSES[placement]} w-56 max-h-[calc(100dvh-2rem)] overflow-y-auto custom-scrollbar z-50 rounded-[var(--radius-card)] bg-surface border border-line shadow-[var(--shadow-elevated)] p-2`}
          >
            <div className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-ink-muted border-b border-line mb-1">
              Visual Quality
            </div>
            <div className="space-y-1">
              {options.map((opt) => {
                const isSelected = qualityMode === opt.mode;
                return (
                  <button
                    key={opt.mode}
                    type="button"
                    onClick={() => {
                      setQualityMode(opt.mode);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-start justify-between p-2.5 rounded-[var(--radius-control)] text-left transition-colors ${
                      isSelected
                        ? 'bg-accent text-accent-ink'
                        : 'text-ink hover:bg-panel'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold">{opt.label}</div>
                      <div
                        className={`text-[10px] ${
                          isSelected ? 'text-accent-ink/80' : 'text-ink-muted'
                        }`}
                      >
                        {opt.desc}
                      </div>
                    </div>
                    {isSelected && <Check size={14} aria-hidden="true" className="shrink-0 mt-0.5" />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default VisualQualityToggle;
