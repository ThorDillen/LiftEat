import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lift & Eet",
    short_name: "Lift & Eet",
    description: "Je krachttraining en je voeding in één app.",
    start_url: "/",
    display: "standalone",
    background_color: "#0d0f11",
    theme_color: "#0d0f11",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
