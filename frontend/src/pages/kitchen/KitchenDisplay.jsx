import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FiAlertCircle,
  FiClock,
  FiCoffee,
  FiRefreshCw,
  FiSearch,
  FiWifi,
  FiWifiOff,
} from "react-icons/fi";
import {
  API_URL,
  apiRequest,
  authHeaders,
  getAuthToken,
} from "../../services/api";
import socket from "../../socket/socket";

const emptyOrders = [];
const orderStatuses = ["all", "pending", "confirmed", "preparing", "ready"];
const nextStatuses = {
  pending: ["pending", "preparing"],
  confirmed: ["confirmed", "preparing"],
  preparing: ["preparing", "ready"],
  ready: ["ready", "completed"],
};
const statusStyles = {
  pending: "bg-amber-50 text-amber-700",
  confirmed: "bg-blue-50 text-blue-700",
  preparing: "bg-purple-50 text-purple-700",
  ready: "bg-teal-50 text-teal-700",
  completed: "bg-green-50 text-green-700",
};

function KitchenDisplay({ authRole }) {
  const queryClient = useQueryClient();
  const adminToken = getAuthToken("admin");
  const role = authRole || (adminToken ? "admin" : "staff");
  const token = getAuthToken(role);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [connectionStatus, setConnectionStatus] = useState(
    socket.connected ? "live" : "connecting",
  );

  const ordersQuery = useQuery({
    queryKey: ["kitchen-orders"],
    enabled: Boolean(token),
    queryFn: () =>
      apiRequest(`${API_URL}/api/kitchen/orders`, {
        headers: authHeaders(role),
      }),
  });
  const orders = ordersQuery.data?.orders || emptyOrders;

  const statusMutation = useMutation({
    mutationFn: ({ orderId, orderStatus }) =>
      apiRequest(`${API_URL}/api/kitchen/orders/${orderId}/status`, {
        method: "PATCH",
        headers: {
          ...authHeaders(role),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ orderStatus }),
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["kitchen-orders"] }),
  });

  useEffect(() => {
    const refreshOrders = () =>
      queryClient.invalidateQueries({ queryKey: ["kitchen-orders"] });
    const handleConnect = () => {
      setConnectionStatus("live");
      refreshOrders();
    };
    const handleDisconnect = () => setConnectionStatus("offline");
    const handleConnectError = () => setConnectionStatus("offline");

    socket.on("kitchen:order-updated", refreshOrders);
    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.connect();

    return () => {
      socket.off("kitchen:order-updated", refreshOrders);
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      socket.disconnect();
    };
  }, [queryClient]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesSearch =
        !query ||
        [
          order.orderNumber,
          order.customerName,
          order.tableNumber,
          order.orderType,
          order.orderStatus,
          ...order.items.map((item) => item.name),
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));
      const matchesStatus =
        statusFilter === "all" || order.orderStatus === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  const formatTime = (date) =>
    new Date(date).toLocaleTimeString("en-PK", {
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <div className="min-h-full space-y-6 bg-gray-50/60 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
            <FiCoffee />
            Restaurant Operations
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-teal-950 sm:text-3xl">
            Kitchen Display
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Keep preparation moving and send order progress live to your team.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium ${
              connectionStatus === "live"
                ? "border-green-100 bg-green-50 text-green-700"
                : "border-amber-100 bg-amber-50 text-amber-700"
            }`}
            role="status"
          >
            {connectionStatus === "live" ? <FiWifi /> : <FiWifiOff />}
            {connectionStatus === "live"
              ? "Live updates on"
              : connectionStatus === "offline"
                ? "Offline · live updates paused"
                : "Connecting"}
          </span>
          <button
            type="button"
            onClick={() => ordersQuery.refetch()}
            disabled={ordersQuery.isFetching}
            className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-teal-200 hover:bg-teal-50 disabled:opacity-50"
          >
            <FiRefreshCw className={ordersQuery.isFetching ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
        <div className="relative">
          <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search order, status, table, customer or item..."
            aria-label="Search kitchen orders"
            className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-teal-700"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filter kitchen orders by status"
          className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none focus:border-teal-700"
        >
          {orderStatuses.map((status) => (
            <option key={status} value={status}>
              {status === "all"
                ? "All statuses"
                : status.charAt(0).toUpperCase() + status.slice(1)}
            </option>
          ))}
        </select>
      </div>

      {ordersQuery.error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          <FiAlertCircle className="shrink-0" />
          <span className="flex-1">{ordersQuery.error.message}</span>
          <button
            type="button"
            onClick={() => ordersQuery.refetch()}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {statusMutation.error && (
        <div
          className="flex items-center gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700"
          role="alert"
        >
          <FiAlertCircle className="shrink-0" />
          {statusMutation.error.message}
        </div>
      )}

      {ordersQuery.isPending ? (
        <div className="flex min-h-64 items-center justify-center rounded-2xl border border-gray-100 bg-white text-sm text-gray-500">
          <FiRefreshCw className="mr-2 animate-spin text-teal-800" />
          Loading kitchen orders...
        </div>
      ) : (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold text-gray-900">Kitchen orders</h2>
            <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800">
              {filteredOrders.length}
            </span>
          </div>
          {filteredOrders.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-gray-200 bg-white px-5 py-10 text-center text-sm text-gray-500">
              No orders match your search or status filter.
            </p>
          ) : (
            <div className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredOrders.map((order) => {
                const pending =
                  statusMutation.isPending &&
                  statusMutation.variables?.orderId === order._id;

                return (
                  <article
                    key={order._id}
                    className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-3 border-b border-gray-100 bg-gray-50/70 px-4 py-4">
                      <div className="min-w-0">
                        <p className="truncate font-bold text-teal-950">
                          {order.orderNumber}
                        </p>
                        <p className="mt-1 text-sm text-gray-600">
                          {order.customerName || "Walk-in"}
                        </p>
                        <p className="mt-1 text-xs capitalize text-gray-500">
                          {order.orderType || "dine-in"}
                          {order.tableNumber
                            ? ` · Table ${order.tableNumber}`
                            : ""}
                        </p>
                      </div>
                      <span className="flex shrink-0 items-center gap-1 text-xs text-gray-400">
                        <FiClock />
                        {formatTime(order.createdAt)}
                      </span>
                    </div>

                    <div className="space-y-4 p-4">
                      <div>
                        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
                          Items
                        </h3>
                        <ul className="space-y-3">
                          {order.items.map((item, index) => (
                            <li
                              key={`${item._id || item.menuItem}-${index}`}
                              className="flex gap-3 text-sm"
                            >
                              <span className="flex h-6 min-w-6 items-center justify-center rounded-md bg-teal-50 px-1 text-xs font-bold text-teal-800">
                                {item.quantity}x
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="font-semibold text-gray-800">
                                  {item.name}
                                </p>
                                {(item.size || item.addons?.length > 0) && (
                                  <p className="mt-1 text-xs text-gray-500">
                                    {[
                                      item.size,
                                      ...(item.addons || []).map(
                                        (addon) => addon.name,
                                      ),
                                    ]
                                      .filter(Boolean)
                                      .join(" · ")}
                                  </p>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {order.notes && (
                        <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                          <span className="font-semibold">Note: </span>
                          {order.notes}
                        </p>
                      )}

                      <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
                        <div>
                          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">
                            Status
                          </p>
                          <span
                            className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${
                              statusStyles[order.orderStatus] ||
                              "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {order.orderStatus}
                          </span>
                        </div>
                        <div className="min-w-36">
                          <label
                            htmlFor={`status-${order._id}`}
                            className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-400"
                          >
                            Change status
                          </label>
                          <select
                            id={`status-${order._id}`}
                            value={order.orderStatus}
                            disabled={pending}
                            onChange={(event) =>
                              statusMutation.mutate({
                                orderId: order._id,
                                orderStatus: event.target.value,
                              })
                            }
                            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm capitalize text-gray-700 outline-none focus:border-teal-700 disabled:opacity-50"
                          >
                            {(nextStatuses[order.orderStatus] || [
                              order.orderStatus,
                            ]).map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                          {pending && (
                            <span className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                              <FiRefreshCw className="animate-spin" />
                              Updating...
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default KitchenDisplay;
