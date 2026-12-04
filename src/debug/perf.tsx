import { Profiler, type ReactNode } from 'react';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const getDevServer = require('react-native/Libraries/Core/Devtools/getDevServer').default;

// TEMPORARY perf instrumentation. Reverted before merge.
// Lines also go to a log sink on the dev PC (port 8099): Metro's terminal stopped receiving phone logs.
// try: getDevServer throws under Jest (no script URL).
function sink() {
  try {
    return String(getDevServer().url).replace(/:\d+\/?$/, ':8099/');
  } catch {
    return 'http://localhost:8099/';
  }
}
const SINK = sink();
function log(line: string) {
  console.log(line);
  fetch(SINK, { method: 'POST', body: line }).catch(() => {});
}

export function mark(label: string) {
  log(`[mark] ${label} t=${(Math.round(performance.now() * 10) / 10).toFixed(1)}`);
}

export function Prof({ id, children }: { id: string; children: ReactNode }) {
  return (
    <Profiler
      id={id}
      onRender={(_id, phase, actualDuration) => {
        if (actualDuration > 4) log(`[prof] ${id} ${phase} ${actualDuration.toFixed(1)}ms`);
      }}
    >
      {children}
    </Profiler>
  );
}
