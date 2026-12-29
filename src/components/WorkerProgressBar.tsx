import React from 'react';
import type { WorkerState } from '../utils/aiClient';

interface WorkerProgressBarProps {
  workerState: WorkerState;
  workerProgress: number;
  workerStatusText: string;
}

export const WorkerProgressBar: React.FC<WorkerProgressBarProps> = ({
  workerState,
  workerProgress,
  workerStatusText,
}) => {
  if (workerState !== 'loading' && workerState !== 'generating') {
    return null;
  }

  return (
    <div className="mt-2 space-y-1">
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>{workerStatusText || 'Running in background worker...'}</span>
        {workerState === 'loading' && (
          <span className="font-mono tabular-nums">{workerProgress}%</span>
        )}
      </div>
      <div className="h-1 w-full overflow-hidden rounded-full bg-border/60">
        <div
          className={`h-full rounded-full bg-primary transition-all duration-300 ${
            workerState === 'generating' ? 'w-full animate-pulse' : ''
          }`}
          style={
            workerState === 'loading'
              ? { width: `${Math.max(4, workerProgress)}%` }
              : undefined
          }
        />
      </div>
    </div>
  );
};
