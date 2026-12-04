import { Profiler, type ReactNode } from 'react';

// TEMPORARY perf instrumentation. Reverted before merge.
export function mark(label: string) {
  console.log(`[mark] ${label} t=${(Math.round(performance.now() * 10) / 10).toFixed(1)}`);
}

export function Prof({ id, children }: { id: string; children: ReactNode }) {
  return (
    <Profiler
      id={id}
      onRender={(_id, phase, actualDuration) => {
        if (actualDuration > 4) console.log(`[prof] ${id} ${phase} ${actualDuration.toFixed(1)}ms`);
      }}
    >
      {children}
    </Profiler>
  );
}
