
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

import {
  FiShoppingBag,
  FiClock,
  FiCheckCircle,
  FiCreditCard,
  FiPlus,
  FiArrowRight,
  FiRefreshCw,
  FiAlertCircle,
} from "react-icons/fi";
import {
  API_URL,
  apiRequest,
  authHeaders,
  getAuthToken,
} from "../../services/api";

const WaiterDashboard = () => {
  const navigate = useNavigate();

  const staffUser = JSON.parse(
    localStorage.getItem("dineflowStaffUser") ||
    sessionStorage.getItem("dineflowStaffUser") ||
    "{}"
  );

  const waiterName = staffUser?.name || "Waiter";

  const token = getAuthToken("staff");
  const dashboardQuery = useQuery({
    queryKey: ["waiter-dashboard"],
    enabled: Boolean(token),
    queryFn: async () => {
      try {
        return await apiRequest(
          `${API_URL}/api/orders/waiter/dashboard`,
          { headers: authHeaders("staff") },
        );
      } catch (error) {
        if (error.status === 401 || error.status === 403) {
          error.message =
            "Your session is invalid or your account does not have waiter access.";
        }
        throw error;
      }
    },
  });
  const loading = dashboardQuery.isPending;
  const errorMessage = dashboardQuery.error?.message;
  const fetchDashboard = () => dashboardQuery.refetch();
  const stats = {
    todayOrders: dashboardQuery.data?.stats?.todayOrders ?? 0,
    activeOrders: dashboardQuery.data?.stats?.activeOrders ?? 0,
    completedOrders: dashboardQuery.data?.stats?.completedOrders ?? 0,
    pendingPayments: dashboardQuery.data?.stats?.pendingPayments ?? 0,
  };
  const recentOrders = dashboardQuery.data?.recentOrders || [];

  useEffect(() => {
    if (!token) {
      navigate("/staff/login", { replace: true });
    }
  }, [token, navigate]);

  const statCards = [
    {
      title: "Today's Orders",
      value: stats.todayOrders,
      icon: FiShoppingBag,
      color: "bg-blue-100 text-blue-600",
    },
    {
      title: "Active Orders",
      value: stats.activeOrders,
      icon: FiClock,
      color: "bg-orange-100 text-orange-600",
    },
    {
      title: "Completed Orders",
      value: stats.completedOrders,
      icon: FiCheckCircle,
      color: "bg-green-100 text-green-600",
    },
    {
      title: "Pending Payments",
      value: stats.pendingPayments,
      icon: FiCreditCard,
      color: "bg-purple-100 text-purple-600",
    },
  ];

  const formatDate = (date) => {
    return new Date(date).toLocaleString("en-PK", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusStyle = (status) => {
    const styles = {
      pending: "bg-yellow-100 text-yellow-700",
      confirmed: "bg-blue-100 text-blue-700",
      preparing: "bg-orange-100 text-orange-700",
      ready: "bg-purple-100 text-purple-700",
      completed: "bg-green-100 text-green-700",
      cancelled: "bg-red-100 text-red-700",
    };

    return styles[status] || "bg-gray-100 text-gray-600";
  };

  return (
    <div className="space-y-8">

      {/* Welcome Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">
            Waiter Dashboard
          </p>

          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 mt-1">
            Welcome, {waiterName}!
          </h1>

          <p className="text-gray-500 mt-2">
            Manage your orders and serve customers efficiently.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={fetchDashboard}
            disabled={loading}
            className="flex items-center justify-center gap-2 bg-white border border-gray-200 text-gray-700 px-4 py-3 rounded-xl hover:bg-gray-50 transition"
          >
            <FiRefreshCw
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            onClick={() => navigate("/waiter/new-order")}
            className="flex items-center justify-center gap-2 bg-[#103D38] hover:bg-[#0b302c] text-white px-5 py-3 rounded-xl font-medium transition"
          >
            <FiPlus size={18} />
            Create New Order
          </button>
        </div>
      </div>

      {/* Error */}
      {errorMessage && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl flex items-center gap-3">
          <FiAlertCircle size={20} />

          <div className="flex-1 text-sm">
            {errorMessage}
          </div>

          <button
            onClick={fetchDashboard}
            className="font-semibold text-sm"
          >
            Retry
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {statCards.map((item, index) => {
          const Icon = item.icon;

          return (
            <div
              key={index}
              className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">
                    {item.title}
                  </p>

                  <h2 className="text-3xl font-bold text-gray-800 mt-3">
                    {loading ? "—" : item.value}
                  </h2>
                </div>

                <div className={`p-4 rounded-xl ${item.color}`}>
                  <Icon size={23} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-xl font-bold text-gray-800 mb-4">
          Quick Actions
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

          <button
            onClick={() => navigate("/waiter/new-order")}
            className="bg-white border border-gray-100 shadow-sm rounded-2xl p-6 text-left hover:shadow-md transition group"
          >
            <div className="flex items-center justify-between">
              <div className="bg-[#e7f1ef] text-[#103D38] p-4 rounded-xl">
                <FiPlus size={24} />
              </div>

              <FiArrowRight
                className="text-gray-400 group-hover:text-[#103D38]"
                size={20}
              />
            </div>

            <h3 className="font-bold text-lg text-gray-800 mt-5">
              Create New Order
            </h3>

            <p className="text-sm text-gray-500 mt-2">
              Take a dine-in or takeaway order.
            </p>
          </button>

          <button
            onClick={() => navigate("/waiter/orders")}
            className="bg-white border border-gray-100 shadow-sm rounded-2xl p-6 text-left hover:shadow-md transition group"
          >
            <div className="flex items-center justify-between">
              <div className="bg-orange-100 text-orange-600 p-4 rounded-xl">
                <FiShoppingBag size={24} />
              </div>

              <FiArrowRight
                className="text-gray-400 group-hover:text-[#103D38]"
                size={20}
              />
            </div>

            <h3 className="font-bold text-lg text-gray-800 mt-5">
              View My Orders
            </h3>

            <p className="text-sm text-gray-500 mt-2">
              Check order progress and payment status.
            </p>
          </button>

        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">

        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-bold text-gray-800">
              Recent Orders
            </h2>

            <p className="text-sm text-gray-500 mt-1">
              Your latest customer orders
            </p>
          </div>

          <button
            onClick={() => navigate("/waiter/orders")}
            className="text-sm text-[#103D38] font-semibold"
          >
            View All
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12 text-gray-400">
            Loading orders...
          </div>
        ) : recentOrders.length === 0 ? (
          <div className="text-center py-12">
            <div className="bg-gray-100 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3">
              <FiShoppingBag className="text-gray-400" size={24} />
            </div>

            <p className="font-medium text-gray-700">
              No orders yet
            </p>

            <p className="text-sm text-gray-400 mt-1">
              Your recent orders will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-100 text-sm text-gray-500">
                  <th className="py-3 pr-4">Order</th>
                  <th className="py-3 pr-4">Customer</th>
                  <th className="py-3 pr-4">Type</th>
                  <th className="py-3 pr-4">Amount</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3">Date</th>
                </tr>
              </thead>

              <tbody>
                {recentOrders.map((order) => (
                  <tr
                    key={order._id}
                    className="border-b border-gray-50 hover:bg-gray-50"
                  >
                    <td className="py-4 pr-4 font-semibold text-gray-800">
                      {order.orderNumber}
                    </td>

                    <td className="py-4 pr-4 text-gray-700">
                      {order.customerName}
                    </td>

                    <td className="py-4 pr-4 text-gray-600 capitalize">
                      {order.orderType}
                    </td>

                    <td className="py-4 pr-4 font-medium text-gray-800">
                      Rs. {Number(order.totalAmount).toLocaleString()}
                    </td>

                    <td className="py-4 pr-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${getStatusStyle(order.orderStatus)}`}
                      >
                        {order.orderStatus}
                      </span>
                    </td>

                    <td className="py-4 text-sm text-gray-500 whitespace-nowrap">
                      {formatDate(order.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

    </div>
  );
};

export default WaiterDashboard;
