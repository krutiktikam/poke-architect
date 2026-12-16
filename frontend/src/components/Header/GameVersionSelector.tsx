import React, { useState, useRef, useEffect, useId } from 'react';
import { Gamepad2, ChevronDown, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useVersion } from '../../context/useVersion';

export type SelectorPlacement = 'bottom-end' | 'bottom-start' | 'right-start' | 'right-end';

export interface GameVersionSelectorProps {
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

export const GameVersionSelector: React.FC<GameVersionSelectorProps> = ({
  placement = 'bottom-end',
  compact = false,
  labelMode = 'responsive',
}) => {
  const { versions, selectedVersionId, selectedVersion, setSelectedVersionId, versionsByGeneration } = useVersion();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  // Close when clicking outside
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

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      triggerRef.current?.focus();
    } else if (e.key === 'ArrowDown' && !isOpen) {
      setIsOpen(true);
    }
  };

  const genLabels: Record<number, string> = {
    1: 'Gen I (Kanto)',
    2: 'Gen II (Johto)',
    3: 'Gen III (Hoenn)',
    4: 'Gen IV (Sinnoh)',
    5: 'Gen V (Unova)',
    6: 'Gen VI (Kalos)',
    7: 'Gen VII (Alola)',
    8: 'Gen VIII (Galar)',
    9: 'Gen IX (Paldea)',
  };

  const handleSelect = (id: number | null) => {
    setSelectedVersionId(id);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const versionLabel = selectedVersion ? selectedVersion.name : 'All Games';
  const triggerSizeClass = compact
    ? 'w-full justify-center p-2.5'
    : placement === 'bottom-end' && labelMode === 'responsive'
      ? 'px-3 py-2 md:px-4 md:py-2'
      : 'w-full justify-between px-3 py-2';

  return (
    <div className="relative" ref={containerRef} onKeyDown={handleKeyDown}>
      {/* Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={menuId}
        aria-label={`Select Game Version: ${versionLabel}`}
        title={compact ? `Game Version: ${versionLabel}` : undefined}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex items-center gap-2 rounded-[var(--radius-control)] bg-panel hover:bg-card border border-line text-ink transition-colors duration-[var(--duration-fast)] text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${triggerSizeClass}`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Gamepad2 size={16} className="text-ink-muted shrink-0" aria-hidden="true" />
          {!compact &&
            (labelMode === 'always' ? (
              <span className="truncate">{versionLabel}</span>
            ) : (
              <>
                <span className="hidden sm:inline max-w-[130px] truncate">
                  {versionLabel}
                </span>
                <span className="sm:hidden font-mono text-[10px] uppercase">
                  {selectedVersion ? selectedVersion.name.slice(0, 7) : 'All'}
                </span>
              </>
            ))}
        </span>
        {!compact && (
          <ChevronDown
            size={14}
            aria-hidden="true"
            className={`text-ink-muted transition-transform shrink-0 ${isOpen ? 'rotate-180' : ''}`}
          />
        )}
      </button>

      {/* Dropdown Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id={menuId}
            role="listbox"
            tabIndex={-1}
            aria-label="Pokémon Game Versions"
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className={`absolute ${PLACEMENT_CLASSES[placement]} w-72 max-h-[min(24rem,calc(100dvh-2rem))] overflow-y-auto custom-scrollbar z-50 rounded-[var(--radius-card)] bg-surface border border-line shadow-[var(--shadow-elevated)] p-2`}
          >
            {/* All Games Reset Option */}
            <button
              type="button"
              role="option"
              aria-selected={selectedVersionId === null}
              onClick={() => handleSelect(null)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-[var(--radius-control)] text-xs font-bold transition-colors ${
                selectedVersionId === null
                  ? 'bg-accent text-accent-ink'
                  : 'text-ink hover:bg-panel'
              }`}
            >
              <span>All Games (Default)</span>
              {selectedVersionId === null && <Check size={14} aria-hidden="true" />}
            </button>

            <div className="my-1.5 border-t border-line" />

            {/* Generation Groups */}
            {Object.keys(versionsByGeneration)
              .map(Number)
              .sort((a, b) => a - b)
              .map((gen) => {
                const groupVersions = versionsByGeneration[gen] || [];
                if (groupVersions.length === 0) return null;

                return (
                  <div key={gen} className="mb-2 last:mb-0">
                    <div className="px-3 py-1 text-[10px] font-black uppercase tracking-wider text-ink-muted">
                      {genLabels[gen] || `Generation ${gen}`}
                    </div>
                    <div className="space-y-0.5">
                      {groupVersions.map((v) => {
                        const isSelected = selectedVersionId === v.id;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => handleSelect(v.id)}
                            className={`w-full flex items-center justify-between px-3 py-2 rounded-[var(--radius-control)] text-xs font-medium transition-colors ${
                              isSelected
                                ? 'bg-accent text-accent-ink font-bold'
                                : 'text-ink hover:bg-panel'
                            }`}
                          >
                            <span>{v.name}</span>
                            {isSelected && <Check size={14} aria-hidden="true" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

            {versions.length === 0 && (
              <div className="p-4 text-center text-xs text-ink-muted italic">
                Loading game versions...
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default GameVersionSelector;
