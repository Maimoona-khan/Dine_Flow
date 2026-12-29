import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FiCalendar,
  FiFileText,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiTag,
  FiX,
} from "react-icons/fi";
import { API_URL, apiRequest, authHeaders } from "../../services/api";

const API = `${API_URL}/api/cash`;

const formatCurrency = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-PK", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;

const getExpenseIdempotencyKey = () => {
  const storageKey = "dineflow:cash-expense";
  const existingKey = sessionStorage.getItem(storageKey);
  if (existingKey) return existingKey;

  const key = crypto.randomUUID();
  sessionStorage.setItem(storageKey, key);
  return key;
};

const getDateKey = (value) => {
  const date = new Date(value);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
};

const formatDayHeading = (value) => {
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const dateLabel = date.toLocaleDateString("en-PK", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  if (getDateKey(date) === getDateKey(today)) return `Today · ${dateLabel}`;
  if (getDateKey(date) === getDateKey(yesterday)) {
    return `Yesterday · ${dateLabel}`;
  }
  return dateLabel;
};

const groupByDay = (records) => {
  const groups = [];
  records.forEach((record) => {
    const key = getDateKey(record.date);
    let group = groups[groups.length - 1];
    if (!group || group.key !== key) {
      group = { key, date: record.date, records: [], total: 0 };
      groups.push(group);
    }
    group.records.push(record);
    group.total += Number(record.amount || 0);
  });
  return groups;
};

const ExpenseManagement = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("expenses");
  const [search, setSearch] = useState("");
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [headName, setHeadName] = useState("");
  const [headError, setHeadError] = useState("");
  const [headSuccess, setHeadSuccess] = useState("");
  const [expense, setExpense] = useState({
    amount: "",
    category: "",
    description: "",
  });
  const [expenseKey, setExpenseKey] = useState("");
  const [expenseError, setExpenseError] = useState("");
  const [page, setPage] = useState(1);
  const searchTerm = search.trim().toLowerCase();

  const reportQuery = useQuery({
    queryKey: ["expense-report"],
    queryFn: () =>
      apiRequest(`${API}/expenses/report`, { headers: authHeaders() }),
  });
  const headsQuery = useQuery({
    queryKey: ["expense-heads"],
    queryFn: () =>
      apiRequest(`${API}/expenses/heads`, { headers: authHeaders() }),
  });
  const expensesQuery = useQuery({
    queryKey: ["expense-records", page, searchTerm],
    queryFn: () =>
      apiRequest(
        `${API}/transactions?page=${page}&limit=15&referenceType=expense&search=${encodeURIComponent(searchTerm)}`,
        { headers: authHeaders() }
      ),
    enabled: activeTab === "expenses",
  });

  const expenseMutation = useMutation({
    mutationFn: (payload) =>
      apiRequest(`${API}/expenses`, {
        method: "POST",
        headers: {
          ...authHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      }),
    onSuccess: async () => {
      setExpenseOpen(false);
      setExpense({ amount: "", category: "", description: "" });
      setExpenseKey("");
      sessionStorage.removeItem("dineflow:cash-expense");
      setExpenseError("");
      setPage(1);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["expense-records"] }),
        queryClient.invalidateQueries({ queryKey: ["expense-report"] }),
        queryClient.invalidateQueries({ queryKey: ["expense-heads"] }),
        queryClient.invalidateQueries({ queryKey: ["cash-dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["cash-transactions"] }),
      ]);
    },
    onError: (error) => setExpenseError(error.message),
  });

  const headMutation = useMutation({
    mutationFn: (name) =>
      apiRequest(`${API}/expenses/heads`, {
        method: "POST",
        headers: {
          ...authHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name }),
      }),
    onSuccess: async () => {
      setHeadName("");
      setHeadError("");
      setHeadSuccess("Expense head added.");
      await queryClient.invalidateQueries({ queryKey: ["expense-heads"] });
    },
    onError: (error) => setHeadError(error.message),
  });

  const report = reportQuery.data;
  const heads = headsQuery.data?.heads || [];
  const filteredHeads = heads.filter((head) =>
    head.name.toLowerCase().includes(searchTerm)
  );
  const filteredReport = (report?.byHead || []).filter((item) =>
    item.name.toLowerCase().includes(searchTerm)
  );
  const records = expensesQuery.data?.transactions || [];
  const pagination = expensesQuery.data?.pagination;
  const groups = groupByDay(records);
  const totalShown = records.reduce(
    (total, record) => total + Number(record.amount || 0),
    0
  );
  const summaryCards = [
    {
      label: "Today's expenses",
      detail: "All heads today",
      amount: report?.totals?.today,
      icon: FiCalendar,
      color: "bg-blue-100 text-blue-700",
    },
    {
      label: "This month",
      detail: "Calendar month",
      amount: report?.totals?.thisMonth,
      icon: FiCalendar,
      color: "bg-emerald-100 text-emerald-700",
    },
    {
      label: "All time",
      detail: "Ever submitted",
      amount: report?.totals?.allTime,
      icon: FiFileText,
      color: "bg-slate-100 text-slate-700",
    },
  ];

  const handleExpenseSubmit = (event) => {
    event.preventDefault();
    setExpenseError("");
    const idempotencyKey = expenseKey || getExpenseIdempotencyKey();
    setExpenseKey(idempotencyKey);
    expenseMutation.mutate({
      ...expense,
      amount: Number(expense.amount),
      idempotencyKey,
    });
  };

  const handleHeadSubmit = (event) => {
    event.preventDefault();
    setHeadError("");
    setHeadSuccess("");
    headMutation.mutate(headName.trim());
  };

  return (
    <div className="min-h-full space-y-5 bg-slate-100/70 p-5 sm:p-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-teal-700">Finance</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Expense Management
          </h1>
        </div>
        {reportQuery.error && (
          <p role="alert" className="text-sm text-red-700">
            Unable to load expense totals: {reportQuery.error.message}
          </p>
        )}
      </header>

      <label className="relative block max-w-2xl">
        <FiSearch
          aria-hidden="true"
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Search expenses or expense heads..."
          aria-label="Search expenses and expense heads"
          className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-sm outline-none transition focus:border-[#103D38] focus:ring-2 focus:ring-[#103D38]/15"
        />
      </label>

      <section className="grid gap-4 md:grid-cols-3">
        {summaryCards.map(({ label, detail, amount, icon: Icon, color }) => (
          <article
            key={label}
            className="flex min-h-24 items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <span className={`rounded-xl p-3 ${color}`}>
              <Icon size={20} />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {label}
              </p>
              <p className="mt-0.5 text-2xl font-extrabold text-slate-900">
                {reportQuery.isPending ? "—" : formatCurrency(amount)}
              </p>
              <p className="text-xs text-slate-500">{detail}</p>
            </div>
          </article>
        ))}
      </section>

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div
          className="inline-flex flex-wrap gap-1 rounded-full bg-slate-100 p-1"
          role="tablist"
          aria-label="Expense sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "expenses"}
            onClick={() => setActiveTab("expenses")}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              activeTab === "expenses"
                ? "bg-slate-900 text-white shadow-sm"
                : "text-slate-600 hover:bg-white"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <FiFileText /> Expenses
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "heads"}
            onClick={() => setActiveTab("heads")}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              activeTab === "heads"
                ? "bg-slate-900 text-white shadow-sm"
                : "text-slate-600 hover:bg-white"
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <FiTag /> Expense heads &amp; report
            </span>
          </button>
        </div>

        {activeTab === "expenses" ? (
          <section
            role="tabpanel"
            className="overflow-hidden rounded-2xl border border-slate-200"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 sm:px-5">
              <div className="flex items-center gap-3">
                <span className="rounded-xl bg-blue-100 p-2.5 text-blue-700">
                  <FiFileText size={20} />
                </span>
                <div>
                  <h2 className="font-semibold text-slate-900">
                    Expenses list
                  </h2>
                  <p className="text-xs text-slate-500">
                    Grouped by day, newest first. Saved entries are
                    append-only.
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => expensesQuery.refetch()}
                  aria-label="Refresh expenses"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <FiRefreshCw />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExpenseError("");
                    setExpenseOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#103D38] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0b302c]"
                >
                  <FiPlus /> Add expense
                </button>
              </div>
            </div>

            {expensesQuery.error ? (
              <p role="alert" className="p-5 text-sm text-red-700">
                Unable to load expense records: {expensesQuery.error.message}
              </p>
            ) : expensesQuery.isPending ? (
              <p className="p-5 text-sm text-slate-500">
                Loading expense records...
              </p>
            ) : records.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                {searchTerm
                  ? `No expenses match "${search}".`
                  : "No expenses have been recorded yet. Select “Add expense” to enter your first record."}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Date</th>
                      <th className="px-4 py-3 font-semibold">Expense head</th>
                      <th className="px-4 py-3 font-semibold">Note</th>
                      <th className="px-4 py-3 text-right font-semibold">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  {groups.map((group) => (
                    <tbody
                      key={group.key}
                      className="divide-y divide-slate-100"
                    >
                      <tr className="bg-slate-50 font-semibold text-slate-700">
                        <td colSpan={2} className="px-4 py-3">
                          {formatDayHeading(group.date)}
                          <span className="ml-2 rounded-full bg-slate-200 px-2 py-1 text-xs font-medium text-slate-600">
                            {group.records.length}{" "}
                            {group.records.length === 1 ? "expense" : "expenses"}
                          </span>
                        </td>
                        <td className="text-right text-xs uppercase tracking-wide text-slate-500">
                          Day total
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-slate-900">
                          -{formatCurrency(group.total)}
                        </td>
                      </tr>
                      {group.records.map((record) => (
                        <tr key={record._id} className="bg-white">
                          <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                            {new Date(record.date).toLocaleDateString("en-PK", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </td>
                          <td className="px-4 py-4">
                            <span className="inline-flex rounded-full bg-blue-100 px-3 py-1.5 font-semibold text-blue-700">
                              {record.category}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-slate-600">
                            <p>{record.description || "No note"}</p>
                            <p className="mt-1 text-xs text-slate-400">
                              by {record.createdBy?.name || "Unknown"}
                            </p>
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-right font-bold text-slate-900">
                            -{formatCurrency(record.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  ))}
                  <tfoot className="bg-slate-50 font-semibold text-slate-800">
                    <tr>
                      <td colSpan={2} className="px-4 py-4">
                        Total shown
                        <span className="ml-2 text-xs font-normal text-slate-500">
                          {records.length}{" "}
                          {records.length === 1 ? "expense" : "expenses"}
                        </span>
                      </td>
                      <td />
                      <td className="whitespace-nowrap px-4 py-4 text-right font-bold">
                        -{formatCurrency(totalShown)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}

            {pagination?.pages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-sm">
                <span className="text-slate-500">
                  Page {pagination.page} of {pagination.pages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((current) => current - 1)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.pages}
                    onClick={() => setPage((current) => current + 1)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </section>
        ) : (
          <section
            role="tabpanel"
            className="grid gap-4 xl:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.5fr)]"
          >
            <div className="rounded-2xl border border-slate-200 p-4 sm:p-5">
              <div className="flex items-center gap-3">
                <span className="rounded-xl bg-blue-100 p-2.5 text-blue-700">
                  <FiTag size={20} />
                </span>
                <div>
                  <h2 className="font-semibold text-slate-900">
                    Expense heads
                  </h2>
                  <p className="text-xs text-slate-500">
                    Add categories for future entries.
                  </p>
                </div>
              </div>
              <form onSubmit={handleHeadSubmit} className="mt-5 space-y-3">
                {headError && (
                  <p role="alert" className="text-sm text-red-700">
                    {headError}
                  </p>
                )}
                {headSuccess && (
                  <p role="status" className="text-sm text-emerald-700">
                    {headSuccess}
                  </p>
                )}
                <label className="block text-sm font-medium text-slate-700">
                  New expense head
                  <input
                    type="text"
                    maxLength={80}
                    required
                    value={headName}
                    onChange={(event) => setHeadName(event.target.value)}
                    placeholder="e.g. Salary"
                    className="mt-1 h-11 w-full rounded-lg border border-slate-300 px-3"
                  />
                </label>
                <button
                  type="submit"
                  disabled={headMutation.isPending}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#103D38] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0b302c] disabled:opacity-60"
                >
                  <FiPlus />
                  {headMutation.isPending ? "Adding..." : "Add head"}
                </button>
              </form>
              <div className="mt-5 border-t border-slate-100 pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Available heads
                </h3>
                {headsQuery.error ? (
                  <p role="alert" className="mt-3 text-sm text-red-700">
                    Unable to load expense heads: {headsQuery.error.message}
                  </p>
                ) : headsQuery.isPending ? (
                  <p className="mt-3 text-sm text-slate-500">
                    Loading expense heads...
                  </p>
                ) : filteredHeads.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">
                    {searchTerm
                      ? "No expense heads match your search."
                      : "No heads yet. Add one to start recording expenses."}
                  </p>
                ) : (
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {filteredHeads.map((head) => (
                      <li
                        key={head._id || head.name}
                        className="rounded-full bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-700"
                      >
                        {head.name}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200">
              <div className="border-b border-slate-200 p-4 sm:px-5">
                <h2 className="font-semibold text-slate-900">
                  Expense report by head
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  All-time totals grouped by expense head.
                </p>
              </div>
              {reportQuery.error ? (
                <p role="alert" className="p-5 text-sm text-red-700">
                  Unable to load report: {reportQuery.error.message}
                </p>
              ) : reportQuery.isPending ? (
                <p className="p-5 text-sm text-slate-500">
                  Loading expense report...
                </p>
              ) : filteredReport.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[420px] text-left text-sm">
                    <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="px-4 py-3 font-semibold">
                          Expense head
                        </th>
                        <th className="px-4 py-3 font-semibold">Entries</th>
                        <th className="px-4 py-3 text-right font-semibold">
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredReport.map((item) => (
                        <tr key={item.name}>
                          <td className="px-4 py-4 font-medium text-slate-800">
                            {item.name}
                          </td>
                          <td className="px-4 py-4 text-slate-600">
                            {item.count}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-right font-semibold text-slate-900">
                            -{formatCurrency(item.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="p-8 text-center text-sm text-slate-500">
                  {searchTerm
                    ? "No expense heads or records match your search."
                    : "No expense records to report yet."}
                </p>
              )}
            </div>
          </section>
        )}
      </section>

      {expenseOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 p-4">
          <form
            onSubmit={handleExpenseSubmit}
            className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Add expense
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Saved cash expenses cannot be edited or deleted.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close add expense form"
                disabled={expenseMutation.isPending}
                onClick={() => setExpenseOpen(false)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <FiX size={20} />
              </button>
            </div>
            {expenseError && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {expenseError}
              </p>
            )}
            <label className="block text-sm font-medium text-slate-700">
              Expense head
              <select
                required
                value={expense.category}
                onChange={(event) =>
                  setExpense({ ...expense, category: event.target.value })
                }
                disabled={headsQuery.isPending || heads.length === 0}
                className="mt-1 h-11 w-full rounded-lg border border-slate-300 bg-white px-3"
              >
                <option value="">
                  {headsQuery.isPending ? "Loading heads..." : "Select a head"}
                </option>
                {heads.map((head) => (
                  <option key={head._id || head.name} value={head.name}>
                    {head.name}
                  </option>
                ))}
              </select>
              {heads.length === 0 && !headsQuery.isPending && (
                <span className="mt-1 block text-xs text-slate-500">
                  Add an expense head in the “Expense heads &amp; report” tab
                  first.
                </span>
              )}
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Amount (PKR)
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={expense.amount}
                onChange={(event) =>
                  setExpense({ ...expense, amount: event.target.value })
                }
                className="mt-1 h-11 w-full rounded-lg border border-slate-300 px-3"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Note (optional)
              <textarea
                rows={3}
                value={expense.description}
                onChange={(event) =>
                  setExpense({ ...expense, description: event.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={expenseMutation.isPending}
                onClick={() => setExpenseOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={expenseMutation.isPending || heads.length === 0}
                className="rounded-xl bg-[#103D38] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0b302c] disabled:opacity-60"
              >
                {expenseMutation.isPending ? "Saving..." : "Save expense"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default ExpenseManagement;
