const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Example: Add support for `.cjs` or `.mjs` files
config.resolver.sourceExts.push("cjs");

module.exports = config;
