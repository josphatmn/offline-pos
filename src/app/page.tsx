"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";
import { RefreshCw, TrendingUp, Clock, CheckCircle, Trash2, Link, Loader2, X, AlertTriangle } from "lucide-react";

interface Transaction {
  id: number;
  invoiceNumber: string;
  mpesaReceipt: string | null;
  amount: number;
  phone: string | null;
  status: string;
  createdAt: string;
}

interface Stats {
  todayTransactions: number;
  todayRevenue: number;
  pending: number;
  successful: number;
}

interface Toast {
  message: string;
  type: "success" | "error";
}

const STATUSES = ["PENDING", "PAID", "FAILED"] as const;

export default function Dashboard() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [stats, setStats] = useState<Stats>({
    todayTransactions: 0,
    todayRevenue: 0,
    pending: 0,
    successful: 0,
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const showToast = (message: string, type: "success" | "error") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/transactions");
      const data = await res.json();
      setTransactions(data.transactions || []);
      setStats(data.stats || {});
    } catch (err) {
      console.error("Failed to fetch transactions", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [fetchData]);

  async function handleRegisterUrl() {
    setBusy("Registering callback URL...");
    try {
      const res = await fetch("/api/mpesa/register-url", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        showToast("Callback URLs registered successfully", "success");
      } else {
        showToast(data.error || "Failed to register URLs", "error");
      }
    } catch {
      showToast("Failed to register URLs", "error");
    } finally {
      setBusy(null);
    }
  }

  async function handleStatusChange(invoice: string, status: string) {
    setBusy("Updating status...");
    try {
      await fetch(`/api/transaction/${invoice}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      fetchData();
      showToast(`Status updated to ${status}`, "success");
    } catch {
      showToast("Failed to update status", "error");
    } finally {
      setBusy(null);
    }
  }

  async function handleDelete(invoice: string) {
    setConfirmDelete(invoice);
  }

  async function confirmDeleteAction() {
    const invoice = confirmDelete;
    if (!invoice) return;
    setConfirmDelete(null);
    setBusy("Deleting transaction...");
    try {
      await fetch(`/api/transaction/${invoice}`, { method: "DELETE" });
      fetchData();
      showToast("Transaction deleted", "success");
    } catch {
      showToast("Failed to delete transaction", "error");
    } finally {
      setBusy(null);
    }
  }

  const statusBadge = (status: string) => {
    switch (status) {
      case "PAID":
        return <Badge variant="success">PAID</Badge>;
      case "PENDING":
        return <Badge variant="warning">PENDING</Badge>;
      case "FAILED":
        return <Badge variant="destructive">FAILED</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      {busy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="flex flex-col items-center gap-4 bg-white rounded-2xl px-10 py-8 shadow-2xl">
            <Loader2 className="h-10 w-10 animate-spin text-blue-600" />
            <p className="text-base font-medium text-slate-700">{busy}</p>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="flex flex-col items-center gap-5 bg-white rounded-2xl px-10 py-8 shadow-2xl max-w-sm text-center">
            <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center">
              <AlertTriangle className="h-7 w-7 text-red-500" />
            </div>
            <div>
              <p className="text-lg font-semibold text-slate-900">Delete Transaction</p>
              <p className="text-sm text-slate-500 mt-1">This action cannot be undone.</p>
            </div>
            <div className="flex gap-3 w-full">
              <Button
                onClick={() => setConfirmDelete(null)}
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={confirmDeleteAction}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg text-sm font-medium text-white animate-in slide-in-from-bottom-2"
          style={{ background: toast.type === "success" ? "#059669" : "#dc2626" }}
        >
          <span>{toast.message}</span>
          <button onClick={() => setToast(null)} className="opacity-70 hover:opacity-100">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">POS Dashboard</h1>
            <p className="text-slate-500 mt-1">M-Pesa Payment Overview</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleRegisterUrl} variant="outline" className="gap-2">
              <Link className="h-4 w-4" />
              Register URL
            </Button>
            <Button onClick={fetchData} variant="outline" className="gap-2">
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">
                Today&apos;s Transactions
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-slate-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.todayTransactions}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">
                Today&apos;s Revenue
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">
                {formatCurrency(stats.todayRevenue)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">
                Pending Payments
              </CardTitle>
              <Clock className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-yellow-600">
                {stats.pending}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">
                Successful Payments
              </CardTitle>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">
                {stats.successful}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Transaction History</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-slate-400">Loading...</div>
            ) : transactions.length === 0 ? (
              <div className="text-center py-8 text-slate-400">
                No transactions yet
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left">
                      <th className="pb-3 font-medium text-slate-500">Invoice</th>
                      <th className="pb-3 font-medium text-slate-500">Phone</th>
                      <th className="pb-3 font-medium text-slate-500">Amount</th>
                      <th className="pb-3 font-medium text-slate-500">Receipt</th>
                      <th className="pb-3 font-medium text-slate-500">Status</th>
                      <th className="pb-3 font-medium text-slate-500">Time</th>
                      <th className="pb-3 font-medium text-slate-500">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((tx) => (
                      <tr key={tx.id} className="border-b last:border-0">
                        <td className="py-3 font-mono text-xs">
                          {tx.invoiceNumber}
                        </td>
                        <td className="py-3">
                          {tx.phone || "-"}
                        </td>
                        <td className="py-3 font-medium">
                          {formatCurrency(tx.amount)}
                        </td>
                        <td className="py-3 font-mono text-xs">
                          {tx.mpesaReceipt || "-"}
                        </td>
                        <td className="py-3">
                          <select
                            value={tx.status}
                            onChange={(e) => handleStatusChange(tx.invoiceNumber, e.target.value)}
                            className="text-xs border rounded px-1 py-0.5 bg-white"
                          >
                            {STATUSES.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 text-slate-500 whitespace-nowrap">
                          {formatDate(tx.createdAt)}
                        </td>
                        <td className="py-3">
                          <button
                            onClick={() => handleDelete(tx.invoiceNumber)}
                            className="text-red-500 hover:text-red-700 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
