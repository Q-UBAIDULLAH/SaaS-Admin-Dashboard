/** Proxy /api to the Express server so cookies stay same-origin (no CORS headaches). */
const nextConfig = {
  async rewrites() {
    const api = process.env.API_URL || "http://localhost:4000";
    return [{ source: "/api/:path*", destination: `${api}/api/:path*` }];
  },
};
export default nextConfig;
