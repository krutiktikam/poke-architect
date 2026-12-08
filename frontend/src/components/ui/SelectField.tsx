import React, { useId } from 'react';
import { ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string | number;
  label: string;
}

type SelectLabelRequirement =
  | { label: string; 'aria-label'?: string }
  | { label?: string; 'aria-label': string };

export type SelectFieldProps = Omit<
  React.SelectHTMLAttributes<HTMLSelectElement>,
  'children'
> &
  SelectLabelRequirement & {
    placeholder?: string;
    options: SelectOption[];
    icon?: React.ComponentType<{ className?: string; size?: number }>;
    containerClassName?: string;
  };

export const SelectField: React.FC<SelectFieldProps> = ({
  label,
  placeholder,
  options,
  icon: Icon,
  className = '',
  containerClassName = '',
  id,
  ...rest
}) => {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <div className={`flex flex-col gap-1.5 ${containerClassName}`}>
      {label && (
        <label
          htmlFor={selectId}
          className="text-xs font-bold uppercase tracking-wider text-ink-muted"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {Icon && (
          <span className="absolute left-3.5 text-ink-muted pointer-events-none flex items-center">
            <Icon className="w-4 h-4" aria-hidden="true" />
          </span>
        )}
        <select
          id={selectId}
          className={`w-full ${
            Icon ? 'pl-10' : 'pl-3.5'
          } pr-9 py-2.5 text-sm font-semibold bg-panel text-ink border border-line rounded-[var(--radius-control)] appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-focus transition-colors ${className}`}
          {...rest}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={String(opt.value)} value={opt.value} className="bg-surface text-ink">
              {opt.label}
            </option>
          ))}
        </select>
        <span className="absolute right-3 text-ink-muted pointer-events-none flex items-center">
          <ChevronDown className="w-4 h-4" aria-hidden="true" />
        </span>
      </div>
    </div>
  );
};

export default SelectField;
