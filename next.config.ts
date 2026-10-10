import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // mysql2 must stay a runtime dependency of the server bundle, not be bundled.
  serverExternalPackages: ['mysql2'],
};

export default nextConfig;
