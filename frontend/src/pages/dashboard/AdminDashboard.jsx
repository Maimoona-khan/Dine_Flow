import { useQuery } from "@tanstack/react-query";
import {
  FiAlertCircle,
  FiArrowUpRight,
  FiClock,
  FiDollarSign,
  FiPackage,
  FiPlus,
  FiRefreshCw,
  FiShield,
  FiShoppingBag,
  FiTrendingUp,
  FiUsers,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { fetchDashboardStats } from "../../services/dashboardService";
import { canAccessAction, getCurrentAccessUser } from "../../services/roleAccess";

const formatCurrency = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-PK")}`;

const formatDate = (date) => {
  if (!date) return "Date unavailable";
  return new Date(date).toLocaleString("en-PK", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
};

const statusColors = {
  pending: "bg-amber-500",
  confirmed: "bg-blue-500",
  preparing: "bg-violet-500",
  ready: "bg-teal-500",
  completed: "bg-emerald-500",
  cancelled: "bg-rose-500",
};

function AdminDashboard() {
  const navigate = useNavigate();
  const user = getCurrentAccessUser();
  const isAdmin = user?.role === "admin";
  const dashboardQuery = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: fetchDashboardStats,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  });

  const data = dashboardQuery.data;
  const stats = [
    {
      title: "Total Users",
      value: data ? Number(data.totalUsers || 0).toLocaleString("en-PK") : "—",
      detail: "Customers and team members",
      icon: <FiUsers />,
      color: "bg-blue-50 text-blue-700",
      path: isAdmin ? "/users" : null,
    },
    {
      title: "Total Admins",
      value: data ? Number(data.totalAdmins || 0).toLocaleString("en-PK") : "—",
      detail: "Administrator accounts",
      icon: <FiShield />,
      color: "bg-violet-50 text-violet-700",
    },
    {
      title: "Total Orders",
      value: data ? Number(data.totalOrders || 0).toLocaleString("en-PK") : "—",
      detail: "All restaurant orders",
      icon: <FiShoppingBag />,
      color: "bg-amber-50 text-amber-700",
      path: canAccessAction("orders", "view", user) ? "/orders" : null,
    },
    {
      title: "Total Revenue",
      value: data ? formatCurrency(data.totalRevenue) : "—",
      detail: "Collected after refunds",
      icon: <FiDollarSign />,
      color: "bg-emerald-50 text-emerald-700",
      path: canAccessAction("billing", "view", user) ? "/billing" : null,
    },
  ];

  const orderStatuses = Object.entries(data?.orderStatistics || {});
  const maxStatusCount = Math.max(
    1,
    ...orderStatuses.map(([, count]) => Number(count || 0)),
  );
  const updatedAt = dashboardQuery.dataUpdatedAt
    ? formatDate(dashboardQuery.dataUpdatedAt)
    : "";

  const quickActions = [
    canAccessAction("orders", "add", user) && {
      label: "Create an order",
      description: "Choose menu items and customize an order.",
      icon: <FiPlus />,
      path: "/new-order",
      color: "bg-teal-50 text-teal-800",
    },
    canAccessAction("orders", "view", user) && {
      label: "View all orders",
      description: "Track order status and payments.",
      icon: <FiShoppingBag />,
      path: "/orders",
      color: "bg-amber-50 text-amber-800",
    },
    canAccessAction("menu", "view", user) && {
      label: "Manage menu",
      description: "Update menu items and availability.",
      icon: <FiPackage />,
      path: "/menu",
      color: "bg-blue-50 text-blue-800",
    },
    isAdmin && {
      label: "Create admin",
      description: "Add an administrator account.",
      icon: <FiShield />,
      path: "/admin/create",
      color: "bg-violet-50 text-violet-800",
    },
  ].filter(Boolean);

  return (
    <div className="min-h-full space-y-6 bg-gray-50/60 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
            <span className="h-2 w-2 rounded-full bg-teal-600" />
            Restaurant overview
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Live view of your restaurant&apos;s orders, team, and revenue.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="flex items-center justify-end gap-1.5 text-xs font-semibold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Auto-updates every 15 seconds
            </p>
            {updatedAt && (
              <p className="mt-1 text-xs text-gray-400">
                Last updated {updatedAt}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dashboardQuery.refetch()}
            disabled={dashboardQuery.isFetching}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-teal-200 hover:bg-teal-50 disabled:cursor-wait disabled:opacity-60"
          >
            <FiRefreshCw
              className={dashboardQuery.isFetching ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </div>

      {dashboardQuery.error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700"
        >
          <span className="flex items-center gap-2">
            <FiAlertCircle />
            {dashboardQuery.error.message || "Unable to load dashboard data."}
          </span>
          <button
            type="button"
            onClick={() => dashboardQuery.refetch()}
            className="font-semibold underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      )}

      <section
        aria-label="Restaurant statistics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {stats.map((item) => (
          <button
            type="button"
            key={item.title}
            disabled={!item.path}
            onClick={() => item.path && navigate(item.path)}
            className={`w-full rounded-2xl border border-gray-100 bg-white p-5 text-left shadow-sm transition ${
              item.path
                ? "cursor-pointer hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md"
                : "cursor-default"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-gray-500">
                  {item.title}
                </p>
                <p className="mt-3 text-2xl font-bold tracking-tight text-gray-900">
                  {dashboardQuery.isPending ? (
                    <span className="inline-block h-7 w-20 animate-pulse rounded bg-gray-100" />
                  ) : (
                    item.value
                  )}
                </p>
                <p className="mt-2 text-xs text-gray-400">{item.detail}</p>
              </div>
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl ${item.color}`}
              >
                {item.icon}
              </span>
            </div>
            {item.path && (
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-teal-800">
                View details <FiArrowUpRight />
              </span>
            )}
          </button>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.25fr_0.75fr]">
        <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
            <div>
              <h2 className="font-bold text-gray-900">Recent orders</h2>
              <p className="mt-1 text-xs text-gray-500">
                Latest activity from your restaurant
              </p>
            </div>
            {canAccessAction("orders", "view", user) && (
              <button
                type="button"
                onClick={() => navigate("/orders")}
                className="text-sm font-semibold text-teal-800 hover:text-teal-950"
              >
                View all
              </button>
            )}
          </div>

          {dashboardQuery.isPending ? (
            <div className="space-y-4 p-5">
              {[1, 2, 3].map((item) => (
                <div key={item} className="h-12 animate-pulse rounded-lg bg-gray-50" />
              ))}
            </div>
          ) : data?.recentOrders?.length ? (
            <div className="divide-y divide-gray-100">
              {data.recentOrders.map((order) => (
                <button
                  type="button"
                  key={order._id}
                  disabled={!canAccessAction("orders", "view", user)}
                  onClick={() =>
                    canAccessAction("orders", "view", user) &&
                    navigate("/orders")
                  }
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-gray-50 disabled:cursor-default"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gray-900">
                      {order.orderNumber || "Order"}
                      <span className="ml-2 font-normal text-gray-500">
                        {order.customerName || "Walk-in customer"}
                      </span>
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-400">
                      <FiClock />
                      {formatDate(order.createdAt)}
                      <span className="px-0.5">·</span>
                      <span className="capitalize">
                        {(order.orderType || "order").replace("-", " ")}
                      </span>
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="text-sm font-bold text-gray-900">
                      {formatCurrency(order.totalAmount)}
                    </span>
                    <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[10px] font-semibold capitalize text-gray-600">
                      {order.orderStatus || "pending"}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="px-5 py-12 text-center">
              <FiShoppingBag className="mx-auto mb-3 text-3xl text-gray-300" />
              <p className="text-sm font-semibold text-gray-700">
                No orders yet
              </p>
              <p className="mt-1 text-xs text-gray-400">
                New orders will appear here as they come in.
              </p>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-2">
            <FiTrendingUp className="text-teal-700" />
            <div>
              <h2 className="font-bold text-gray-900">Order status</h2>
              <p className="mt-1 text-xs text-gray-500">
                Current status breakdown
              </p>
            </div>
          </div>

          {dashboardQuery.isPending ? (
            <div className="space-y-4">
              {[1, 2, 3, 4].map((item) => (
                <div key={item} className="h-8 animate-pulse rounded bg-gray-50" />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {orderStatuses.map(([status, count]) => (
                <div key={status}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="capitalize text-gray-600">{status}</span>
                    <span className="font-semibold text-gray-800">
                      {Number(count || 0).toLocaleString("en-PK")}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        statusColors[status] || "bg-teal-500"
                      }`}
                      style={{
                        width: `${Math.min(
                          100,
                          (Number(count || 0) / maxStatusCount) * 100,
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {quickActions.length > 0 && (
        <section>
          <div className="mb-3 flex items-center gap-2">
            <FiTrendingUp className="text-teal-700" />
            <h2 className="font-bold text-gray-900">Quick actions</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {quickActions.map((action) => (
              <button
                type="button"
                key={action.label}
                onClick={() => navigate(action.path)}
                className="group flex items-center gap-3 rounded-2xl border border-gray-100 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md"
              >
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg ${action.color}`}
                >
                  {action.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-gray-900">
                    {action.label}
                  </span>
                  <span className="mt-1 block text-xs text-gray-500">
                    {action.description}
                  </span>
                </span>
                <FiArrowUpRight className="shrink-0 text-gray-400 transition group-hover:text-teal-800" />
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default AdminDashboard;
