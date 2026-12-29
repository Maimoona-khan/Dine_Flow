
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FiSearch,
  FiRefreshCw,
  FiEye,
  FiTrash2,
  FiX,
  FiShoppingBag,
  FiClock,
  FiCheckCircle,
  FiTruck,
  FiPlus,
  FiMinus,
  FiDollarSign,
  FiUser,
  FiShoppingCart,
  FiEdit2,
} from "react-icons/fi";
import Swal from "sweetalert2";
import { API_URL, apiRequest, authHeaders } from "../../services/api";
import { canAccessAction, getCurrentAccessUser } from "../../services/roleAccess";
import { getMenuItemBasePrice } from "../../services/menuPricing";

const API = `${API_URL}/api`;
const emptyList = [];

const orderStatuses = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
  "cancelled",
];

const paymentStatuses = [
  "pending",
  "failed",
];

const emptyOrderForm = {
  customerName: "",
  customerPhone: "",
  orderType: "dine-in",
  tableNumber: "",
  deliveryAddress: "",
  paymentMethod: "cash",
  notes: "",
};

const createEmptyItem = () => ({
  menuItem: "",
  quantity: 1,
  size: "",
  addons: [],
});

function ManageOrders() {
  const navigate = useNavigate();
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // Create Order States
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [editingOrderId, setEditingOrderId] = useState(null);

  const [orderForm, setOrderForm] = useState(emptyOrderForm);
  const [orderItems, setOrderItems] = useState([createEmptyItem()]);

  const ordersQuery = useQuery({
    queryKey: ["orders"],
    queryFn: () =>
      apiRequest(`${API}/orders`, { headers: authHeaders() }),
  });
  const menuQuery = useQuery({
    queryKey: ["order-creation-menu"],
    enabled: showCreateModal,
    queryFn: async () => {
      const data = await apiRequest(`${API}/menu`, {
        headers: authHeaders(),
      });
      const items =
        data.menuItems || data.menu || data.items || data.data || [];
      return Array.isArray(items)
        ? items.filter((item) => item.isAvailable !== false)
        : [];
    },
  });
  const queryClient = useQueryClient();
  const orderMutation = useMutation({
    mutationFn: ({ endpoint, options }) => apiRequest(endpoint, options),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["orders"] }),
  });
  const orders = ordersQuery.data?.orders || emptyList;
  const menuItems = menuQuery.data || emptyList;
  const loading = ordersQuery.isPending;
  const menuLoading = menuQuery.isFetching;
  const menuError = menuQuery.error?.message || "";
  const displayError = error || ordersQuery.error?.message;
  const fetchOrders = ordersQuery.refetch;
  const currentUser = getCurrentAccessUser();
  const canCreateOrder = canAccessAction("orders", "add", currentUser);
  const canManageOrders =
    ["admin", "manager"].includes(currentUser?.role) ||
    Boolean(currentUser?.accessRole);
  const canEditOrders =
    canManageOrders && canAccessAction("orders", "edit", currentUser);
  const canCancelOrders =
    canManageOrders && canAccessAction("orders", "cancel", currentUser);
  const canDeleteOrders =
    canManageOrders && canAccessAction("orders", "delete", currentUser);
  const canUpdatePayments =
    canManageOrders && canAccessAction("orders", "payment", currentUser);

  const openEditModal = (order) => {
    setEditingOrderId(order._id);
    setOrderForm({
      customerName: order.customerName || "",
      customerPhone: order.customerPhone || "",
      orderType: order.orderType || "dine-in",
      tableNumber: order.tableNumber || "",
      deliveryAddress: order.deliveryAddress || "",
      paymentMethod: order.paymentMethod || "cash",
      notes: order.notes || "",
    });
    setOrderItems(
      (order.items || []).map((item) => ({
        menuItem:
          typeof item.menuItem === "object"
            ? item.menuItem?._id || ""
            : item.menuItem || "",
        quantity: item.quantity,
        size: item.size || "",
        addons: (item.addons || []).map((addon) =>
          typeof addon === "string" ? addon : addon.name,
        ),
      })),
    );
    setSelectedOrder(null);
    setShowCreateModal(true);
  };

  const isOrderEditable = (order) =>
    canEditOrders &&
    ["pending", "confirmed"].includes(order.orderStatus) &&
    ["pending", "failed"].includes(order.paymentStatus) &&
    !order.cashCollectedAtOrder &&
    Number(order.cashCollectedAmount || 0) === 0;

  // Search and filtering
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        order.orderNumber?.toLowerCase().includes(searchText) ||
        order.customerName?.toLowerCase().includes(searchText) ||
        order.customerPhone?.includes(searchText);

      const matchesStatus =
        statusFilter === "all" ||
        order.orderStatus === statusFilter;

      const matchesType =
        typeFilter === "all" ||
        order.orderType === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [orders, search, statusFilter, typeFilter]);

  // Statistics
  const totalOrders = orders.length;

  const pendingOrders = orders.filter(
    (order) => order.orderStatus === "pending"
  ).length;

  const preparingOrders = orders.filter(
    (order) => order.orderStatus === "preparing"
  ).length;

  const completedOrders = orders.filter(
    (order) => order.orderStatus === "completed"
  ).length;

  const totalRevenue = orders
    .filter((order) => order.paymentStatus === "paid")
    .reduce((total, order) => total + Number(order.totalAmount || 0), 0);

  // Format price
  const formatPrice = (price) =>
    `Rs. ${Number(price || 0).toLocaleString("en-PK")}`;

  // Format date
  const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleString("en-PK", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Status colors
  const getStatusStyle = (status) => {
    const styles = {
      pending: "bg-amber-50 text-amber-700 border-amber-100",
      confirmed: "bg-blue-50 text-blue-700 border-blue-100",
      preparing: "bg-purple-50 text-purple-700 border-purple-100",
      ready: "bg-teal-50 text-teal-700 border-teal-100",
      completed: "bg-green-50 text-green-700 border-green-100",
      cancelled: "bg-red-50 text-red-700 border-red-100",
    };

    return styles[status] || "bg-gray-50 text-gray-600 border-gray-100";
  };

  const getPaymentStyle = (status) => {
    const styles = {
      pending: "bg-amber-50 text-amber-700",
      partially_paid: "bg-yellow-50 text-yellow-700",
      paid: "bg-green-50 text-green-700",
      failed: "bg-red-50 text-red-700",
      partially_refunded: "bg-orange-50 text-orange-700",
      refunded: "bg-purple-50 text-purple-700",
    };

    return styles[status] || "bg-gray-50 text-gray-600";
  };

  // Update order status
  const handleStatusChange = async (orderId, orderStatus) => {
    try {
      setUpdatingId(orderId);

      const data = await orderMutation.mutateAsync({
        endpoint: `${API}/orders/${orderId}/status`,
        options: {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ orderStatus }),
        },
      });

      setSelectedOrder((prev) =>
        prev?._id === orderId
          ? { ...prev, orderStatus: data.order.orderStatus }
          : prev
      );

      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: "Order status updated",
        showConfirmButton: false,
        timer: 2000,
      });
    } catch (err) {
      Swal.fire("Error", err.message, "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCancelOrder = async (orderId) => {
    const result = await Swal.fire({
      title: "Cancel this order?",
      text: "This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#991b1b",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Cancel Order",
    });

    if (result.isConfirmed) {
      await handleStatusChange(orderId, "cancelled");
    }
  };

  // Update payment status
  const handlePaymentChange = async (orderId, paymentStatus) => {
    try {
      setUpdatingId(orderId);

      const data = await orderMutation.mutateAsync({
        endpoint: `${API}/orders/${orderId}/payment`,
        options: {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ paymentStatus }),
        },
      });

      setSelectedOrder((prev) =>
        prev?._id === orderId
          ? { ...prev, paymentStatus: data.order.paymentStatus }
          : prev
      );

      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: "Payment status updated",
        showConfirmButton: false,
        timer: 2000,
      });
    } catch (err) {
      Swal.fire("Error", err.message, "error");
    } finally {
      setUpdatingId(null);
    }
  };

  // Delete order
  const handleDelete = async (orderId) => {
    const result = await Swal.fire({
      title: "Delete Order?",
      text: "Are you sure you want to delete this order?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#991b1b",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, delete it",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      setDeletingId(orderId);

      await orderMutation.mutateAsync({
        endpoint: `${API}/orders/${orderId}`,
        options: { method: "DELETE", headers: authHeaders() },
      });

      if (selectedOrder?._id === orderId) {
        setSelectedOrder(null);
      }

      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: "Order deleted successfully",
        showConfirmButton: false,
        timer: 2000,
      });
    } catch (err) {
      Swal.fire("Error", err.message, "error");
    } finally {
      setDeletingId(null);
    }
  };

  // Update create order form
  const handleFormChange = (e) => {
    const { name, value } = e.target;

    setOrderForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Update a selected order item
  const updateOrderItem = (index, field, value) => {
    setOrderItems((prev) =>
      prev.map((item, i) =>
        i === index
          ? {
              ...item,
              [field]: value,
              ...(field === "menuItem"
                ? { size: "", addons: [] }
                : {}),
            }
          : item
      )
    );
  };

  const addOrderItem = () => {
    setOrderItems((prev) => [...prev, createEmptyItem()]);
  };

  const removeOrderItem = (index) => {
    setOrderItems((prev) =>
      prev.length === 1
        ? prev
        : prev.filter((_, i) => i !== index)
    );
  };

  const getSelectedMenuItem = (item) =>
    menuItems.find((menu) => menu._id === item.menuItem);

  // Calculate an item's price for the preview
  const getItemUnitPrice = (item) => {
    const menu = getSelectedMenuItem(item);

    if (!menu) return 0;

    const price = getMenuItemBasePrice(
      menu,
      orderForm.orderType,
      item.size,
    );

    const addonTotal = (item.addons || []).reduce((total, addonName) => {
      const addon = menu.addons?.find(
        (a) => a.name === addonName
      );

      return total + Number(addon?.price || 0);
    }, 0);

    return price + addonTotal;
  };

  const getOrderTotal = () =>
    orderItems.reduce((total, item) => {
      return total + getItemUnitPrice(item) * Number(item.quantity || 1);
    }, 0);

  // Create order
  const handleCreateOrder = async (e) => {
    e.preventDefault();

    if (!orderForm.customerName.trim() || !orderForm.customerPhone.trim()) {
      Swal.fire("Required Fields", "Please enter customer name and phone number.", "warning");
      return;
    }

    if (
      orderForm.orderType === "dine-in" &&
      !orderForm.tableNumber.trim()
    ) {
      Swal.fire("Table Number Required", "Please enter the table number.", "warning");
      return;
    }

    if (
      orderForm.orderType === "delivery" &&
      !orderForm.deliveryAddress.trim()
    ) {
      Swal.fire("Address Required", "Please enter the delivery address.", "warning");
      return;
    }

    for (const item of orderItems) {
      const menu = getSelectedMenuItem(item);

      if (!menu) {
        Swal.fire("Menu Item Required", "Please select a menu item for every order row.", "warning");
        return;
      }

      if (menu.sizesEnabled && !item.size) {
        Swal.fire("Size Required", `Please select a size for ${menu.name}.`, "warning");
        return;
      }

      if (Number(item.quantity) < 1 || !Number.isInteger(Number(item.quantity))) {
        Swal.fire("Invalid Quantity", "Quantity must be at least 1.", "warning");
        return;
      }
    }

    try {
      setCreatingOrder(true);

      const payload = {
        customerName: orderForm.customerName.trim(),
        customerPhone: orderForm.customerPhone.trim(),
        items: orderItems.map((item) => ({
          menuItem: item.menuItem,
          quantity: Number(item.quantity),
          size: item.size,
          addons: item.addons.map((name) => ({ name })),
        })),
        orderType: orderForm.orderType,
        tableNumber:
          orderForm.orderType === "dine-in"
            ? orderForm.tableNumber.trim()
            : "",
        deliveryAddress:
          orderForm.orderType === "delivery"
            ? orderForm.deliveryAddress.trim()
            : "",
        paymentMethod: orderForm.paymentMethod,
        notes: orderForm.notes.trim(),
      };

      const isEditing = Boolean(editingOrderId);
      const data = await orderMutation.mutateAsync({
        endpoint: isEditing
          ? `${API}/orders/${editingOrderId}`
          : `${API}/orders`,
        options: {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify(payload),
        },
      });

      setShowCreateModal(false);
      setEditingOrderId(null);
      setOrderForm(emptyOrderForm);
      setOrderItems([createEmptyItem()]);
      setSelectedOrder(null);

      Swal.fire({
        icon: "success",
        title: isEditing ? "Order Updated!" : "Order Created!",
        text: isEditing
          ? `Order ${data.order?.orderNumber || ""} has been updated successfully.`
          : `Order ${data.order?.orderNumber || ""} has been created successfully.`,
        confirmButtonColor: "#115e59",
      });
    } catch (err) {
      Swal.fire(
        editingOrderId ? "Unable to Update Order" : "Unable to Create Order",
        err.message,
        "error",
      );
    } finally {
      setCreatingOrder(false);
    }
  };

  return (
    <div className="min-h-full space-y-6 bg-gray-50/60 p-4 sm:p-6 lg:p-8">

      {/* Page Heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
            <span className="h-2 w-2 rounded-full bg-teal-600" />
            Restaurant Operations
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-teal-950 sm:text-3xl">
            Order Management
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Manage customer orders, payments and order progress.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            onClick={fetchOrders}
            disabled={loading}
            className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-teal-200 hover:bg-teal-50 disabled:opacity-50"
          >
            <FiRefreshCw className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          {canCreateOrder && (
            <button
              onClick={() => navigate("/new-order")}
              className="flex items-center justify-center gap-2 rounded-xl bg-teal-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
            >
              <FiPlus size={18} />
              Create Order
            </button>
          )}
        </div>
      </div>

      {/* Error */}
      {displayError && (
        <div className="flex items-center justify-between rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          {displayError}
          <button onClick={() => setError("")}>
            <FiX />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Total Orders"
          value={totalOrders}
          icon={<FiShoppingBag />}
          color="teal"
        />

        <StatCard
          title="Pending Orders"
          value={pendingOrders}
          icon={<FiClock />}
          color="orange"
        />

        <StatCard
          title="Preparing Orders"
          value={preparingOrders}
          icon={<FiTruck />}
          color="blue"
        />

        <StatCard
          title="Completed Orders"
          value={completedOrders}
          icon={<FiCheckCircle />}
          color="green"
        />

        <StatCard
          title="Paid Revenue"
          value={formatPrice(totalRevenue)}
          icon={<FiDollarSign />}
          color="purple"
          smallValue
        />
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4">
          <h2 className="font-bold text-gray-900">Find Orders</h2>
          <p className="mt-1 text-xs text-gray-500">
            Search and filter your restaurant orders.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative">
            <FiSearch
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              size={18}
            />

            <input
              type="text"
              placeholder="Search order or customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-teal-700 focus:bg-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700 outline-none focus:border-teal-700"
          >
            <option value="all">All Order Statuses</option>
            {orderStatuses.map((status) => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700 outline-none focus:border-teal-700"
          >
            <option value="all">All Order Types</option>
            <option value="dine-in">Dine-in</option>
            <option value="takeaway">Takeaway</option>
            <option value="delivery">Delivery</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-2 border-b border-gray-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-bold text-gray-900">All Orders</h2>
            <p className="mt-1 text-sm text-gray-500">
              Showing {filteredOrders.length} of {orders.length} orders
            </p>
          </div>

          <span className="w-fit rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800">
            Live Order List
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-gray-500">
            Loading orders...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-12 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
              <FiShoppingBag size={26} />
            </div>

            <h3 className="font-semibold text-gray-800">
              No orders found
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              Create your first order or adjust your search filters.
            </p>

            {orders.length === 0 && canCreateOrder && (
              <button
                onClick={() => navigate("/new-order")}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-teal-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
              >
                <FiPlus />
                Create First Order
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left">
              <thead className="bg-gray-50">
                <tr className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  <th className="px-5 py-4">Order</th>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Order Type</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Total</th>
                  <th className="px-5 py-4">Payment</th>
                  <th className="px-5 py-4">Order Status</th>
                  <th className="px-5 py-4 text-center">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredOrders.map((order) => (
                  <tr
                    key={order._id}
                    className="transition hover:bg-gray-50/70"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-teal-900">
                        {order.orderNumber || "N/A"}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        {order.items?.length || 0} item(s)
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-800">
                        {order.customerName}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {order.customerPhone}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-medium capitalize text-gray-700">
                        {order.orderType || "dine-in"}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-600">
                      {formatDate(order.createdAt)}
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-bold text-gray-900">
                        {formatPrice(order.totalAmount)}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${getPaymentStyle(
                          order.paymentStatus
                        )}`}
                      >
                        {order.paymentStatus || "pending"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex flex-col items-start gap-2">
                        <span
                          className={`rounded-lg border px-2.5 py-2 text-xs font-semibold capitalize ${getStatusStyle(
                            order.orderStatus,
                          )}`}
                        >
                          {order.orderStatus}
                        </span>
                        {canCancelOrders && order.orderStatus !== "cancelled" && (
                          <button
                            type="button"
                            disabled={updatingId === order._id}
                            onClick={() => handleCancelOrder(order._id)}
                            className="text-xs font-semibold text-red-700 hover:underline disabled:opacity-50"
                          >
                            Cancel order
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          title="View order details"
                          className="rounded-lg border border-blue-100 bg-blue-50 p-2.5 text-blue-600 transition hover:bg-blue-600 hover:text-white"
                        >
                          <FiEye size={16} />
                        </button>

                        {canDeleteOrders && (
                          <button
                            type="button"
                            disabled={deletingId === order._id}
                            onClick={() => handleDelete(order._id)}
                            title="Delete order"
                            className="rounded-lg border border-red-100 bg-red-50 p-2.5 text-red-600 transition hover:bg-red-600 hover:text-white disabled:opacity-50"
                          >
                            <FiTrash2 size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Order Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-gray-950/60 p-3 backdrop-blur-sm sm:p-5">
          <div className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">

            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 sm:px-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                  {editingOrderId ? "Edit Transaction" : "New Transaction"}
                </p>
                <h2 className="mt-1 text-xl font-bold text-teal-950">
                  {editingOrderId ? "Edit Order" : "Create New Order"}
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  {editingOrderId
                    ? "Update customer information and order items."
                    : "Add customer information and select menu items."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingOrderId(null);
                }}
                className="rounded-xl p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
              >
                <FiX size={21} />
              </button>
            </div>

            <form onSubmit={handleCreateOrder}>
              <div className="max-h-[72vh] space-y-6 overflow-y-auto p-5 sm:p-6">

                {/* Customer Information */}
                <section>
                  <SectionHeading
                    icon={<FiUser />}
                    title="Customer Information"
                    subtitle="Enter the customer's contact details."
                  />

                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField label="Customer Name" required>
                      <input
                        name="customerName"
                        value={orderForm.customerName}
                        onChange={handleFormChange}
                        placeholder="Enter customer name"
                        required
                        className="form-input"
                      />
                    </FormField>

                    <FormField label="Phone Number" required>
                      <input
                        name="customerPhone"
                        type="tel"
                        value={orderForm.customerPhone}
                        onChange={handleFormChange}
                        placeholder="03XXXXXXXXX"
                        required
                        className="form-input"
                      />
                    </FormField>
                  </div>
                </section>

                {/* Order Type */}
                <section>
                  <SectionHeading
                    icon={<FiShoppingCart />}
                    title="Order Information"
                    subtitle="Choose how the customer will receive the order."
                  />

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {[
                      { value: "dine-in", label: "Dine-in" },
                      { value: "takeaway", label: "Takeaway" },
                      { value: "delivery", label: "Delivery" },
                    ].map((type) => (
                      <button
                        type="button"
                        key={type.value}
                        onClick={() =>
                          setOrderForm((prev) => ({
                            ...prev,
                            orderType: type.value,
                          }))
                        }
                        className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                          orderForm.orderType === type.value
                            ? "border-teal-800 bg-teal-50 text-teal-900 ring-1 ring-teal-800"
                            : "border-gray-200 text-gray-600 hover:border-teal-300"
                        }`}
                      >
                        {type.label}
                      </button>
                    ))}
                  </div>

                  {orderForm.orderType === "dine-in" && (
                    <div className="mt-4">
                      <FormField label="Table Number" required>
                        <input
                          name="tableNumber"
                          value={orderForm.tableNumber}
                          onChange={handleFormChange}
                          placeholder="Enter table number"
                          required
                          className="form-input"
                        />
                      </FormField>
                    </div>
                  )}

                  {orderForm.orderType === "delivery" && (
                    <div className="mt-4">
                      <FormField label="Delivery Address" required>
                        <textarea
                          name="deliveryAddress"
                          value={orderForm.deliveryAddress}
                          onChange={handleFormChange}
                          placeholder="Enter complete delivery address"
                          rows={3}
                          required
                          className="form-input resize-none"
                        />
                      </FormField>
                    </div>
                  )}
                </section>

                {/* Menu Items */}
                <section>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <SectionHeading
                      icon={<FiShoppingBag />}
                      title="Order Items"
                      subtitle="Select menu items, sizes and add-ons."
                    />

                    <button
                      type="button"
                      onClick={addOrderItem}
                      className="inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
                    >
                      <FiPlus />
                      Add Item
                    </button>
                  </div>

                  {menuLoading ? (
                    <div className="mt-4 rounded-xl border border-gray-100 p-6 text-center text-sm text-gray-500">
                      Loading menu items...
                    </div>
                  ) : menuError ? (
                    <div className="mt-4 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
                      {menuError}
                      <button
                        type="button"
                        onClick={() => menuQuery.refetch()}
                        className="ml-2 font-semibold underline"
                      >
                        Retry
                      </button>
                    </div>
                  ) : menuItems.length === 0 ? (
                    <div className="mt-4 rounded-xl border border-amber-100 bg-amber-50 p-4 text-sm text-amber-800">
                      No available menu items found. Add menu items or check their availability first.
                    </div>
                  ) : (
                    <div className="mt-4 space-y-4">
                      {orderItems.map((item, index) => {
                        const menu = getSelectedMenuItem(item);

                        return (
                          <div
                            key={index}
                            className="rounded-xl border border-gray-200 bg-gray-50/70 p-4"
                          >
                            <div className="mb-3 flex items-center justify-between">
                              <p className="text-sm font-bold text-gray-800">
                                Item {index + 1}
                              </p>

                              {orderItems.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removeOrderItem(index)}
                                  className="rounded-lg p-2 text-red-500 transition hover:bg-red-50"
                                  title="Remove item"
                                >
                                  <FiTrash2 size={15} />
                                </button>
                              )}
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <FormField label="Select Menu Item" required>
                                <select
                                  value={item.menuItem}
                                  onChange={(e) =>
                                    updateOrderItem(index, "menuItem", e.target.value)
                                  }
                                  required
                                  className="form-input"
                                >
                                  <option value="">Choose menu item</option>
                                  {menuItems.map((menuItem) => (
                                    <option
                                      key={menuItem._id}
                                      value={menuItem._id}
                                    >
                                      {menuItem.name} -{" "}
                                      {formatPrice(
                                        getMenuItemBasePrice(
                                          menuItem,
                                          orderForm.orderType,
                                        ),
                                      )}
                                    </option>
                                  ))}
                                </select>
                              </FormField>

                              <FormField label="Quantity" required>
                                <div className="flex h-[46px] items-center overflow-hidden rounded-xl border border-gray-200 bg-white">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateOrderItem(
                                        index,
                                        "quantity",
                                        Math.max(1, Number(item.quantity) - 1)
                                      )
                                    }
                                    className="flex h-full w-12 items-center justify-center text-gray-600 transition hover:bg-gray-100"
                                  >
                                    <FiMinus size={14} />
                                  </button>

                                  <input
                                    type="number"
                                    min="1"
                                    value={item.quantity}
                                    onChange={(e) =>
                                      updateOrderItem(
                                        index,
                                        "quantity",
                                        e.target.value
                                      )
                                    }
                                    className="h-full w-full min-w-0 text-center text-sm font-semibold outline-none"
                                  />

                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateOrderItem(
                                        index,
                                        "quantity",
                                        Number(item.quantity) + 1
                                      )
                                    }
                                    className="flex h-full w-12 items-center justify-center text-gray-600 transition hover:bg-gray-100"
                                  >
                                    <FiPlus size={14} />
                                  </button>
                                </div>
                              </FormField>
                            </div>

                            {menu && (
                              <div className="mt-3 space-y-3">
                                {menu.sizesEnabled && (
                                  <FormField label="Select Size" required>
                                    <select
                                      value={item.size}
                                      onChange={(e) =>
                                        updateOrderItem(index, "size", e.target.value)
                                      }
                                      required
                                      className="form-input"
                                    >
                                      <option value="">Choose size</option>
                                      {(menu.sizes || []).map((size, i) => (
                                        <option key={i} value={size.name}>
                                          {size.name} -{" "}
                                          {formatPrice(
                                            getMenuItemBasePrice(
                                              menu,
                                              orderForm.orderType,
                                              size.name,
                                            ),
                                          )}
                                        </option>
                                      ))}
                                    </select>
                                  </FormField>
                                )}

                                {menu.addons?.length > 0 && (
                                  <div>
                                    <p className="mb-2 text-xs font-semibold text-gray-600">
                                      Available Add-ons
                                    </p>

                                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                      {menu.addons.map((addon, i) => {
                                        const checked = item.addons.includes(addon.name);

                                        return (
                                          <label
                                            key={i}
                                            className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2.5"
                                          >
                                            <span className="flex items-center gap-2 text-sm text-gray-700">
                                              <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={(e) => {
                                                  const updated = e.target.checked
                                                    ? [...item.addons, addon.name]
                                                    : item.addons.filter(
                                                        (name) => name !== addon.name
                                                      );

                                                  updateOrderItem(
                                                    index,
                                                    "addons",
                                                    updated
                                                  );
                                                }}
                                                className="h-4 w-4 accent-teal-800"
                                              />
                                              {addon.name}
                                            </span>

                                            <span className="text-xs font-semibold text-teal-800">
                                              + {formatPrice(addon.price)}
                                            </span>
                                          </label>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}

                                <div className="flex items-center justify-between border-t border-gray-200 pt-3">
                                  <span className="text-xs text-gray-500">
                                    Item Subtotal
                                  </span>
                                  <span className="font-bold text-teal-900">
                                    {formatPrice(
                                      getItemUnitPrice(item) * Number(item.quantity || 1)
                                    )}
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Payment */}
                <section>
                  <SectionHeading
                    icon={<FiDollarSign />}
                    title="Payment Information"
                    subtitle="Choose the payment method for this order."
                  />

                  <div className="mt-4">
                    <FormField label="Payment Method">
                      <select
                        name="paymentMethod"
                        value={orderForm.paymentMethod}
                        onChange={handleFormChange}
                        className="form-input"
                      >
                        <option value="cash">Cash</option>
                        <option value="card">Card</option>
                        <option value="online">Online</option>
                      </select>
                    </FormField>
                  </div>
                </section>

                {/* Notes */}
                <section>
                  <FormField label="Order Notes">
                    <textarea
                      name="notes"
                      value={orderForm.notes}
                      onChange={handleFormChange}
                      placeholder="Any special instructions..."
                      rows={3}
                      className="form-input resize-none"
                    />
                  </FormField>
                </section>

                {/* Total */}
                <div className="rounded-xl border border-teal-100 bg-teal-50 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-teal-950">
                        Order Total
                      </p>
                      <p className="mt-1 text-xs text-teal-700">
                        {orderItems.length} order line(s)
                      </p>
                    </div>

                    <p className="text-2xl font-bold text-teal-900">
                      {formatPrice(getOrderTotal())}
                    </p>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex flex-col-reverse justify-end gap-3 border-t border-gray-100 bg-white px-5 py-4 sm:flex-row sm:px-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setEditingOrderId(null);
                  }}
                  disabled={creatingOrder}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={creatingOrder || menuLoading || menuItems.length === 0}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {creatingOrder ? (
                    <>
                      <FiRefreshCw className="animate-spin" />
                      {editingOrderId ? "Updating Order..." : "Creating Order..."}
                    </>
                  ) : (
                    <>
                      {editingOrderId ? <FiEdit2 /> : <FiPlus />}
                      {editingOrderId ? "Save Changes" : "Create Order"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">

            <div className="flex items-center justify-between border-b border-gray-100 p-5 sm:p-6">
              <div>
                <h2 className="text-xl font-bold text-teal-950">
                  Order Details
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {selectedOrder.orderNumber}
                </p>
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100"
              >
                <FiX size={20} />
              </button>
            </div>

            <div className="max-h-[70vh] space-y-5 overflow-y-auto p-5 sm:p-6">
              <div className="rounded-xl bg-gray-50 p-4">
                <h3 className="mb-3 font-semibold text-gray-800">
                  Customer Information
                </h3>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Detail label="Customer Name" value={selectedOrder.customerName} />
                  <Detail label="Phone" value={selectedOrder.customerPhone} />
                  <Detail label="Order Type" value={selectedOrder.orderType} />
                  <Detail label="Order Date" value={formatDate(selectedOrder.createdAt)} />

                  {selectedOrder.tableNumber && (
                    <Detail label="Table Number" value={selectedOrder.tableNumber} />
                  )}

                  {selectedOrder.deliveryAddress && (
                    <Detail label="Delivery Address" value={selectedOrder.deliveryAddress} />
                  )}
                </div>
              </div>

              <div>
                <h3 className="mb-3 font-semibold text-gray-800">
                  Ordered Items
                </h3>

                <div className="overflow-hidden rounded-xl border border-gray-100">
                  {selectedOrder.items?.map((item, index) => (
                    <div
                      key={index}
                      className="flex items-start justify-between gap-4 border-b border-gray-100 p-4 last:border-0"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-800">
                          {item.name}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          Quantity: {item.quantity}
                        </p>

                        {item.size && (
                          <p className="mt-1 text-xs text-gray-500">
                            Size: {item.size}
                          </p>
                        )}

                        {item.addons?.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {item.addons.map((addon, i) => (
                              <p key={i} className="text-xs text-teal-700">
                                + {addon.name} ({formatPrice(addon.price)})
                              </p>
                            ))}
                          </div>
                        )}
                      </div>

                      <p className="whitespace-nowrap font-semibold text-gray-900">
                        {formatPrice(item.subtotal)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between rounded-xl bg-teal-50 p-4">
                  <span className="font-semibold text-teal-950">
                    Total Amount
                  </span>

                  <span className="text-xl font-bold text-teal-900">
                    {formatPrice(selectedOrder.totalAmount)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Detail
                  label="Payment Method"
                  value={selectedOrder.paymentMethod}
                />

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase text-gray-400">
                    Payment Status
                  </p>

                  {canUpdatePayments ? (
                    <select
                      value={selectedOrder.paymentStatus || "pending"}
                      disabled={
                        updatingId === selectedOrder._id ||
                        !paymentStatuses.includes(
                          selectedOrder.paymentStatus || "pending",
                        )
                      }
                      onChange={(e) =>
                        handlePaymentChange(selectedOrder._id, e.target.value)
                      }
                      className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-teal-700 disabled:opacity-50"
                    >
                      {(paymentStatuses.includes(selectedOrder.paymentStatus)
                        ? paymentStatuses
                        : [selectedOrder.paymentStatus || "pending"]
                      ).map((status) => (
                        <option key={status} value={status}>
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="rounded-lg border border-gray-100 px-3 py-2.5 text-sm capitalize text-gray-700">
                      {selectedOrder.paymentStatus || "pending"}
                    </p>
                  )}
                </div>
              </div>

              {canCancelOrders && selectedOrder.orderStatus !== "cancelled" && (
                <button
                  type="button"
                  disabled={updatingId === selectedOrder._id}
                  onClick={() => handleCancelOrder(selectedOrder._id)}
                  className="rounded-lg border border-red-100 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                >
                  Cancel Order
                </button>
              )}

              {selectedOrder.notes && (
                <div className="rounded-xl border border-gray-100 p-4">
                  <p className="mb-1 text-xs font-semibold uppercase text-gray-400">
                    Order Notes
                  </p>
                  <p className="text-sm text-gray-700">
                    {selectedOrder.notes}
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 p-5">
              {isOrderEditable(selectedOrder) && (
                <button
                  type="button"
                  onClick={() => openEditModal(selectedOrder)}
                  className="inline-flex items-center gap-2 rounded-xl border border-teal-200 px-5 py-2.5 text-sm font-semibold text-teal-900 transition hover:bg-teal-50"
                >
                  <FiEdit2 size={16} />
                  Edit Order
                </button>
              )}
              {canEditOrders && !isOrderEditable(selectedOrder) && (
                <p className="mr-auto self-center text-xs text-gray-500">
                  Orders can only be edited before payment, billing, or preparation.
                </p>
              )}
              {canDeleteOrders && (
                <button
                  type="button"
                  disabled={deletingId === selectedOrder._id}
                  onClick={() => handleDelete(selectedOrder._id)}
                  className="rounded-xl border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                >
                  Delete
                </button>
              )}
              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded-xl bg-teal-900 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Statistics Card
function StatCard({ title, value, icon, color, smallValue = false }) {
  const styles = {
    teal: "bg-teal-50 text-teal-800",
    orange: "bg-orange-50 text-orange-700",
    blue: "bg-blue-50 text-blue-700",
    green: "bg-green-50 text-green-700",
    purple: "bg-purple-50 text-purple-700",
  };

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-gray-500">{title}</p>

        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl ${styles[color]}`}>
          {icon}
        </div>
      </div>

      <h2 className={`mt-4 font-bold text-gray-900 ${smallValue ? "text-xl" : "text-3xl"}`}>
        {value}
      </h2>
    </div>
  );
}

// Section Heading
function SectionHeading({ icon, title, subtitle }) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-800">
        {icon}
      </div>

      <div>
        <h3 className="text-sm font-bold text-gray-900">{title}</h3>
        <p className="mt-1 text-xs text-gray-500">{subtitle}</p>
      </div>
    </div>
  );
}

// Form Field
function FormField({ label, required = false, children }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-semibold text-gray-600">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </span>
      {children}
    </label>
  );
}

// Order Detail Field
function Detail({ label, value }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase text-gray-400">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-medium capitalize text-gray-800">
        {value || "N/A"}
      </p>
    </div>
  );
}

export default ManageOrders;
