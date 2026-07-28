/** @type {import('next').NextConfig} */
const nextConfig = {
  // better-sqlite3 is a native module; keep it external to Next's bundler.
  serverExternalPackages: ["better-sqlite3"],
};

module.exports = nextConfig;
