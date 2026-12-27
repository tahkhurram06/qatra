import type { MetadataRoute } from "next";

/** Lets Qatra be added to a phone's home screen like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Qatra",
    short_name: "Qatra",
    description: "Report water problems in Karachi and track the fix.",
    start_url: "/",
    display: "standalone",
    background_color: "#edf4f7",
    theme_color: "#072b3f",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      // Some phones only install apps and show alerts with these.
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
