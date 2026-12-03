import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ReplyMosaic",
    short_name: "ReplyMosaic",
    description: "Every review answered. In your voice.",
    display: "standalone",
    start_url: "/dashboard",
    scope: "/",
    theme_color: "#F59E0B",
    background_color: "#1F2937",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      {
        name: "Try a review reply",
        short_name: "Try demo",
        description: "Create a sample reply to a review.",
        url: "/#demo",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
