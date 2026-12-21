/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    // Admin uploads are stored on Vercel Blob in production.
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
  experimental: {
    optimizePackageImports: ["lucide-react"],
    serverComponentsExternalPackages: ["sharp", "@prisma/client", "bcryptjs"],
    serverActions: { bodySizeLimit: "2mb" },
  },
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/gizlilik-politikasi", destination: "/yasal/gizlilik-politikasi", permanent: true },
      { source: "/satis-kosullari", destination: "/yasal/mesafeli-satis-sozlesmesi", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "X-Frame-Options", value: "DENY" }] },
      // Guest order links carry a secret token: never leak it to other sites.
      { source: "/siparis-takip/:path*", headers: [{ key: "Referrer-Policy", value: "no-referrer" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "private, no-store" }] },
      { source: "/:path*", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }] },
    ];
  },
};

export default nextConfig;
