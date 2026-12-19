/** @type {import('next').NextConfig} */
const nextConfig = {
  // The sample website that shows the chat bubble.
  async rewrites() {
    return [{ source: "/demo-site", destination: "/demo-site/index.html" }];
  },
};

export default nextConfig;
