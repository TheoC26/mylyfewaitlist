/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        // iOS reads this to open /c/ and /profile/ links in the app. It has
        // no extension, so the type has to be set here.
        source: "/.well-known/apple-app-site-association",
        headers: [{ key: "Content-Type", value: "application/json" }],
      },
    ];
  },
};

export default nextConfig;
