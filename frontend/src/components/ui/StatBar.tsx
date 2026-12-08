import React from 'react';
import { motion } from 'framer-motion';
import { useMotionSafe } from '../../design/motion';

export interface StatBarProps {
  label: string;
  value: number;
  max: number;
  className?: string;
}

export const StatBar: React.FC<StatBarProps> = ({
  label,
  value,
  max,
  className = '',
}) => {
  const { reducedMotion } = useMotionSafe();
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;

  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      className={`flex items-center gap-3 ${className}`}
    >
      <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted w-9 shrink-0">
        {label}
      </span>
      <div className="flex-1 h-2 rounded-full bg-line overflow-hidden">
        {reducedMotion ? (
          <div
            className="h-full rounded-full bg-accent"
            style={{ width: `${pct}%` }}
          />
        ) : (
          <motion.div
            className="h-full rounded-full bg-accent"
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          />
        )}
      </div>
      <span className="text-xs font-bold font-mono text-ink w-8 text-right tabular-nums shrink-0">
        {value}
      </span>
    </div>
  );
};

export default StatBar;
