const createExpoWebpackConfigAsync = require('@expo/webpack-config');
const path = require('path');

module.exports = async function(env, argv) {
  const config = await createExpoWebpackConfigAsync(env, argv);
  
  const projectRoot = __dirname;
  const workspaceRoot = path.resolve(projectRoot, '../..');
  
  // Setup aliases for workspace packages
  config.resolve.alias = {
    ...config.resolve.alias,
    '@benchrs/core': path.resolve(workspaceRoot, 'packages/@benchrs/core'),
    '@benchrs/data': path.resolve(workspaceRoot, 'packages/@benchrs/data'),
    '@benchrs/shared': path.resolve(workspaceRoot, 'packages/@benchrs/shared'),
    '@benchrs/ui': path.resolve(workspaceRoot, 'packages/@benchrs/ui'),
  };

  // Fix webpack5 compatibility
  config.resolve.fallback = {
    ...config.resolve.fallback,
    fs: false,
    path: false,
    crypto: false,
  };

  // Ignore missing optional dependencies from react-native-web
  config.module = {
    ...config.module,
    rules: [
      ...(config.module?.rules || []),
      {
        test: /react-native-web/,
        use: {
          loader: 'webpack-add-optional-dependencies-loader',
        },
      },
    ],
  };

  // Add webpack plugins to handle optional dependencies gracefully
  config.plugins = [
    ...config.plugins,
    new (require('webpack').IgnorePlugin)({
      resourceRegExp: /^css-in-js-utils$/,
      contextRegExp: /react-native-web/,
    }),
    new (require('webpack').IgnorePlugin)({
      resourceRegExp: /^inline-style-prefixer/,
      contextRegExp: /react-native-web/,
    }),
    new (require('webpack').IgnorePlugin)({
      resourceRegExp: /^hyphenate-style-name$/,
      contextRegExp: /css-in-js-utils/,
    }),
  ];

  return config;
};
