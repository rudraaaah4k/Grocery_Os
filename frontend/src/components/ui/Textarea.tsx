import React from 'react';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export default function Textarea({ label, error, className = '', ...props }: TextareaProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="text-sm font-medium text-foreground/80" htmlFor={props.id}>
          {label}
        </label>
      )}
      <textarea
        className={`
          px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm
          focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-500
          disabled:opacity-50 disabled:cursor-not-allowed
          transition-all duration-200 resize-vertical min-h-[80px]
          placeholder:text-foreground/40
          ${error ? 'border-red-500 focus:ring-red-500/30' : ''}
          ${className}
        `.trim()}
        {...props}
      />
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
