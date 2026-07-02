import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    console.log("M-Pesa Callback received:", JSON.stringify(body, null, 2));

    const stkCallback = body?.Body?.stkCallback;
    if (!stkCallback) {
      return NextResponse.json({ error: "Invalid callback data" }, { status: 400 });
    }

    const {
      MerchantRequestID,
      CheckoutRequestID,
      ResultCode,
      CallbackMetadata,
    } = stkCallback;

    let mpesaReceipt = "";
    let phone = "";
    let amount = 0;

    if (CallbackMetadata?.Item) {
      for (const item of CallbackMetadata.Item) {
        if (item.Name === "MpesaReceiptNumber") mpesaReceipt = item.Value;
        if (item.Name === "PhoneNumber") phone = String(item.Value);
        if (item.Name === "Amount") amount = Number(item.Value);
      }
    }

    // Find transaction by checkoutRequestId or merchantRequestId
    let transaction = await prisma.transaction.findFirst({
      where: {
        OR: [
          { checkoutRequestId: CheckoutRequestID },
          { merchantRequestId: MerchantRequestID },
        ],
      },
    });

    if (!transaction) {
      // Fallback: find latest PENDING transaction
      transaction = await prisma.transaction.findFirst({
        where: { status: "PENDING" },
        orderBy: { createdAt: "desc" },
      });
    }

    if (!transaction) {
      return NextResponse.json({ message: "No matching transaction found" });
    }

    await prisma.transaction.update({
      where: { id: transaction.id },
      data: {
        status: ResultCode === 0 ? "PAID" : "FAILED",
        mpesaReceipt: mpesaReceipt || null,
        phone: phone || transaction.phone,
      },
    });

    return NextResponse.json({
      message: "Callback processed successfully",
      resultCode: ResultCode,
    });
  } catch (error) {
    console.error("M-Pesa callback error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
