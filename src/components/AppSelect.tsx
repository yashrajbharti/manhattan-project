import React from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
}

interface AppSelectProps<T extends string = string> {
  value: T;
  onValueChange: (next: T) => void;
  options: Array<SelectOption<T>>;
  ariaLabel: string;
  id?: string;
  size?: 'sm' | 'default';
  triggerClassName?: string;
  iconClassName?: string;
  contentClassName?: string;
  align?: 'start' | 'center' | 'end';
  leadingIcon?: React.ReactNode;
  triggerLabel?: React.ReactNode;
}

export function AppSelect<T extends string = string>({
  value,
  onValueChange,
  options,
  ariaLabel,
  id,
  size = 'default',
  triggerClassName,
  iconClassName,
  contentClassName,
  align = 'start',
  leadingIcon,
  triggerLabel,
}: AppSelectProps<T>) {
  const activeOption = options.find((opt) => opt.value === value);
  const displayLabel = triggerLabel ?? (activeOption ? activeOption.label : value);

  return (
    <Select
      value={value}
      onValueChange={(next) => {
        if (typeof next === 'string' && next !== '') {
          onValueChange(next as T);
        }
      }}
    >
      <SelectTrigger
        id={id}
        size={size}
        aria-label={ariaLabel}
        iconClassName={iconClassName}
        className={cn(
          'bg-card text-xs text-foreground border-input hover:bg-muted/50 dark:bg-card dark:hover:bg-muted/60',
          triggerClassName
        )}
      >
        {leadingIcon && <span className="shrink-0">{leadingIcon}</span>}
        <SelectValue>{displayLabel}</SelectValue>
      </SelectTrigger>
      <SelectContent
        align={align}
        alignItemWithTrigger={false}
        className={cn(
          'min-w-[140px] border border-border bg-popover p-1 text-popover-foreground shadow-lg ring-0',
          contentClassName
        )}
      >
        {options.map((opt) => (
          <SelectItem
            key={opt.value}
            value={opt.value}
            className="cursor-pointer rounded-md px-2 py-1.5 text-xs focus:bg-accent focus:text-accent-foreground"
          >
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
