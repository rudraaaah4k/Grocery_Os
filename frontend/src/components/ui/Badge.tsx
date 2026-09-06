import React, { ReactNode } from 'react';

type BadgeVariant = 'default' | 'primary' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning' | 'danger' | 'info' | 'accent';

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-muted text-muted-foreground',
  primary: 'bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-300',
  secondary: 'bg-accent-mango/15 text-accent-mango',
  destructive: 'bg-destructive/15 text-destructive',
  outline: 'border border-border text-foreground',
  success: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  warning: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  danger: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  info: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  accent: 'bg-accent-coral/15 text-accent-coral',
};

export function Badge({ children, variant = 'default', className = '' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${variantClasses[variant]} ${className}`}>
      {children}
    </span>
  );
}

/** Price-tag shaped badge — the signature GroceryOS component */
export function PriceTagBadge({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span className={`price-tag inline-flex items-center pl-6 pr-3 py-1 bg-destructive text-white text-xs font-bold font-mono ${className}`}>
      {children}
    </span>
  );
}

export default Badge;
