import React, { useState } from 'react';
import { Calendar as CalendarIcon } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

interface DatePickerFieldProps {
  value: string; // YYYY-MM-DD
  onChange: (isoDate: string) => void;
  ariaLabel: string;
  id?: string;
  placeholder?: string;
  compact?: boolean;
  className?: string;
}

function parseIsoDate(iso: string): Date | undefined {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return undefined;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(iso: string): string {
  const date = parseIsoDate(iso);
  if (!date) return iso || 'Pick date';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export const DatePickerField: React.FC<DatePickerFieldProps> = ({
  value,
  onChange,
  ariaLabel,
  id,
  placeholder = 'Pick date',
  compact = false,
  className,
}) => {
  const [open, setOpen] = useState(false);
  const selected = parseIsoDate(value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            id={id}
            type="button"
            aria-label={ariaLabel}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md text-left font-mono tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
              compact
                ? 'h-6 w-full px-1 text-[11px] text-muted-foreground hover:bg-background/80 hover:text-foreground'
                : 'h-8 w-full border border-input bg-background px-2.5 text-xs text-foreground hover:bg-muted/50 dark:bg-input/30',
              className
            )}
          />
        }
      >
        <CalendarIcon
          className="h-3.5 w-3.5 shrink-0 text-muted-foreground dark:text-white"
          aria-hidden="true"
        />
        <span className="truncate">{value ? formatDisplayDate(value) : placeholder}</span>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto border border-border bg-popover p-0 shadow-lg">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected}
          onSelect={(date) => {
            if (date) {
              onChange(toIsoDate(date));
              setOpen(false);
            }
          }}
        />
      </PopoverContent>
    </Popover>
  );
};
