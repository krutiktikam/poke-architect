import React from 'react';
import { typeStyle } from '../../design/typeStyles';

export interface TypeChipProps {
  type: string;
  className?: string;
}

export const TypeChip: React.FC<TypeChipProps> = ({ type, className = '' }) => {
  const styles = typeStyle(type);

  return (
    <span
      style={styles.chipStyle}
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider leading-tight ${className}`}
    >
      {type}
    </span>
  );
};

export default TypeChip;
