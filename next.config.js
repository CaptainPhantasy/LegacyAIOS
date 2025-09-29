/** @type {import('next').NextConfig} */
const nextConfig = {
  // Next.js 14 has App Router enabled by default
  experimental: {
    serverComponentsExternalPackages: ['@webcontainer/api']
  },
  // Disable static optimization for all pages
  output: 'standalone',
  images: {
    unoptimized: true
  },
  // Disable static generation
  trailingSlash: false,
  generateBuildId: async () => {
    return 'build-' + Date.now()
  }
}

module.exports = nextConfig
