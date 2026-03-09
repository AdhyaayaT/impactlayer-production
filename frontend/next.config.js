/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  
  // Webpack config (used when --webpack flag is set)
  webpack: (config, { isServer }) => {
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      net: false,
      tls: false,
    };
    
    // Fix for MetaMask SDK trying to import React Native modules in browser
    // This needs to be set for both server and client
    config.resolve.alias = {
      ...config.resolve.alias,
      '@react-native-async-storage/async-storage': false,
    };
    
    // Ignore the async-storage module completely
    config.plugins = config.plugins || [];
    
    return config;
  },
  
  // Turbopack config (Next.js 16+ default)
  // Empty config to silence the warning - webpack will be used via --webpack flag
  turbopack: {},
};

module.exports = nextConfig;
