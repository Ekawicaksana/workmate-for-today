// Header untuk respons yang berisi data pribadi user login: jangan disimpan
// cache bersama (proxy/CDN) maupun cache browser.
const PRIVATE_NO_STORE = [{ key: "Cache-Control", value: "private, no-store" }];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // serverActions.allowedOrigins: ["*"] dihapus: app tidak memakai Server
  // Actions, dan default Next.js hanya menerima origin yang sama.
  async headers() {
    return [
      // B18-2: session NextAuth berisi id, nama, email.
      { source: "/api/auth/session", headers: PRIVATE_NO_STORE },
      { source: "/api/users/me/:path*", headers: PRIVATE_NO_STORE },
      { source: "/api/events/:id", headers: PRIVATE_NO_STORE },
      { source: "/api/events/:id/join", headers: PRIVATE_NO_STORE },
    ];
  },
};

export default nextConfig;
