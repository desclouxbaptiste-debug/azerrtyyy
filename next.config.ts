import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "i.postimg.cc" },
    ],
  },
  // L'atelier holographique est une page statique de public/holo/.
  redirects() {
    return [{ source: "/holo", destination: "/holo/index.html", permanent: false }];
  },
};

export default nextConfig;
