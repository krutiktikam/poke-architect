import React from 'react';
import { motion } from 'framer-motion';
import { Check, Info, Plus } from 'lucide-react';
import { typeStyle } from '../../design/typeStyles';
import { useMotionSafe } from '../../design/motion';
import { Button } from './Button';
import { TypeChip } from './TypeChip';
import { StatBar } from './StatBar';

export interface DexCardStat {
  label: string;
  value: number;
  max: number;
}

export interface DexCardProps {
  id: number;
  name: string;
  types: string[];
  spriteUrl: string;
  region?: string;
  stats?: DexCardStat[];
  total?: number;
  onAdd?: () => void;
  isAdded?: boolean;
  addLabel?: string;
  addedLabel?: string;
  onInfo?: () => void;
  secondaryActions?: React.ReactNode;
  badge?: React.ReactNode;
  children?: React.ReactNode;
}

export const DexCard: React.FC<DexCardProps> = ({
  id,
  name,
  types,
  spriteUrl,
  region,
  stats,
  total,
  onAdd,
  isAdded = false,
  addLabel = 'Add',
  addedLabel = 'In Roster',
  onInfo,
  secondaryActions,
  badge,
  children,
}) => {
  const primaryType = types[0] ?? 'normal';
  const styles = typeStyle(primaryType);
  const { selectPop } = useMotionSafe();
  const formattedNumber = `#${String(id).padStart(3, '0')}`;

  return (
    <motion.article
      variants={selectPop}
      initial="rest"
      whileHover="hover"
      whileTap="tap"
      style={styles.cardStyle}
      className="relative flex flex-col rounded-[var(--radius-card)] p-4 shadow-[var(--shadow-card)] border border-line/60 transition-shadow duration-[var(--duration-normal)] ease-[var(--ease-out)]"
    >
      {/* Top Row: Number Chip, Region/Badge, and Optional Info Button */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span
            style={{ color: styles.ink }}
            className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold tracking-wider bg-surface/85 border border-current/15 font-mono"
          >
            {formattedNumber}
          </span>
          {region && (
            <span
              style={{ color: styles.ink }}
              className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-surface/85 border border-current/15"
            >
              {region}
            </span>
          )}
          {badge}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {total !== undefined && (
            <span
              style={{ color: styles.ink }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-surface/85 border border-current/15 font-mono"
            >
              <span className="uppercase tracking-wider opacity-80">Total</span>
              <span>{total}</span>
            </span>
          )}
          {onInfo && (
            <button
              type="button"
              onClick={onInfo}
              aria-label={`Details for ${name}`}
              style={{ color: styles.ink }}
              className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-surface/80 hover:bg-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            >
              <Info size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* White Circle Sprite Well */}
      <div className="flex justify-center my-2">
        <div className="w-24 h-24 rounded-full bg-[var(--color-sprite-well)] flex items-center justify-center shadow-[var(--shadow-card)]">
          <img
            src={spriteUrl}
            alt={name}
            className="w-20 h-20 object-contain"
          />
        </div>
      </div>

      {/* Name + Type Chips */}
      <div className="text-center mt-2 mb-4">
        <h3 className="text-base font-bold capitalize tracking-tight m-0">
          {name}
        </h3>
        <div className="flex items-center justify-center gap-1.5 mt-2 flex-wrap">
          {types.map((t) => (
            <TypeChip key={t} type={t} />
          ))}
        </div>
      </div>

      {/* Expandable Children (under type chips) */}
      {children && <div className="mb-3">{children}</div>}

      {/* Optional Stat Bars */}
      {stats && stats.length > 0 && (
        <div className="space-y-2 mb-4 bg-surface/85 rounded-[var(--radius-control)] p-3 border border-line/60">
          {stats.map((st) => (
            <StatBar
              key={st.label}
              label={st.label}
              value={st.value}
              max={st.max}
            />
          ))}
        </div>
      )}

      {/* Primary Action + Optional Secondary Actions */}
      <div className="mt-auto flex items-center gap-2">
        <Button
          variant="primary"
          size="sm"
          onClick={onAdd}
          disabled={isAdded || !onAdd}
          className="flex-1 border border-ink"
        >
          {isAdded ? (
            <>
              <Check size={14} aria-hidden="true" />
              <span>{addedLabel}</span>
            </>
          ) : (
            <>
              <Plus size={14} aria-hidden="true" />
              <span>{addLabel}</span>
            </>
          )}
        </Button>
        {secondaryActions}
      </div>
    </motion.article>
  );
};

export default DexCard;
