import type { NextConfig } from "next"

// Type and lint errors now fail the build (v1 silently ignored them).
const nextConfig: NextConfig = {
  reactStrictMode: true,
}

export default nextConfig
