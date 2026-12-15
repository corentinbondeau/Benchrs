const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// Setup monorepo support
config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

// Handle workspace dependencies
config.resolver.extraNodeModules = {
  '@benchrs/core': path.resolve(workspaceRoot, 'packages/@benchrs/core'),
  '@benchrs/data': path.resolve(workspaceRoot, 'packages/@benchrs/data'),
  '@benchrs/shared': path.resolve(workspaceRoot, 'packages/@benchrs/shared'),
  '@benchrs/ui': path.resolve(workspaceRoot, 'packages/@benchrs/ui'),
};

module.exports = config;
