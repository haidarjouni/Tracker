const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// Anchored to this checkout's root, so Metro started inside a worktree still sees its own files.
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Either separator: the crawler tests Windows paths, the watcher tests them with `/`.
const worktrees = new RegExp(
  `^${path.join(__dirname, '.worktrees').split(/[\\/]/).map(escape).join('[\\\\/]')}[\\\\/]`,
);
const prev = config.resolver.blockList;
config.resolver.blockList = [...(Array.isArray(prev) ? prev : prev ? [prev] : []), worktrees];

module.exports = withNativeWind(config, { input: './global.css' });
