import type { NextConfig } from 'next';

// Every page is static, so the build lands in /out and runs on any host.
const config: NextConfig = { output: 'export', turbopack: { root: __dirname } };
export default config;
