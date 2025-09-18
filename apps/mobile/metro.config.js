const { getDefaultConfig } = require('@expo/metro-config');

const config = getDefaultConfig(__dirname);

// Completely isolate from monorepo - don't watch parent directories
config.watchFolders = [__dirname];

// Only use local node_modules
config.resolver.nodeModulesPaths = [require('path').join(__dirname, 'node_modules')];

// Disable symlinks completely
config.resolver.unstable_enableSymlinks = false;

// Reset cache on every start
config.resetCache = true;

// Ensure we're looking for the right entry point
config.resolver.platforms = ['native', 'android', 'ios'];

// Clear any aliases that might interfere
config.resolver.alias = {};

module.exports = config;