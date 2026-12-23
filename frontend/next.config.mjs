// The API is proxied through this origin, so auth cookies stay first-party.
export default { rewrites: async () => [{ source: "/api/:path*", destination: `${process.env.API_URL || "http://localhost:5000"}/api/:path*` }] };
