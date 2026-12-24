/** @type {import('next').NextConfig} */
const nextConfig = {
  // The invite card converts photos with sharp. The Turbopack build traces
  // sharp's JavaScript but misses its native binary, so it's listed here or
  // the card fails on Vercel.
  outputFileTracingIncludes: {
    "/c/**": ["./node_modules/@img/**/*"],
  },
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
