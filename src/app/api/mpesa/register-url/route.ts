import { NextRequest, NextResponse } from "next/server";
import { mpesaService } from "@/lib/mpesa-service";

export async function POST(_req: NextRequest) {
  try {
    const result = await mpesaService.registerUrl();
    return NextResponse.json(result);
  } catch (error) {
    console.error("Register URL error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
