module.exports = function(api) {
  api.cache(true);
  return {
    presets: [
      ['babel-preset-expo', { jsxTransform: true }],
      '@babel/preset-react',
      ['@babel/preset-typescript', { onlyRemoveTypeImports: true }]
    ],
    plugins: [
      '@babel/plugin-transform-runtime'
    ]
  };
};
