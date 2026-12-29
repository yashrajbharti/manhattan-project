import React from 'react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  compact?: boolean;
  dashed?: boolean;
  testId?: string;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actions,
  compact = false,
  dashed = false,
  testId,
  className,
}) => {
  return (
    <div
      data-testid={testId}
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border text-center',
        dashed
          ? 'border-dashed border-border/90 bg-muted/20 dark:bg-muted/15'
          : 'border-border bg-card',
        compact ? 'px-4 py-6' : 'px-6 py-12 sm:py-14',
        className
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          'flex items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15',
          compact ? 'h-9 w-9' : 'h-11 w-11'
        )}
      >
        {icon}
      </div>

      <h3
        className={cn(
          'font-display font-semibold tracking-tight text-foreground',
          compact ? 'mt-2.5 text-sm' : 'mt-3.5 text-base sm:text-lg'
        )}
      >
        {title}
      </h3>

      {description && (
        <p
          className={cn(
            'mx-auto max-w-md text-muted-foreground',
            compact ? 'mt-1 text-xs leading-relaxed' : 'mt-1.5 text-sm leading-relaxed'
          )}
        >
          {description}
        </p>
      )}

      {actions && (
        <div
          className={cn(
            'flex flex-wrap items-center justify-center gap-2',
            compact ? 'mt-3.5' : 'mt-5'
          )}
        >
          {actions}
        </div>
      )}
    </div>
  );
};
