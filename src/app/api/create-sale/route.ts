import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mpesaService } from "@/lib/mpesa-service";
import { generateInvoice } from "@/lib/utils";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { amount, phone } = body;

    if (!amount || amount <= 0) {
      return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
    }

    const invoice = generateInvoice();

    await prisma.transaction.create({
      data: {
        invoiceNumber: invoice,
        amount,
        phone: phone || null,
        status: "PENDING",
      },
    });

    let mpesaResponse = null;
    if (phone) {
      mpesaResponse = await mpesaService.createSTKPush({
        amount,
        phone,
        invoiceNumber: invoice,
      });

      if (mpesaResponse.success && mpesaResponse.checkoutRequestId) {
        await prisma.transaction.update({
          where: { invoiceNumber: invoice },
          data: {
            merchantRequestId: mpesaResponse.merchantRequestId,
            checkoutRequestId: mpesaResponse.checkoutRequestId,
          },
        });
      }
    }

    return NextResponse.json({
      invoice,
      amount,
      status: "PENDING",
      mpesa: mpesaResponse,
    });
  } catch (error) {
    console.error("Create sale error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
