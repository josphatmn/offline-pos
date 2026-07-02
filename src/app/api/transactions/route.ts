import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const transactions = await prisma.transaction.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayTransactions = transactions.filter(
      (t) => new Date(t.createdAt) >= today
    );

    const todayRevenue = todayTransactions
      .filter((t) => t.status === "PAID")
      .reduce((sum, t) => sum + t.amount, 0);

    const pending = transactions.filter((t) => t.status === "PENDING").length;
    const successful = transactions.filter((t) => t.status === "PAID").length;

    return NextResponse.json({
      transactions,
      stats: {
        todayTransactions: todayTransactions.length,
        todayRevenue,
        pending,
        successful,
      },
    });
  } catch (error) {
    console.error("Get transactions error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
