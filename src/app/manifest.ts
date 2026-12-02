import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cadeau De Rose",
    short_name: "Cadeau De Rose",
    description: "Cadeau De Rose official store",
    start_url: "/th",
    display: "standalone",
    background_color: "#f7f6f3",
    theme_color: "#171614",
  };
}
