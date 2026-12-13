import type { MetadataRoute } from "next";

// Lets staff "Add to Home screen" and open the app like an installed app. Icons: scripts/make-icons.mjs
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Wan Advertising Finance",
    short_name: "Wan Finance",
    start_url: "/",
    display: "standalone",
    background_color: "#fcbd15",
    theme_color: "#fcbd15",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
