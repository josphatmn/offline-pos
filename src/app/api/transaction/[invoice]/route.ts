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

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ invoice: string }> }
) {
  try {
    const { invoice } = await params;
    const body = await req.json();
    const { status } = body;

    if (!["PENDING", "PAID", "FAILED"].includes(status)) {
      return NextResponse.json(
        { error: "Invalid status. Must be PENDING, PAID, or FAILED" },
        { status: 400 }
      );
    }

    const transaction = await prisma.transaction.update({
      where: { invoiceNumber: invoice },
      data: { status },
    });

    return NextResponse.json({
      invoice: transaction.invoiceNumber,
      status: transaction.status,
    });
  } catch (error) {
    console.error("Update transaction error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ invoice: string }> }
) {
  try {
    const { invoice } = await params;
    await prisma.transaction.delete({
      where: { invoiceNumber: invoice },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete transaction error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
