
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  FiArrowLeft,
  FiSearch,
  FiRefreshCw,
  FiEye,
  FiX,
  FiShoppingBag,
  FiClock,
  FiCheckCircle,
  FiAlertCircle,
  FiCalendar,
  FiUser,
  FiPhone,
  FiCreditCard,
  FiMapPin,
} from "react-icons/fi";
import {
  API_URL,
  apiRequest,
  authHeaders,
  getAuthToken,
} from "../../services/api";

const statusStyles = {
  pending: "bg-yellow-100 text-yellow-700",
  confirmed: "bg-blue-100 text-blue-700",
  preparing: "bg-orange-100 text-orange-700",
  ready: "bg-green-100 text-green-700",
  completed: "bg-gray-100 text-gray-700",
  cancelled: "bg-red-100 text-red-700",
};
const emptyOrders = [];

function WaiterOrders() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState(null);

  const token = getAuthToken("staff");
  const ordersQuery = useQuery({
    queryKey: ["waiter-orders"],
    enabled: Boolean(token),
    queryFn: async () => {
      let data;
      try {
        data = await apiRequest(`${API_URL}/api/orders`, {
          headers: authHeaders("staff"),
        });
      } catch (error) {
        if (error.status === 401 || error.status === 403) {
          error.message = "Your session has expired. Please log in again.";
        }
        throw error;
      }
      return data.orders || [];
    },
  });
  const orders = ordersQuery.data || emptyOrders;
  const loading = ordersQuery.isPending;
  const refreshing = ordersQuery.isFetching && !ordersQuery.isPending;
  const fetchOrders = () => ordersQuery.refetch();
  const errorMessage = ordersQuery.error?.message;

  useEffect(() => {
    if (!token) navigate("/staff/login");
  }, [token, navigate]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesSearch =
        order.orderNumber
          ?.toLowerCase()
          .includes(search.toLowerCase()) ||
        order.customerName
          ?.toLowerCase()
          .includes(search.toLowerCase()) ||
        order.customerPhone?.includes(search);

      const matchesStatus =
        statusFilter === "all" ||
        order.orderStatus === statusFilter;

      const matchesType =
        typeFilter === "all" ||
        order.orderType === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [orders, search, statusFilter, typeFilter]);

  const stats = {
    total: orders.length,
    active: orders.filter((order) =>
      ["pending", "confirmed", "preparing", "ready"].includes(
        order.orderStatus
      )
    ).length,
    completed: orders.filter(
      (order) => order.orderStatus === "completed"
    ).length,
    pendingPayment: orders.filter(
      (order) => order.paymentStatus === "pending"
    ).length,
  };

  const formatPrice = (amount) =>
    `Rs. ${Number(amount || 0).toLocaleString("en-PK")}`;

  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleString("en-PK", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const openOrder = (order) => {
    setSelectedOrder(order);
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <FiRefreshCw className="mx-auto mb-3 animate-spin text-3xl text-[#103D38]" />
          <p className="text-gray-500">Loading your orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      {/* HEADER */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            onClick={() => navigate("/waiter/dashboard")}
            className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-[#103D38]"
          >
            <FiArrowLeft /> Back to Dashboard
          </button>

          <h1 className="text-2xl font-bold text-gray-800 sm:text-3xl">
            My Orders
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            View and track the orders created by you.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => navigate("/waiter/new-order")}
            className="rounded-xl bg-[#103D38] px-4 py-3 text-sm font-semibold text-white hover:bg-[#174f48]"
          >
            + New Order
          </button>

          <button
            onClick={() => fetchOrders(true)}
            disabled={refreshing}
            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            <FiRefreshCw className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {/* ERROR */}
      {errorMessage && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <FiAlertCircle />
          <span>{errorMessage}</span>

          <button
            onClick={() => fetchOrders(true)}
            className="ml-auto font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* STATS */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Total Orders",
            value: stats.total,
            icon: <FiShoppingBag />,
            color: "bg-blue-50 text-blue-600",
          },
          {
            label: "Active Orders",
            value: stats.active,
            icon: <FiClock />,
            color: "bg-orange-50 text-orange-600",
          },
          {
            label: "Completed",
            value: stats.completed,
            icon: <FiCheckCircle />,
            color: "bg-green-50 text-green-600",
          },
          {
            label: "Pending Payments",
            value: stats.pendingPayment,
            icon: <FiCreditCard />,
            color: "bg-purple-50 text-purple-600",
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{stat.label}</p>
                <h2 className="mt-2 text-2xl font-bold text-gray-800">
                  {stat.value}
                </h2>
              </div>

              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl text-xl ${stat.color}`}
              >
                {stat.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* FILTERS */}
      <div className="mb-5 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order, customer or phone..."
              className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-[#103D38]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#103D38]"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="preparing">Preparing</option>
            <option value="ready">Ready</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#103D38]"
          >
            <option value="all">All Order Types</option>
            <option value="dine-in">Dine-in</option>
            <option value="takeaway">Takeaway</option>
          </select>
        </div>
      </div>

      {/* ORDERS TABLE */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-100 p-5">
          <div>
            <h2 className="font-bold text-gray-800">Order History</h2>
            <p className="mt-1 text-xs text-gray-500">
              {filteredOrders.length} orders found
            </p>
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <FiShoppingBag className="mx-auto mb-3 text-4xl text-gray-300" />

            <h3 className="font-bold text-gray-700">
              No orders found
            </h3>

            <p className="mt-1 text-sm text-gray-400">
              Try changing your filters or create a new order.
            </p>

            <button
              onClick={() => navigate("/waiter/new-order")}
              className="mt-5 rounded-xl bg-[#103D38] px-5 py-3 text-sm font-semibold text-white"
            >
              Create New Order
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4">Order</th>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Type</th>
                  <th className="px-5 py-4">Amount</th>
                  <th className="px-5 py-4">Payment</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Details</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredOrders.map((order) => (
                  <tr
                    key={order._id}
                    className="transition hover:bg-gray-50"
                  >
                    <td className="px-5 py-4">
                      <span className="font-bold text-[#103D38]">
                        {order.orderNumber || "Order"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-700">
                        {order.customerName}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        {order.customerPhone}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-semibold capitalize text-gray-600">
                        {order.orderType}
                      </span>
                    </td>

                    <td className="px-5 py-4 font-semibold text-gray-700">
                      {formatPrice(order.totalAmount)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${
                          order.paymentStatus === "paid"
                            ? "bg-green-100 text-green-700"
                            : "bg-orange-100 text-orange-700"
                        }`}
                      >
                        {order.paymentStatus || "pending"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${
                          statusStyles[order.orderStatus] ||
                          "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {order.orderStatus}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-xs text-gray-500">
                      {formatDate(order.createdAt)}
                    </td>

                    <td className="px-5 py-4">
                      <button
                        onClick={() => openOrder(order)}
                        className="flex items-center gap-2 rounded-lg bg-[#e9f2ef] px-3 py-2 text-xs font-semibold text-[#103D38] hover:bg-[#dcebe6]"
                      >
                        <FiEye /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ORDER DETAILS MODAL */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 flex items-center justify-between border-b border-gray-100 bg-white p-5">
              <div>
                <h2 className="text-lg font-bold text-gray-800">
                  Order Details
                </h2>
                <p className="mt-1 text-sm text-[#103D38]">
                  {selectedOrder.orderNumber}
                </p>
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg bg-gray-100 p-2 text-gray-600 hover:bg-gray-200"
              >
                <FiX />
              </button>
            </div>

            <div className="space-y-5 p-5">
              {/* CUSTOMER */}
              <div className="grid gap-4 rounded-xl bg-gray-50 p-4 sm:grid-cols-2">
                <div>
                  <p className="mb-1 flex items-center gap-2 text-xs text-gray-400">
                    <FiUser /> Customer
                  </p>
                  <p className="font-semibold text-gray-800">
                    {selectedOrder.customerName}
                  </p>
                </div>

                <div>
                  <p className="mb-1 flex items-center gap-2 text-xs text-gray-400">
                    <FiPhone /> Phone
                  </p>
                  <p className="font-semibold text-gray-800">
                    {selectedOrder.customerPhone}
                  </p>
                </div>

                <div>
                  <p className="mb-1 flex items-center gap-2 text-xs text-gray-400">
                    <FiShoppingBag /> Order Type
                  </p>
                  <p className="font-semibold capitalize text-gray-800">
                    {selectedOrder.orderType}
                  </p>
                </div>

                {selectedOrder.orderType === "dine-in" && (
                  <div>
                    <p className="mb-1 flex items-center gap-2 text-xs text-gray-400">
                      <FiMapPin /> Table
                    </p>
                    <p className="font-semibold text-gray-800">
                      {selectedOrder.tableNumber || "-"}
                    </p>
                  </div>
                )}

                <div>
                  <p className="mb-1 flex items-center gap-2 text-xs text-gray-400">
                    <FiCalendar /> Date
                  </p>
                  <p className="font-semibold text-gray-800">
                    {formatDate(selectedOrder.createdAt)}
                  </p>
                </div>

                <div>
                  <p className="mb-1 flex items-center gap-2 text-xs text-gray-400">
                    <FiCreditCard /> Payment
                  </p>
                  <p className="font-semibold capitalize text-gray-800">
                    {selectedOrder.paymentMethod} (
                    {selectedOrder.paymentStatus})
                  </p>
                </div>
              </div>

              {/* ITEMS */}
              <div>
                <h3 className="mb-3 font-bold text-gray-800">
                  Ordered Items
                </h3>

                <div className="overflow-hidden rounded-xl border border-gray-100">
                  {selectedOrder.items?.map((item, index) => (
                    <div
                      key={item._id || index}
                      className="flex items-start justify-between gap-3 border-b border-gray-100 p-4 last:border-0"
                    >
                      <div>
                        <p className="font-semibold text-gray-800">
                          {item.name}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          Quantity: {item.quantity}
                          {item.size && ` • Size: ${item.size}`}
                        </p>

                        {item.addons?.length > 0 && (
                          <p className="mt-1 text-xs text-gray-500">
                            Add-ons:{" "}
                            {item.addons
                              .map((addon) => addon.name)
                              .join(", ")}
                          </p>
                        )}
                      </div>

                      <p className="whitespace-nowrap font-semibold text-gray-800">
                        {formatPrice(item.subtotal)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* STATUS */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gray-50 p-4">
                <div>
                  <p className="text-xs text-gray-400">Order Status</p>
                  <span
                    className={`mt-2 inline-block rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${
                      statusStyles[selectedOrder.orderStatus] ||
                      "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {selectedOrder.orderStatus}
                  </span>
                </div>

                <div className="text-right">
                  <p className="text-xs text-gray-400">Total Amount</p>
                  <p className="mt-1 text-xl font-bold text-[#103D38]">
                    {formatPrice(selectedOrder.totalAmount)}
                  </p>
                </div>
              </div>

              {selectedOrder.notes && (
                <div className="rounded-xl border border-gray-100 p-4">
                  <p className="mb-1 text-xs font-semibold text-gray-400">
                    ORDER NOTES
                  </p>
                  <p className="text-sm text-gray-700">
                    {selectedOrder.notes}
                  </p>
                </div>
              )}
            </div>

            <div className="border-t border-gray-100 p-5">
              <button
                onClick={() => setSelectedOrder(null)}
                className="w-full rounded-xl bg-[#103D38] py-3 font-semibold text-white hover:bg-[#174f48]"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default WaiterOrders;
