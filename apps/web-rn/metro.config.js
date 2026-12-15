module.exports = {
  // Expo Metro Bundler Configuration for Vercel
  
  // Allow Expo to build web output
  web: {
    build: {
      babel: {
        include: ["@benchrs"],
      },
    },
  },

  // Plugins for web
  plugins: [
    [
      "expo-build-properties",
      {
        android: {
          usesCleartextTraffic: true,
        },
      },
    ],
  ],

  // Vercel-specific environment
  environment: {
    NODE_ENV: "production",
  },
};
