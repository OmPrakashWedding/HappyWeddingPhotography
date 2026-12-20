import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Fewer responsive variants = fewer distinct fetches through
    // /api/drive-image -> Google Drive per photo. Drive isn't a CDN and
    // has abuse-protection rate limits; the default 8 device sizes x 8
    // image sizes fans every photo out into way more Drive requests than
    // this site's layouts (masonry tiles, fixed-ratio boxes) need.
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [96, 256, 384],
    // Cache optimized output for a day minimum, matching the proxy's own
    // Cache-Control — keeps repeat loads (and dev restarts) off Drive.
    minimumCacheTTL: 86400,
    // Photos are served via Cloudinary's fetch delivery (see
    // src/lib/googleDrive.ts) when NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME is
    // set — next/image needs this host allow-listed to optimize it.
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      // WordPress blog featured images (src/lib/wordpress.ts). WordPress's
      // own configured site URL (not WORDPRESS_SITE_URL, which may point at
      // the "origin" subdomain) is what it stamps into media URLs, so this
      // stays the main domain even after the domain points here.
      { protocol: "https", hostname: "happyweddingphotography.com" },
    ],
  },

  // Once happyweddingphotography.com's DNS points at this Vercel project,
  // these paths transparently proxy through to the WordPress install at
  // origin.happyweddingphotography.com (same files, different hostname —
  // see Hostinger subdomain setup) so the client keeps writing posts at the
  // exact URL she always has: happyweddingphotography.com/wp-admin.
  async rewrites() {
    const wpOrigin = "https://origin.happyweddingphotography.com";
    return [
      { source: "/wp-admin", destination: `${wpOrigin}/wp-admin` },
      { source: "/wp-admin/:path*", destination: `${wpOrigin}/wp-admin/:path*` },
      { source: "/wp-login.php", destination: `${wpOrigin}/wp-login.php` },
      { source: "/wp-content/:path*", destination: `${wpOrigin}/wp-content/:path*` },
      { source: "/wp-includes/:path*", destination: `${wpOrigin}/wp-includes/:path*` },
      { source: "/wp-json/:path*", destination: `${wpOrigin}/wp-json/:path*` },
      { source: "/xmlrpc.php", destination: `${wpOrigin}/xmlrpc.php` },
    ];
  },
};

export default nextConfig;
