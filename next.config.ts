import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The team app moved under /app when the website took the main address (D-028). Old bookmarks and
  // emails keep working; /account became the profile page (D-023). /sermons and /notices are website pages
  // now, except a sermon opened in a team mode (?mode=edit|live), which goes to the app.
  async redirects() {
    const moved = ["profile", "team", "settings", "library"].map((p) => ({
      source: `/${p}`, destination: `/app/${p}`, permanent: false,
    }));
    return [
      { source: "/account", destination: "/app/profile", permanent: false },
      ...moved,
      { source: "/sermons/:id", has: [{ type: "query", key: "mode" }], destination: "/app/sermons/:id", permanent: false },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
