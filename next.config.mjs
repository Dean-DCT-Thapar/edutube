/** Delegates media + storage access to YouTube embeds (parent policy must allow cross-origin features). */
const PERMISSIONS_POLICY =
  'accelerometer=(self "https://www.youtube.com" "https://www.youtube-nocookie.com"), ' +
  'autoplay=(self "https://www.youtube.com" "https://www.youtube-nocookie.com"), ' +
  'camera=(), display-capture=(), geolocation=(), ' +
  'gyroscope=(self "https://www.youtube.com" "https://www.youtube-nocookie.com"), ' +
  'microphone=(), midi=(), payment=(), publickey-credentials-get=(), usb=(), serial=(), bluetooth=(), magnetometer=(), ' +
  'encrypted-media=(self "https://www.youtube.com" "https://www.youtube-nocookie.com"), ' +
  'picture-in-picture=(self "https://www.youtube.com" "https://www.youtube-nocookie.com"), ' +
  'storage-access=(self "https://www.youtube.com" "https://www.youtube-nocookie.com")';

/** Allow YouTube iframe + nested player frames (googlevideo, gstatic, etc.). */
const YOUTUBE_FRAME_CSP =
  "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com " +
  'https://*.youtube.com https://*.google.com https://*.googlevideo.com https://*.gstatic.com; ' +
  "child-src 'self' https://www.youtube.com https://www.youtube-nocookie.com " +
  'https://*.youtube.com https://*.google.com https://*.googlevideo.com https://*.gstatic.com';

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Remove standalone output to test if that's causing the issue
  // output: 'standalone',
  
  // Ensure proper handling of client-side navigation
  trailingSlash: false,
  
  // Add explicit hostname binding
  env: {
    HOSTNAME: '0.0.0.0',
    PORT: '4000',
  },
  // Lint runs in CI on every PR (`npm run lint`). `next build` would lint too now that ESLint is
  // installed; skip it there so a lint error fails the PR, never a Docker image build.
  eslint: {
    ignoreDuringBuilds: true,
  },
  // Old addresses that still get typed or bookmarked. Query strings are kept (/search?q=x opens
  // /browse?q=x, which Browse searches for).
  async redirects() {
    return [
      { source: '/search', destination: '/browse', permanent: false },
      // The admin Profile page was a placeholder; an admin's account settings live here.
      { source: '/admin-dashboard/profile', destination: '/admin-dashboard/settings', permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Permissions-Policy',
            value: PERMISSIONS_POLICY
          },
          {
            key: 'Content-Security-Policy',
            value: YOUTUBE_FRAME_CSP,
          }
        ]
      }
    ];
  },
};

export default nextConfig;
