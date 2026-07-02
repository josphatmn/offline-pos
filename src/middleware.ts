import { NextRequest, NextResponse } from "next/server";

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:9000",
  "http://localhost:9001",
];

export function middleware(req: NextRequest) {
  const origin = req.headers.get("origin") || "";
  const corsOrigin = allowedOrigins.includes(origin) ? origin : "null";

  if (req.method === "OPTIONS") {
    return new NextResponse(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": corsOrigin,
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Max-Age": "86400",
      },
    });
  }

  const response = NextResponse.next();
  if (corsOrigin !== "null") {
    response.headers.set("Access-Control-Allow-Origin", corsOrigin);
  }
  return response;
}

export const config = {
  matcher: "/api/:path*",
};
