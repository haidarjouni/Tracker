const { readFileSync, appendFileSync } = require('node:fs');

const { total } = JSON.parse(
  readFileSync('coverage/coverage-summary.json', 'utf8'),
);
const rows = ['lines', 'statements', 'functions', 'branches'].map((metric) => {
  const { pct, covered, total: count } = total[metric];
  return `| ${metric} | ${pct}% | ${covered}/${count} |`;
});
const summary = [
  '## Test coverage',
  '',
  '| Metric | Coverage | Covered/Total |',
  '| --- | ---: | ---: |',
  ...rows,
  '',
  'Coverage is informational; no minimum threshold is enforced.',
  'Download the coverage artifact and open index.html for file-level details.',
  '',
].join('\n');

if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
} else {
  process.stdout.write(summary);
}
