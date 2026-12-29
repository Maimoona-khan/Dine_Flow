
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FiDollarSign,
  FiFileText,
  FiCheckCircle,
  FiClock,
  FiSearch,
  FiRefreshCw,
  FiEye,
  FiCreditCard,
  FiPlus,
  FiX,
  FiShoppingBag,
} from "react-icons/fi";
import Swal from "sweetalert2";
import { API_URL, apiRequest, authHeaders } from "../../services/api";

const API = `${API_URL}/api`;
const FIXED_TAX = 5;
const emptyBills = [];
const emptyOrders = [];
const emptyDashboard = {
  totalBills: 0,
  paidBills: 0,
  pendingBills: 0,
  partiallyPaidBills: 0,
  refundedBills: 0,
  partiallyRefundedBills: 0,
  totalRevenue: 0,
  outstandingBalance: 0,
};

const getIdempotencyKey = (storageKey) => {
  const existingKey = sessionStorage.getItem(storageKey);
  if (existingKey) return existingKey;

  const key = crypto.randomUUID();
  sessionStorage.setItem(storageKey, key);
  return key;
};

const BillingDashboard = () => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modal states
  const [selectedBill, setSelectedBill] = useState(null);
  const [modalType, setModalType] = useState("");

  // Payment states
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [transactionId, setTransactionId] = useState("");
  const [paymentNote, setPaymentNote] = useState("");
  const [paymentIdempotencyKey, setPaymentIdempotencyKey] = useState("");
  const [refundIdempotencyKey, setRefundIdempotencyKey] = useState("");

  // Generate bill states
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [discountAmount, setDiscountAmount] = useState("0");
  const [billNotes, setBillNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [generating, setGenerating] = useState(false);

  // ==========================================
  // AUTHENTICATION
  // ==========================================

  const formatCurrency = (amount) =>
    `Rs. ${Number(amount || 0).toLocaleString("en-PK", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const billingQuery = useQuery({
    queryKey: ["billing-dashboard"],
    queryFn: async () => {
      const [dashboardData, billData] = await Promise.all([
        apiRequest(`${API}/bills/dashboard`, { headers: authHeaders() }),
        apiRequest(`${API}/bills`, { headers: authHeaders() }),
      ]);
      return { dashboardData, billData };
    },
  });
  const completedOrdersQuery = useQuery({
    queryKey: ["completed-orders"],
    enabled: showGenerateModal,
    queryFn: async () => {
      const data = await apiRequest(`${API}/orders`, {
        headers: authHeaders(),
      });
      return (data.orders || []).filter(
        (order) => order.orderStatus === "completed",
      );
    },
  });
  const queryClient = useQueryClient();
  const billingMutation = useMutation({
    mutationFn: ({ endpoint, options }) => apiRequest(endpoint, options),
    onSuccess: async () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["billing-dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["cash-dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["cash-transactions"] }),
      ]),
  });
  const loading = billingQuery.isPending;
  const ordersLoading = completedOrdersQuery.isFetching;
  const dashboard =
    billingQuery.data?.dashboardData.dashboard || emptyDashboard;
  const bills = billingQuery.data?.billData.bills || emptyBills;
  const completedOrders = completedOrdersQuery.data || emptyOrders;
  const refreshData = () => billingQuery.refetch();

  useEffect(() => {
    if (billingQuery.error) {
      console.error("Billing Error:", billingQuery.error);
      Swal.fire({
        icon: "error",
        title: "Unable to load bills",
        text: billingQuery.error.message,
      });
    }
  }, [billingQuery.data, billingQuery.error]);

  useEffect(() => {
    if (completedOrdersQuery.error) {
      Swal.fire({
        icon: "error",
        title: "Unable to load orders",
        text: completedOrdersQuery.error.message,
      });
    }
  }, [completedOrdersQuery.data, completedOrdersQuery.error]);

  // ==========================================
  // SEARCH AND FILTER
  // ==========================================

  const filteredBills = bills.filter((bill) => {
    const searchValue = search.toLowerCase();

    const matchesSearch =
      bill.billNumber?.toLowerCase().includes(searchValue) ||
      bill.orderNumber?.toLowerCase().includes(searchValue) ||
      bill.customerName?.toLowerCase().includes(searchValue) ||
      bill.customerPhone?.includes(searchValue);

    const matchesStatus =
      statusFilter === "all" ||
      bill.paymentStatus === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // ==========================================
  // BILL STATUS BADGE
  // ==========================================

  const statusBadge = (status) => {
    const styles = {
      paid: "bg-green-100 text-green-700",
      pending: "bg-red-100 text-red-700",
      partially_paid: "bg-yellow-100 text-yellow-700",
      refunded: "bg-gray-100 text-gray-600",
      partially_refunded: "bg-orange-100 text-orange-700",
    };

    const labels = {
      paid: "Paid",
      pending: "Pending",
      partially_paid: "Partial",
      refunded: "Refunded",
      partially_refunded: "Partially Refunded",
    };

    return (
      <span
        className={`px-3 py-1 rounded-full text-xs font-semibold ${
          styles[status] || "bg-gray-100 text-gray-600"
        }`}
      >
        {labels[status] || status}
      </span>
    );
  };

  // ==========================================
  // PAYMENT MODAL
  // ==========================================

  const openPaymentModal = (bill) => {
    setSelectedBill(bill);
    setModalType("payment");
    setPaymentAmount(String(bill.balanceDue || ""));
    setPaymentMethod("cash");
    setTransactionId("");
    setPaymentNote("");
    setPaymentIdempotencyKey(
      getIdempotencyKey(`dineflow:bill-payment:${bill._id}`),
    );
  };

  const openRefundModal = (bill) => {
    setSelectedBill(bill);
    setModalType("refund");
    setPaymentAmount(
      String(Math.max(0, bill.amountPaid - (bill.amountRefunded || 0))),
    );
    setPaymentMethod(bill.paymentHistory?.[0]?.method || "cash");
    setTransactionId("");
    setPaymentNote("");
    setRefundIdempotencyKey(
      getIdempotencyKey(`dineflow:bill-refund:${bill._id}`),
    );
  };

  const openDetailsModal = (bill) => {
    setSelectedBill(bill);
    setModalType("details");
  };

  const closeBillModal = () => {
    if (submitting) return;

    setSelectedBill(null);
    setModalType("");
    setPaymentAmount("");
    setTransactionId("");
    setPaymentNote("");
  };

  // ==========================================
  // RECORD PAYMENT
  // ==========================================

  const handlePayment = async (e) => {
    e.preventDefault();

    if (!selectedBill) return;

    const amount = Number(paymentAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      Swal.fire(
        "Invalid Amount",
        "Enter a valid payment amount.",
        "warning"
      );
      return;
    }

    if (amount > selectedBill.balanceDue) {
      Swal.fire(
        "Invalid Amount",
        `Remaining balance is ${formatCurrency(
          selectedBill.balanceDue
        )}.`,
        "warning"
      );
      return;
    }

    try {
      setSubmitting(true);

      const data = await billingMutation.mutateAsync({
        endpoint: `${API}/bills/${selectedBill._id}/payment`,
        options: {
          method: "POST",
          headers: {
            ...authHeaders(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amount,
            method: paymentMethod,
            transactionId,
            note: paymentNote,
            idempotencyKey: paymentIdempotencyKey,
          }),
        },
      });

      setSelectedBill(null);
      setModalType("");
      setPaymentAmount("");
      setPaymentIdempotencyKey("");
      sessionStorage.removeItem(
        `dineflow:bill-payment:${selectedBill._id}`,
      );

      Swal.fire({
        icon: "success",
        title: "Payment Successful",
        text: data.message,
      });
    } catch (error) {
      Swal.fire("Payment Failed", error.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefund = async (e) => {
    e.preventDefault();
    if (!selectedBill) return;

    const amount = Number(paymentAmount);
    const refundableBalance =
      selectedBill.amountPaid - (selectedBill.amountRefunded || 0);

    if (!Number.isFinite(amount) || amount <= 0 || amount > refundableBalance) {
      Swal.fire(
        "Invalid Amount",
        `Refundable balance is ${formatCurrency(refundableBalance)}.`,
        "warning",
      );
      return;
    }

    try {
      setSubmitting(true);
      const data = await billingMutation.mutateAsync({
        endpoint: `${API}/bills/${selectedBill._id}/refund`,
        options: {
          method: "POST",
          headers: {
            ...authHeaders(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amount,
            method: paymentMethod,
            transactionId,
            note: paymentNote,
            idempotencyKey: refundIdempotencyKey,
          }),
        },
      });

      setSelectedBill(null);
      setModalType("");
      setPaymentAmount("");
      setRefundIdempotencyKey("");
      sessionStorage.removeItem(
        `dineflow:bill-refund:${selectedBill._id}`,
      );
      Swal.fire({
        icon: "success",
        title: "Refund Recorded",
        text: data.message,
      });
    } catch (error) {
      Swal.fire("Refund Failed", error.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  // ==========================================
  // GENERATE BILL MODAL
  // ==========================================

  const openGenerateModal = async () => {
    setShowGenerateModal(true);
    setSelectedOrderId("");
    setDiscountAmount("0");
    setBillNotes("");

    await completedOrdersQuery.refetch();
  };

  const closeGenerateModal = () => {
    if (generating) return;

    setShowGenerateModal(false);
    setSelectedOrderId("");
    setDiscountAmount("0");
    setBillNotes("");
  };

  // Exclude orders that already have a bill
  const availableOrders = useMemo(() => {
    return completedOrders.filter((order) => {
      const alreadyBilled = bills.some((bill) => {
        const billOrderId =
          typeof bill.order === "object"
            ? bill.order?._id
            : bill.order;

        return String(billOrderId) === String(order._id);
      });

      return !alreadyBilled;
    });
  }, [completedOrders, bills]);

  const selectedOrder = availableOrders.find(
    (order) => order._id === selectedOrderId
  );

  // ==========================================
  // BILL CALCULATIONS
  // ==========================================

  const orderSubtotal = selectedOrder
    ? Number(
        selectedOrder.totalAmount ??
          selectedOrder.items?.reduce(
            (total, item) =>
              total +
              Number(
                item.subtotal ??
                  Number(item.price || 0) * Number(item.quantity || 0)
              ),
            0
          ) ??
          0
      )
    : 0;

  const numericDiscount = Math.max(0, Number(discountAmount) || 0);

  const billGrandTotal = Math.max(
    0,
    orderSubtotal + FIXED_TAX - numericDiscount
  );

  // ==========================================
  // GENERATE BILL
  // ==========================================

  const handleGenerateBill = async (e) => {
    e.preventDefault();

    if (!selectedOrder) {
      Swal.fire(
        "Select an Order",
        "Please select a completed order first.",
        "warning"
      );
      return;
    }

    if (numericDiscount > orderSubtotal + FIXED_TAX) {
      Swal.fire(
        "Invalid Discount",
        "Discount cannot exceed the bill total.",
        "warning"
      );
      return;
    }

    try {
      setGenerating(true);

      const data = await billingMutation.mutateAsync({
        endpoint: `${API}/bills/generate`,
        options: {
          method: "POST",
          headers: {
            ...authHeaders(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            orderId: selectedOrder._id,
            discountAmount: numericDiscount,
            notes: billNotes,
          }),
        },
      });

      setShowGenerateModal(false);
      setSelectedOrderId("");
      setDiscountAmount("0");
      setBillNotes("");

      Swal.fire({
        icon: "success",
        title: "Bill Generated Successfully",
        text: data.message || "The bill has been created.",
      });
    } catch (error) {
      Swal.fire("Bill Generation Failed", error.message, "error");
    } finally {
      setGenerating(false);
    }
  };

  // ==========================================
  // SUMMARY CARDS
  // ==========================================

  const summaryCards = [
    {
      title: "Total Revenue",
      value: formatCurrency(dashboard.totalRevenue),
      icon: <FiDollarSign />,
      color: "bg-blue-50 text-blue-600",
    },
    {
      title: "Total Bills",
      value: dashboard.totalBills,
      icon: <FiFileText />,
      color: "bg-purple-50 text-purple-600",
    },
    {
      title: "Paid Bills",
      value: dashboard.paidBills,
      icon: <FiCheckCircle />,
      color: "bg-green-50 text-green-600",
    },
    {
      title: "Pending Bills",
      value: dashboard.pendingBills,
      icon: <FiClock />,
      color: "bg-orange-50 text-orange-600",
    },
  ];

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <div className="w-full space-y-6">

      {/* HEADER */}
      <div className="flex px-4 flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Billing & Payments
          </h1>

          <p className="text-sm text-gray-500 mt-1">
            Manage bills, payments and customer transactions
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={refreshData}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-gray-700 hover:bg-gray-50 transition shadow-sm"
          >
            <FiRefreshCw />
            Refresh
          </button>

          <button
            onClick={openGenerateModal}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition shadow-sm font-medium"
          >
            <FiPlus />
            Generate Bill
          </button>
        </div>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {summaryCards.map((card, index) => (
          <div
            key={index}
            className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{card.title}</p>

                <h2 className="text-xl font-bold text-gray-800 mt-2">
                  {card.value}
                </h2>
              </div>

              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl ${card.color}`}
              >
                {card.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ADDITIONAL STATS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-100 rounded-xl p-4">
          <p className="text-sm text-gray-500">Partially Paid Bills</p>
          <h3 className="text-xl font-bold text-yellow-600 mt-1">
            {dashboard.partiallyPaidBills}
          </h3>
        </div>

        <div className="bg-white border border-gray-100 rounded-xl p-4">
          <p className="text-sm text-gray-500">Partially Refunded Bills</p>
          <h3 className="text-xl font-bold text-orange-600 mt-1">
            {dashboard.partiallyRefundedBills}
          </h3>
        </div>

        <div className="bg-white border border-gray-100 rounded-xl p-4">
          <p className="text-sm text-gray-500">Refunded Bills</p>
          <h3 className="text-xl font-bold text-gray-600 mt-1">
            {dashboard.refundedBills}
          </h3>
        </div>

        <div className="bg-white border border-gray-100 rounded-xl p-4">
          <p className="text-sm text-gray-500">Outstanding Balance</p>
          <h3 className="text-xl font-bold text-red-600 mt-1">
            {formatCurrency(dashboard.outstandingBalance)}
          </h3>
        </div>
      </div>

      {/* BILLS TABLE */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">

        {/* TABLE HEADER */}
        <div className="p-5 border-b border-gray-100">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-gray-800">
                All Bills
              </h2>

              <p className="text-sm text-gray-500 mt-1">
                View and manage customer bills
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">

              {/* SEARCH */}
              <div className="relative">
                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />

                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search bills..."
                  className="w-full sm:w-64 pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 text-sm"
                />
              </div>

              {/* STATUS FILTER */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-2.5 border border-gray-200 rounded-xl outline-none focus:border-blue-400 text-sm bg-white"
              >
                <option value="all">All Status</option>
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="partially_paid">Partially Paid</option>
                <option value="partially_refunded">Partially Refunded</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
          </div>
        </div>

        {/* TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-gray-50">
              <tr className="text-xs uppercase tracking-wider text-gray-500">
                <th className="px-5 py-4">Bill Number</th>
                <th className="px-5 py-4">Customer</th>
                <th className="px-5 py-4">Order</th>
                <th className="px-5 py-4">Grand Total</th>
                <th className="px-5 py-4">Paid</th>
                <th className="px-5 py-4">Balance</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-center">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="text-center py-12 text-gray-500">
                    Loading bills...
                  </td>
                </tr>
              ) : filteredBills.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-12">
                    <FiFileText className="mx-auto text-3xl text-gray-300 mb-2" />

                    <p className="text-gray-600 font-medium">
                      No bills found
                    </p>

                    <p className="text-sm text-gray-400 mt-1">
                      Bills generated from completed orders will appear here.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredBills.map((bill) => (
                  <tr
                    key={bill._id}
                    className="hover:bg-gray-50 transition"
                  >
                    <td className="px-5 py-4">
                      <span className="font-semibold text-gray-800">
                        {bill.billNumber}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-800">
                        {bill.customerName}
                      </p>

                      <p className="text-xs text-gray-400 mt-1">
                        {bill.customerPhone}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-600">
                      {bill.orderNumber}
                    </td>

                    <td className="px-5 py-4 font-semibold text-gray-800">
                      {formatCurrency(bill.grandTotal)}
                    </td>

                    <td className="px-5 py-4 text-sm text-green-600 font-medium">
                      {formatCurrency(bill.amountPaid)}
                    </td>

                    <td className="px-5 py-4 text-sm text-red-500 font-medium">
                      {formatCurrency(bill.balanceDue)}
                    </td>

                    <td className="px-5 py-4">
                      {statusBadge(bill.paymentStatus)}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => openDetailsModal(bill)}
                          title="View bill"
                          className="p-2 rounded-lg text-blue-600 bg-blue-50 hover:bg-blue-100 transition"
                        >
                          <FiEye />
                        </button>

                        {bill.balanceDue > 0 &&
                          !["refunded", "partially_refunded"].includes(
                            bill.paymentStatus,
                          ) && (
                            <button
                              onClick={() => openPaymentModal(bill)}
                              title="Record payment"
                              className="p-2 rounded-lg text-green-600 bg-green-50 hover:bg-green-100 transition"
                            >
                              <FiCreditCard />
                            </button>
                          )}
                        {bill.amountPaid > (bill.amountRefunded || 0) &&
                          (bill.paymentHistory || []).length > 0 && (
                            <button
                              onClick={() => openRefundModal(bill)}
                              title="Record refund"
                              className="rounded-lg bg-orange-50 p-2 text-orange-700 transition hover:bg-orange-100"
                            >
                              <FiDollarSign />
                            </button>
                          )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* TABLE FOOTER */}
        {!loading && (
          <div className="px-5 py-4 border-t border-gray-100 text-sm text-gray-500">
            Showing {filteredBills.length} of {bills.length} bills
          </div>
        )}

        {selectedBill && modalType === "refund" && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-gray-100 p-5">
                <div>
                  <h2 className="text-lg font-bold text-gray-800">Record Refund</h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Only cash actually returned will change cash in hand.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeBillModal}
                  className="text-xl text-gray-500"
                >
                  <FiX />
                </button>
              </div>
              <form onSubmit={handleRefund} className="space-y-4 p-5">
                <div className="rounded-xl bg-orange-50 p-4">
                  <p className="text-sm text-orange-700">Remaining refundable</p>
                  <p className="mt-1 text-2xl font-bold text-orange-800">
                    {formatCurrency(
                      selectedBill.amountPaid -
                        (selectedBill.amountRefunded || 0),
                    )}
                  </p>
                </div>
                <label className="block text-sm font-medium text-gray-700">
                  Refund Amount (Rs.)
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    max={
                      selectedBill.amountPaid -
                      (selectedBill.amountRefunded || 0)
                    }
                    required
                    value={paymentAmount}
                    onChange={(event) => setPaymentAmount(event.target.value)}
                    className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3"
                  />
                </label>
                <label className="block text-sm font-medium text-gray-700">
                  Refund method (must match the original payment)
                  <select
                    value={paymentMethod}
                    onChange={(event) => setPaymentMethod(event.target.value)}
                    className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3"
                  >
                    <option value="cash">Cash</option>
                    <option value="card">Card</option>
                    <option value="online">Online</option>
                  </select>
                </label>
                {paymentMethod !== "cash" && (
                  <label className="block text-sm font-medium text-gray-700">
                    Refund transaction ID (optional)
                    <input
                      value={transactionId}
                      onChange={(event) => setTransactionId(event.target.value)}
                      className="mt-2 w-full rounded-xl border border-gray-200 px-4 py-3"
                    />
                  </label>
                )}
                <label className="block text-sm font-medium text-gray-700">
                  Note (optional)
                  <textarea
                    rows="2"
                    value={paymentNote}
                    onChange={(event) => setPaymentNote(event.target.value)}
                    className="mt-2 w-full resize-none rounded-xl border border-gray-200 px-4 py-3"
                  />
                </label>
                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={closeBillModal}
                    disabled={submitting}
                    className="flex-1 rounded-xl border border-gray-200 py-3 font-medium text-gray-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 rounded-xl bg-orange-600 py-3 font-semibold text-white disabled:opacity-50"
                  >
                    {submitting ? "Processing..." : "Confirm Refund"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* ====================================== */}
      {/* GENERATE BILL MODAL */}
      {/* ====================================== */}

      {showGenerateModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl shadow-xl">

            {/* MODAL HEADER */}
            <div className="p-5 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h2 className="text-lg font-bold text-gray-800">
                  Generate New Bill
                </h2>

                <p className="text-sm text-gray-500 mt-1">
                  Select a completed order to create its bill
                </p>
              </div>

              <button
                onClick={closeGenerateModal}
                disabled={generating}
                className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition"
              >
                <FiX size={20} />
              </button>
            </div>

            <form onSubmit={handleGenerateBill} className="p-5 space-y-5">

              {/* ORDER SELECTION */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Select Completed Order
                </label>

                {ordersLoading ? (
                  <div className="border border-gray-200 rounded-xl p-4 text-sm text-gray-500">
                    Loading completed orders...
                  </div>
                ) : availableOrders.length === 0 ? (
                  <div className="border border-dashed border-gray-300 rounded-xl p-6 text-center">
                    <FiShoppingBag className="mx-auto text-3xl text-gray-300 mb-2" />

                    <p className="font-medium text-gray-700">
                      No available completed orders
                    </p>

                    <p className="text-sm text-gray-500 mt-1">
                      All completed orders may already have bills, or there are no completed orders yet.
                    </p>
                  </div>
                ) : (
                  <select
                    value={selectedOrderId}
                    onChange={(e) => setSelectedOrderId(e.target.value)}
                    required
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 bg-white text-sm"
                  >
                    <option value="">Choose an order</option>

                    {availableOrders.map((order) => (
                      <option key={order._id} value={order._id}>
                        {order.orderNumber} — {order.customerName} —{" "}
                        {formatCurrency(order.totalAmount)}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* SELECTED ORDER DETAILS */}
              {selectedOrder && (
                <>
                  <div className="bg-gray-50 border border-gray-100 rounded-xl p-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs text-gray-500">Order Number</p>
                        <p className="font-semibold text-gray-800 mt-1">
                          {selectedOrder.orderNumber}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">Customer Name</p>
                        <p className="font-semibold text-gray-800 mt-1">
                          {selectedOrder.customerName}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">Phone</p>
                        <p className="font-semibold text-gray-800 mt-1">
                          {selectedOrder.customerPhone}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">Order Type</p>
                        <p className="font-semibold text-gray-800 mt-1 capitalize">
                          {selectedOrder.orderType || "N/A"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* ORDER ITEMS */}
                  <div>
                    <h3 className="font-semibold text-gray-800 mb-3">
                      Order Items
                    </h3>

                    <div className="border border-gray-100 rounded-xl overflow-hidden">
                      <div className="grid grid-cols-4 bg-gray-50 text-xs font-semibold text-gray-500 p-3">
                        <span className="col-span-2">Item</span>
                        <span>Qty</span>
                        <span className="text-right">Total</span>
                      </div>

                      {selectedOrder.items?.map((item, index) => (
                        <div
                          key={index}
                          className="grid grid-cols-4 p-3 text-sm border-t border-gray-100 items-center"
                        >
                          <div className="col-span-2 min-w-0">
                            <p className="font-medium text-gray-800">
                              {item.name}
                            </p>

                            {item.size && (
                              <p className="text-xs text-gray-400">
                                Size: {item.size}
                              </p>
                            )}

                            {item.addons?.length > 0 && (
                              <p className="text-xs text-gray-400">
                                Add-ons:{" "}
                                {item.addons
                                  .map((addon) => addon.name)
                                  .join(", ")}
                              </p>
                            )}
                          </div>

                          <span className="text-gray-600">
                            {item.quantity}
                          </span>

                          <span className="text-right font-medium text-gray-800">
                            {formatCurrency(item.subtotal)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* DISCOUNT */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Discount Amount (Rs.)
                    </label>

                    <input
                      type="number"
                      min="0"
                      max={orderSubtotal + FIXED_TAX}
                      step="0.01"
                      value={discountAmount}
                      onChange={(e) => setDiscountAmount(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-blue-500"
                      placeholder="Enter discount amount"
                    />
                  </div>

                  {/* BILL NOTES */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Notes (Optional)
                    </label>

                    <textarea
                      rows="2"
                      value={billNotes}
                      onChange={(e) => setBillNotes(e.target.value)}
                      className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-blue-500 resize-none"
                      placeholder="Add any notes to this bill..."
                    />
                  </div>

                  {/* BILL SUMMARY */}
                  <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 space-y-3">
                    <h3 className="font-semibold text-blue-900">
                      Bill Summary
                    </h3>

                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Subtotal</span>
                      <span className="font-medium text-gray-800">
                        {formatCurrency(orderSubtotal)}
                      </span>
                    </div>

                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Fixed Tax</span>
                      <span className="font-medium text-gray-800">
                        {formatCurrency(FIXED_TAX)}
                      </span>
                    </div>

                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Discount</span>
                      <span className="font-medium text-red-600">
                        - {formatCurrency(numericDiscount)}
                      </span>
                    </div>

                    <div className="border-t border-blue-200 pt-3 flex justify-between items-center">
                      <span className="font-bold text-gray-800">
                        Grand Total
                      </span>

                      <span className="text-xl font-bold text-blue-700">
                        {formatCurrency(billGrandTotal)}
                      </span>
                    </div>
                  </div>
                </>
              )}

              {/* MODAL BUTTONS */}
              <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeGenerateModal}
                  disabled={generating}
                  className="flex-1 py-3 border border-gray-200 rounded-xl text-gray-600 font-semibold hover:bg-gray-50 transition disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    generating ||
                    ordersLoading ||
                    !selectedOrder ||
                    availableOrders.length === 0
                  }
                  className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {generating ? "Generating..." : "Generate Bill"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ====================================== */}
      {/* BILL DETAILS MODAL */}
      {/* ====================================== */}

      {selectedBill && modalType === "details" && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl shadow-xl">

            <div className="p-5 border-b border-gray-100 flex justify-between items-center">
              <h2 className="text-lg font-bold text-gray-800">
                Bill Details
              </h2>

              <button
                onClick={closeBillModal}
                className="text-gray-500 hover:text-gray-800 text-xl"
              >
                <FiX />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-500">Bill Number</p>
                  <p className="font-semibold">{selectedBill.billNumber}</p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Order Number</p>
                  <p className="font-semibold">{selectedBill.orderNumber}</p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Customer</p>
                  <p className="font-semibold">{selectedBill.customerName}</p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">Phone</p>
                  <p className="font-semibold">{selectedBill.customerPhone}</p>
                </div>
              </div>

              <div className="border rounded-xl overflow-hidden">
                <div className="grid grid-cols-4 bg-gray-50 text-xs font-semibold text-gray-500 p-3">
                  <span>Item</span>
                  <span>Qty</span>
                  <span>Price</span>
                  <span>Total</span>
                </div>

                {selectedBill.items?.map((item, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-4 p-3 text-sm border-t"
                  >
                    <span>{item.name}</span>
                    <span>{item.quantity}</span>
                    <span>{formatCurrency(item.price)}</span>
                    <span>{formatCurrency(item.subtotal)}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Subtotal</span>
                  <span>{formatCurrency(selectedBill.subtotal)}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-500">Tax</span>
                  <span>{formatCurrency(selectedBill.taxAmount)}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-500">Discount</span>
                  <span>{formatCurrency(selectedBill.discountAmount)}</span>
                </div>

                <div className="flex justify-between border-t pt-3 font-bold text-base">
                  <span>Grand Total</span>
                  <span>{formatCurrency(selectedBill.grandTotal)}</span>
                </div>

                <div className="flex justify-between text-green-600">
                  <span>Amount Paid</span>
                  <span>{formatCurrency(selectedBill.amountPaid)}</span>
                </div>

                <div className="flex justify-between text-red-500 font-semibold">
                  <span>Balance Due</span>
                  <span>{formatCurrency(selectedBill.balanceDue)}</span>
                </div>
              </div>

              <div className="flex justify-between items-center pt-2 gap-3">
                {statusBadge(selectedBill.paymentStatus)}

                <button
                  onClick={() => openPaymentModal(selectedBill)}
                  disabled={
                    selectedBill.balanceDue <= 0 ||
                    ["refunded", "partially_refunded"].includes(
                      selectedBill.paymentStatus,
                    )
                  }
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Record Payment
                </button>
              </div>
              {selectedBill.amountPaid >
                (selectedBill.amountRefunded || 0) &&
                (selectedBill.paymentHistory || []).length > 0 && (
                  <button
                    onClick={() => openRefundModal(selectedBill)}
                    className="w-full rounded-lg border border-orange-200 px-4 py-2 text-sm font-medium text-orange-700 hover:bg-orange-50"
                  >
                    Record refund
                  </button>
                )}
            </div>
          </div>
        </div>
      )}

      {/* ====================================== */}
      {/* PAYMENT MODAL */}
      {/* ====================================== */}

      {selectedBill && modalType === "payment" && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl">

            <div className="p-5 border-b border-gray-100 flex justify-between items-center">
              <h2 className="text-lg font-bold text-gray-800">
                Record Payment
              </h2>

              <button
                onClick={closeBillModal}
                className="text-gray-500 text-xl"
              >
                <FiX />
              </button>
            </div>

            <form onSubmit={handlePayment} className="p-5 space-y-4">
              <div className="bg-blue-50 p-4 rounded-xl">
                <p className="text-sm text-blue-700">
                  Remaining Balance
                </p>

                <h2 className="text-2xl font-bold text-blue-800 mt-1">
                  {formatCurrency(selectedBill.balanceDue)}
                </h2>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payment Amount (Rs.)
                </label>

                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  max={selectedBill.balanceDue}
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  required
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-blue-500"
                  placeholder="Enter payment amount"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payment Method
                </label>

                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none"
                >
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="online">Online</option>
                </select>
              </div>

              {paymentMethod !== "cash" && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Transaction ID
                  </label>

                  <input
                    type="text"
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none"
                    placeholder="Enter transaction ID"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Note (Optional)
                </label>

                <textarea
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  rows="2"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none resize-none"
                  placeholder="Add payment note..."
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeBillModal}
                  disabled={submitting}
                  className="flex-1 py-3 border border-gray-200 rounded-xl text-gray-600 font-medium"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold disabled:opacity-50"
                >
                  {submitting ? "Processing..." : "Confirm Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BillingDashboard;
