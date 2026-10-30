async function health() {
  const response = await fetch('http://127.0.0.1:8081/status', {
    signal: AbortSignal.timeout(3000),
  });
  if (
    !response.ok ||
    (await response.text()).trim() !== 'packager-status:running'
  ) {
    throw new Error('Metro is not ready');
  }
}

health().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
