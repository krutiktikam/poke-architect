import React from 'react';
import { motion } from 'framer-motion';
import { Check, Info, Plus } from 'lucide-react';
import { typeStyle } from '../../design/typeStyles';
import { useMotionSafe } from '../../design/motion';
import { Button } from './Button';
import { TypeChip } from './TypeChip';

export interface DexCardProps {
  id: number;
  name: string;
  types: string[];
  spriteUrl: string;
  onAdd?: () => void;
  isAdded?: boolean;
  onInfo?: () => void;
}

export const DexCard: React.FC<DexCardProps> = ({
  id,
  name,
  types,
  spriteUrl,
  onAdd,
  isAdded = false,
  onInfo,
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
      {/* Top Row: Number Chip + Optional Info Button */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <span
          style={{ color: styles.ink }}
          className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold tracking-wider bg-[var(--color-sprite-well)]/75 border border-current/15 font-mono"
        >
          {formattedNumber}
        </span>

        {onInfo && (
          <button
            type="button"
            onClick={onInfo}
            aria-label={`Details for ${name}`}
            style={{ color: styles.ink }}
            className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--color-sprite-well)]/60 hover:bg-[var(--color-sprite-well)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            <Info size={16} aria-hidden="true" />
          </button>
        )}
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

      {/* Primary Action */}
      <div className="mt-auto">
        <Button
          variant="primary"
          size="sm"
          onClick={onAdd}
          disabled={isAdded || !onAdd}
          className="w-full"
        >
          {isAdded ? (
            <>
              <Check size={14} aria-hidden="true" />
              <span>In Roster</span>
            </>
          ) : (
            <>
              <Plus size={14} aria-hidden="true" />
              <span>Add</span>
            </>
          )}
        </Button>
      </div>
    </motion.article>
  );
};

export default DexCard;
