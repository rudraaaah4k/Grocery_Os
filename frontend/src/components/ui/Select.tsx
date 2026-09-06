import React from 'react';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export default function Select({ label, error, className = '', children, ...props }: SelectProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="text-sm font-medium text-foreground/80" htmlFor={props.id}>
          {label}
        </label>
      )}
      <select
        className={`
          h-10 px-3 rounded-lg border border-border bg-background text-foreground text-sm
          focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500
          disabled:opacity-50 disabled:cursor-not-allowed
          transition-all duration-200 appearance-none cursor-pointer
          bg-no-repeat bg-[length:16px_16px] bg-[right_12px_center]
          ${error ? 'border-red-500 focus:ring-red-500/30' : ''}
          ${className}
        `.trim()}
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`,
        }}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
