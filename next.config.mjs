/** @type {import('next').NextConfig} */
const isPages = process.env.PAGES_EXPORT === "1";
const nextConfig = isPages
  ? { output: "export", basePath: "/giftloop", images: { unoptimized: true }, trailingSlash: true }
  : {};
export default nextConfig;
