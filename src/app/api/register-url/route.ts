import { NextRequest, NextResponse } from "next/server";
import { mpesaService } from "@/lib/mpesa-service";

export async function POST(req: NextRequest) {
  try {
    const origin = req.headers.get("origin") || req.headers.get("host") || "";
    const protocol = origin.includes("localhost") ? "http" : "https";
    const base = origin.includes("localhost")
      ? `${protocol}://localhost:3000`
      : `${protocol}://${origin.replace(/^https?:\/\//, "")}`;
    const callbackUrl = `${base}/api/callback`;

    const result = await mpesaService.registerUrl(callbackUrl);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Register URL error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
