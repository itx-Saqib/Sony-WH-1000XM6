import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    const frameRule = {
      headers: [
        {
          key: "Cache-Control",
          value: "public, max-age=31536000, immutable",
        },
      ],
    };
    return [
      { source: "/headphoneframes/desktop/:path*", ...frameRule },
      { source: "/headphoneframes/tablet/:path*",  ...frameRule },
      { source: "/headphoneframes/mobile/:path*",  ...frameRule },
    ];
  },
};

export default nextConfig;
