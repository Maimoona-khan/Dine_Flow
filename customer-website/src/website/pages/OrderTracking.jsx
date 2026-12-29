import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { FiAlertCircle, FiWifi, FiWifiOff } from "react-icons/fi";
import socket from "../../socket/socket";
import { useRestaurantConfig } from "../context/useRestaurantConfig";
import { trackPublicOrder } from "../services/publicApi";

const statuses = ["pending", "confirmed", "preparing", "ready", "completed", "cancelled"];

const statusLabel = (status) =>
  status ? status.charAt(0).toUpperCase() + status.slice(1) : "Pending";

export default function OrderTracking() {
  const restaurant = useRestaurantConfig();
  const location = useLocation();
  const [form, setForm] = useState({
    orderNumber: location.state?.orderNumber || "",
    phone: "",
    trackingToken: location.state?.trackingToken || "",
  });
  const [order, setOrder] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState("offline");

  const trackingMutation = useMutation({
    mutationFn: trackPublicOrder,
    onSuccess: (data) => setOrder(data.order),
  });
  const trackedOrderId = order?._id;
  const trackedOrderNumber = order?.orderNumber;

  useEffect(() => {
    if (!trackedOrderId) return;

    const handleStatusUpdate = ({ order: updatedOrder }) => {
      if (updatedOrder._id === trackedOrderId) {
        setOrder((current) => ({ ...current, ...updatedOrder }));
      }
    };
    const handleConnect = () => setConnectionStatus("live");
    const handleDisconnect = () => setConnectionStatus("offline");

    socket.auth = {
      orderNumber: trackedOrderNumber,
      trackingToken: form.trackingToken || undefined,
      phone: form.phone || undefined,
      restaurantSlug: restaurant.slug,
    };
    socket.on("order:status-updated", handleStatusUpdate);
    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.connect();

    return () => {
      socket.off("order:status-updated", handleStatusUpdate);
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.disconnect();
    };
  }, [form.phone, form.trackingToken, restaurant.slug, trackedOrderId, trackedOrderNumber]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    trackingMutation.mutate({
      orderNumber: form.orderNumber,
      phone: form.phone,
      trackingToken: form.trackingToken,
    });
  };

  const currentIndex = Math.max(
    0,
    statuses.indexOf(order?.orderStatus),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-serif text-4xl font-bold text-[#18312d]">Track Your Order</h1>
      <form onSubmit={handleSubmit} className="card-hover mt-7 grid gap-3 rounded-[2rem] border border-[#18312d]/8 bg-white p-5 sm:grid-cols-3 sm:p-6">
        <label className="text-sm font-bold text-[#18312d]">
          Order number
          <input
            name="orderNumber"
            value={form.orderNumber}
            onChange={handleChange}
            required
            className="mt-2 w-full rounded-xl border border-[#18312d]/10 px-4 py-3 text-left text-sm font-normal outline-none focus:border-[#ad7d43]"
          />
        </label>
        <label className="text-sm font-bold text-[#18312d]">
          Phone number
          <input
            name="phone"
            value={form.phone}
            onChange={handleChange}
            placeholder="Or leave blank"
            className="mt-2 w-full rounded-xl border border-[#18312d]/10 px-4 py-3 text-left text-sm font-normal outline-none focus:border-[#ad7d43]"
          />
        </label>
        <label className="text-sm font-bold text-[#18312d]">
          Tracking token
          <input
            name="trackingToken"
            value={form.trackingToken}
            onChange={handleChange}
            placeholder="Or enter phone"
            className="mt-2 w-full rounded-xl border border-[#18312d]/10 px-4 py-3 text-left text-sm font-normal outline-none focus:border-[#ad7d43]"
          />
        </label>
        <button
          type="submit"
          disabled={trackingMutation.isPending}
          className="rounded-full bg-[#18312d] px-5 py-3 text-sm font-bold text-white sm:col-span-3"
        >
          {trackingMutation.isPending ? "Checking..." : "Track Order"}
        </button>
      </form>

      {trackingMutation.error && (
        <div className="mt-5 flex flex-col items-center gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          <FiAlertCircle />
          {trackingMutation.error.message}
        </div>
      )}

      {order && (
        <section className="card-hover mt-8 rounded-[2rem] border border-[#18312d]/8 bg-white p-5 sm:p-8">
          <div className="flex flex-col items-center gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#ad7d43]">Order status</p>
              <h2 className="mt-2 font-serif text-3xl font-bold text-[#18312d]">{statusLabel(order.orderStatus)}</h2>
            </div>
            <span className={`flex items-center gap-2 rounded-full px-3 py-2 text-xs font-bold ${connectionStatus === "live" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>
              {connectionStatus === "live" ? <FiWifi /> : <FiWifiOff />}
              {connectionStatus === "live" ? "Live" : "Connecting"}
            </span>
          </div>

          {order.orderStatus !== "cancelled" && (
            <ol className="mt-8 grid grid-cols-5 gap-1">
              {statuses.slice(0, 5).map((status, index) => (
                <li key={status} className="text-center">
                  <span className={`mx-auto flex h-3 w-3 rounded-full ${index <= currentIndex ? "bg-[#ad7d43]" : "bg-[#18312d]/15"}`} />
                  <span className={`mt-2 block text-[10px] font-bold sm:text-xs ${index <= currentIndex ? "text-[#18312d]" : "text-[#83918e]"}`}>
                    {statusLabel(status)}
                  </span>
                </li>
              ))}
            </ol>
          )}

          <div className="mt-8 border-t border-[#18312d]/8 pt-6">
            {order.items.map((item, index) => (
              <div key={`${item.name}-${index}`} className="flex justify-center gap-4 py-2 text-center text-sm">
                <span className="text-[#60706d]">{item.quantity}× {item.name}{item.size ? ` · ${item.size}` : ""}</span>
              </div>
            ))}
            <div className="mt-4 flex flex-col items-center gap-1 border-t border-[#18312d]/8 pt-4">
              <span className="font-bold text-[#18312d]">Total</span>
              <span className="font-bold text-[#18312d]">PKR {Number(order.totalAmount).toLocaleString()}</span>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
