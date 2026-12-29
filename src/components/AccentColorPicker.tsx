import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ACCENT_PRESETS, type AccentColor } from '../utils/accent';
import type { AppLanguage, ThemeMode } from '../utils/i18n';
import { IconTooltip } from './IconTooltip';

interface AccentColorPickerProps {
  value: AccentColor;
  theme: ThemeMode;
  lang: AppLanguage;
  label: string;
  onChange: (next: AccentColor) => void;
}

export const AccentColorPicker: React.FC<AccentColorPickerProps> = ({
  value,
  theme,
  lang,
  label,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const activePreset = ACCENT_PRESETS.find((p) => p.id === value) ?? ACCENT_PRESETS[0];
  const activeColor = theme === 'dark' ? activePreset.darkSwatch : activePreset.swatch;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <IconTooltip label={label} side="bottom">
        <PopoverTrigger
          render={
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={label}
              data-testid="accent-color-trigger"
              className="h-8 w-8 shrink-0"
            >
              <span
                className="h-3.5 w-3.5 rounded-full ring-2 ring-border ring-offset-1 ring-offset-background transition-colors"
                style={{ backgroundColor: activeColor }}
                aria-hidden="true"
              />
            </Button>
          }
        />
      </IconTooltip>
      <PopoverContent align="end" className="w-52 p-2.5">
        <p className="mb-2 px-1 text-[11px] font-medium text-muted-foreground">{label}</p>
        <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label={label}>
          {ACCENT_PRESETS.map((preset) => {
            const selected = preset.id === value;
            const swatchColor = theme === 'dark' ? preset.darkSwatch : preset.swatch;
            const presetName = lang === 'uk' ? preset.labelUk : preset.label;
            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={selected}
                data-accent-option={preset.id}
                onClick={() => {
                  onChange(preset.id);
                  setOpen(false);
                }}
                className={`flex items-center justify-between gap-2 rounded-md border px-2 py-1.5 text-xs font-medium transition-colors ${
                  selected
                    ? 'border-primary bg-accent text-foreground'
                    : 'border-transparent bg-muted/40 text-muted-foreground hover:border-border hover:bg-muted hover:text-foreground'
                }`}
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: swatchColor }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{presetName}</span>
                </span>
                {selected && <Check className="h-3 w-3 shrink-0 text-primary" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
};
