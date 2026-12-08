import React, { useId } from 'react';

export interface SearchFieldProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'aria-label'> {
  label?: string;
  'aria-label': string;
  icon?: React.ComponentType<{ className?: string; size?: number }>;
  containerClassName?: string;
}

export const SearchField: React.FC<SearchFieldProps> = ({
  label,
  icon: Icon,
  className = '',
  containerClassName = '',
  id,
  type = 'text',
  ...rest
}) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className={`flex flex-col gap-1.5 ${containerClassName}`}>
      {label && (
        <label
          htmlFor={inputId}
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
        <input
          id={inputId}
          type={type}
          className={`w-full ${
            Icon ? 'pl-10' : 'pl-3.5'
          } pr-3.5 py-2.5 text-sm font-medium bg-panel text-ink placeholder:text-ink-muted border border-line rounded-[var(--radius-control)] focus:outline-none focus:ring-2 focus:ring-focus transition-colors ${className}`}
          {...rest}
        />
      </div>
    </div>
  );
};

export default SearchField;
