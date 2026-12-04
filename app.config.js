// APP_VARIANT=development builds "Tracker Dev" under its own id, so it installs next to the
// release app and never touches its data. The default is the public release app.
module.exports = ({ config }) => {
  if (process.env.APP_VARIANT !== 'development') return config;
  return {
    ...config,
    name: 'Tracker Dev',
    scheme: 'tracker-dev',
    android: { ...config.android, package: 'com.haidarjouni.tracker.dev' },
  };
};
