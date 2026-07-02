import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ invoice: string }> }
) {
  try {
    const { invoice } = await params;
    const transaction = await prisma.transaction.findUnique({
      where: { invoiceNumber: invoice },
    });

    if (!transaction) {
      return NextResponse.json(
        { error: "Transaction not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      invoice: transaction.invoiceNumber,
      amount: transaction.amount,
      status: transaction.status,
      mpesaReceipt: transaction.mpesaReceipt,
      phone: transaction.phone,
      createdAt: transaction.createdAt,
    });
  } catch (error) {
    console.error("Get transaction error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
