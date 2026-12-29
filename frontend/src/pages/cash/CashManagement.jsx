import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FiArrowDownCircle,
  FiArrowUpCircle,
  FiDollarSign,
  FiLock,
  FiRefreshCw,
} from "react-icons/fi";
import { API_URL, apiRequest, authHeaders } from "../../services/api";

const API = `${API_URL}/api/cash`;

const formatCurrency = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const CashManagement = () => {
  const queryClient = useQueryClient();
  const [openingBalance, setOpeningBalance] = useState("");
  const [page, setPage] = useState(1);

  const dashboardQuery = useQuery({
    queryKey: ["cash-dashboard"],
    queryFn: () =>
      apiRequest(`${API}/dashboard`, { headers: authHeaders() }),
  });
  const transactionsQuery = useQuery({
    queryKey: ["cash-transactions", page],
    queryFn: () =>
      apiRequest(
        `${API}/transactions?page=${page}&limit=15&excludeReferenceType=expense`,
        {
          headers: authHeaders(),
        }
      ),
  });
  const dashboard = dashboardQuery.data?.dashboard;
  const transactions = transactionsQuery.data?.transactions || [];
  const pagination = transactionsQuery.data?.pagination;

  const refreshCashData = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["cash-dashboard"] }),
      queryClient.invalidateQueries({ queryKey: ["cash-transactions"] }),
    ]);
  };

  const setupMutation = useMutation({
    mutationFn: (amount) =>
      apiRequest(`${API}/setup`, {
        method: "POST",
        headers: {
          ...authHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ openingBalance: Number(amount) }),
      }),
    onSuccess: refreshCashData,
  });

  const handleSetupSubmit = (event) => {
    event.preventDefault();
    setupMutation.mutate(openingBalance);
  };

  if (dashboardQuery.isPending) {
    return (
      <div className="p-8 text-sm text-gray-500">Loading cash management...</div>
    );
  }

  if (dashboardQuery.error) {
    return (
      <div className="m-6 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
        Unable to load cash management: {dashboardQuery.error.message}
      </div>
    );
  }

  if (!dashboard?.isSetupComplete) {
    if (!dashboard?.canCreateSetup) {
      return (
        <section className="mx-auto max-w-2xl p-5 sm:p-8">
          <div className="rounded-2xl border border-amber-200 bg-white p-6 shadow-sm sm:p-9">
            <h1 className="text-2xl font-bold text-gray-900">
              Opening cash setup required
            </h1>
            <p className="mt-3 text-sm leading-6 text-gray-600">
              Ask a restaurant administrator to record the one-time opening
              cash balance before cash transactions can be entered.
            </p>
          </div>
        </section>
      );
    }

    return (
      <section className="mx-auto max-w-2xl p-5 sm:p-8">
        <div className="rounded-2xl border border-teal-100 bg-white p-6 shadow-sm sm:p-9">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <FiLock size={22} />
          </div>
          <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">
            One-time setup
          </p>
          <h1 className="mt-2 text-2xl font-bold text-gray-900">
            Enter your opening cash balance
          </h1>
          <p className="mt-3 text-sm leading-6 text-gray-600">
            Enter the cash currently held by your restaurant. After submission,
            this opening balance is permanently locked and cannot be changed.
            This is not a daily opening or closing cash entry.
          </p>
          <form onSubmit={handleSetupSubmit} className="mt-7 space-y-4">
            <label
              htmlFor="openingBalance"
              className="block text-sm font-medium text-gray-700"
            >
              Opening cash balance (PKR)
            </label>
            <div className="flex items-center rounded-xl border border-gray-300 focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-100">
              <span className="pl-4 text-sm text-gray-500">Rs.</span>
              <input
                id="openingBalance"
                type="number"
                min="0"
                step="0.01"
                required
                value={openingBalance}
                onChange={(event) => setOpeningBalance(event.target.value)}
                className="h-12 w-full rounded-xl border-0 bg-transparent px-3 text-sm outline-none"
              />
            </div>
            {setupMutation.error && (
              <p role="alert" className="text-sm text-red-700">
                {setupMutation.error.message}
              </p>
            )}
            <button
              type="submit"
              disabled={setupMutation.isPending}
              className="rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60"
            >
              {setupMutation.isPending ? "Saving..." : "Lock opening balance"}
            </button>
          </form>
        </div>
      </section>
    );
  }

  const cards = [
    {
      title: "Opening Cash",
      amount: dashboard.openingBalance,
      icon: FiLock,
      tone: "text-slate-700 bg-slate-100",
    },
    {
      title: "Total Cash In",
      amount: dashboard.totalCashIn,
      icon: FiArrowDownCircle,
      tone: "text-emerald-700 bg-emerald-50",
    },
    {
      title: "Total Cash Out",
      amount: dashboard.totalCashOut,
      icon: FiArrowUpCircle,
      tone: "text-rose-700 bg-rose-50",
    },
    {
      title: "Current Cash in Hand",
      amount: dashboard.currentCash,
      icon: FiDollarSign,
      tone: "text-teal-800 bg-teal-50",
    },
  ];

  return (
    <div className="space-y-6 p-5 sm:p-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-teal-700">Finance</p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900">
            Cash Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Opening cash is locked; balances update from recorded cash activity.
          </p>
        </div>
        <button
            type="button"
            onClick={() => {
              dashboardQuery.refetch();
              transactionsQuery.refetch();
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            <FiRefreshCw /> Refresh
          </button>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ title, amount, icon: Icon, tone }) => (
          <article
            key={title}
            className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">{title}</p>
              <span className={`rounded-xl p-2.5 ${tone}`}>
                <Icon size={19} />
              </span>
            </div>
            <p className="mt-5 text-2xl font-bold text-gray-900">
              {formatCurrency(amount)}
            </p>
          </article>
        ))}
      </section>

      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <div>
            <h2 className="font-semibold text-gray-900">Cash transaction history</h2>
            <p className="mt-1 text-xs text-gray-500">
              Sales and refunds are created from billing. Expense records are managed separately.
            </p>
          </div>
        </div>
        {transactionsQuery.error ? (
          <p className="p-5 text-sm text-red-700">
            Unable to load transaction history: {transactionsQuery.error.message}
          </p>
        ) : transactionsQuery.isPending ? (
          <p className="p-5 text-sm text-gray-500">Loading transactions...</p>
        ) : transactions.length === 0 ? (
          <p className="p-8 text-center text-sm text-gray-500">
            No cash transactions have been recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Date</th>
                  <th className="px-5 py-3 font-semibold">Description</th>
                  <th className="px-5 py-3 font-semibold">Category</th>
                  <th className="px-5 py-3 font-semibold">Recorded by</th>
                  <th className="px-5 py-3 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {transactions.map((transaction) => (
                  <tr key={transaction._id}>
                    <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                      {new Date(transaction.date).toLocaleString("en-PK")}
                    </td>
                    <td className="px-5 py-4 font-medium text-gray-800">
                      {transaction.description || transaction.category}
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {transaction.category}
                    </td>
                    <td className="px-5 py-4 text-gray-600">
                      {transaction.createdBy?.name || "—"}
                    </td>
                    <td
                      className={`whitespace-nowrap px-5 py-4 text-right font-semibold ${
                        transaction.type === "in"
                          ? "text-emerald-700"
                          : "text-rose-700"
                      }`}
                    >
                      {transaction.type === "in" ? "+" : "−"}
                      {formatCurrency(transaction.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pagination?.pages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3 text-sm">
            <span className="text-gray-500">
              Page {pagination.page} of {pagination.pages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-gray-200 px-3 py-1.5 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= pagination.pages}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-gray-200 px-3 py-1.5 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

    </div>
  );
};

export default CashManagement;
