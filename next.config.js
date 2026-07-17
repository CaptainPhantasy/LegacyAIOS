/** @type {import('next').NextConfig} */
const nextConfig = {
  // Next.js 14 has App Router enabled by default
  experimental: {
    serverComponentsExternalPackages: ['@webcontainer/api', '@anthropic-ai/claude-agent-sdk'],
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
  },
  webpack: (config, { isServer }) => {
    // Ignore browser-only packages on the server
    if (isServer) {
      config.externals = config.externals || [];
      config.externals.push({
        'pdfjs-dist': 'pdfjs-dist',
        'leaflet': 'leaflet',
        '@xterm/xterm': '@xterm/xterm',
        '@xterm/addon-fit': '@xterm/addon-fit'
      });
    } else {
      // Ignore Node.js-only packages on the client
      config.resolve.fallback = {
        ...config.resolve.fallback,
        child_process: false,
        fs: false,
        net: false,
        tls: false,
        '@anthropic-ai/claude-agent-sdk': false,
      };
    }

    // Handle canvas for react-pdf
    config.resolve.alias = {
      ...config.resolve.alias,
      canvas: false,
    };

    return config;
  },
}

module.exports = nextConfig
