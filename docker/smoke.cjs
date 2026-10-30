const { spawnSync } = require('node:child_process');

for (const [command, args] of [
  [process.execPath, ['/opt/tracker/health.cjs']],
  [
    'npx',
    [
      '--no-install',
      'expo',
      'export',
      '--platform',
      'android',
      '--output-dir',
      '/tmp/tracker-export',
      '--max-workers',
      '2',
    ],
  ],
]) {
  const result = spawnSync(command, args, {
    stdio: 'inherit',
    env: { ...process.env, CI: '1' },
  });
  if (result.error) console.error(result.error.message);
  if (result.status !== 0) process.exit(result.status || 1);
}
