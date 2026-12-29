import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { FiAlertCircle, FiCheckCircle } from "react-icons/fi";
import { useCart } from "../context/useCart";
import { createPublicOrder } from "../services/publicApi";

const formatPrice = (price) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(Number(price || 0));

const makeIdempotencyKey = () => {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `website-${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

export default function Checkout() {
  const navigate = useNavigate();
  const { items, clearCart } = useCart();
  const [idempotencyKey] = useState(makeIdempotencyKey);
  const [form, setForm] = useState({
    customerName: "",
    customerPhone: "",
    orderType: "takeaway",
    deliveryAddress: "",
  });

  const submitMutation = useMutation({
    mutationFn: createPublicOrder,
  });
  const effectiveUnitPrice = (item) =>
    form.orderType === "takeaway"
      ? Number(item.takeawayUnitPrice ?? item.unitPrice)
      : Number(item.unitPrice);
  const effectiveTotal = items.reduce(
    (sum, item) =>
      sum + effectiveUnitPrice(item) * Number(item.quantity),
    0,
  );

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 text-center sm:px-6 lg:px-8">
        <h1 className="font-serif text-4xl font-bold text-[#18312d]">Checkout</h1>
        <p className="mt-3 text-[#60706d]">Add menu items before checking out.</p>
        <Link to="/menu" className="mt-7 inline-flex rounded-full bg-[#18312d] px-6 py-3.5 text-sm font-bold text-white">
          Browse Menu
        </Link>
      </div>
    );
  }

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const submitOrder = (event) => {
    event.preventDefault();
    submitMutation.mutate(
      {
        ...form,
        items: items.map((item) => ({
          menuItem: item.menuItem,
          quantity: item.quantity,
          size: item.size,
          addons: item.addons.map((addon) => ({ name: addon.name })),
        })),
        idempotencyKey,
      },
      {
        onSuccess: (data) => {
          clearCart();
          navigate("/order-confirmation", {
            replace: true,
            state: {
              order: data.order,
              trackingToken: data.trackingToken,
            },
          });
        },
      },
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-serif text-4xl font-bold text-[#18312d]">Checkout</h1>
      <form onSubmit={submitOrder} className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="card-hover space-y-6 rounded-[2rem] border border-[#18312d]/8 bg-white p-5 sm:p-8">
          <fieldset>
            <legend className="font-serif text-2xl font-bold text-[#18312d]">Order type</legend>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {["takeaway", "delivery"].map((type) => (
                <label
                  key={type}
                  className={`flex cursor-pointer items-center justify-center gap-3 rounded-2xl border p-4 text-sm capitalize transition ${
                    form.orderType === type
                      ? "border-[#ad7d43] bg-[#f4eddf]"
                      : "border-[#18312d]/10"
                  }`}
                >
                  <input
                    type="radio"
                    name="orderType"
                    value={type}
                    checked={form.orderType === type}
                    onChange={handleChange}
                    className="accent-[#ad7d43]"
                  />
                  {type}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-bold text-[#18312d]">
              Customer name
              <input
                name="customerName"
                value={form.customerName}
                onChange={handleChange}
                required
                autoComplete="name"
                className="mt-2 w-full rounded-xl border border-[#18312d]/10 px-4 py-3 text-left font-normal outline-none focus:border-[#ad7d43]"
              />
            </label>
            <label className="text-sm font-bold text-[#18312d]">
              Phone number
              <input
                name="customerPhone"
                value={form.customerPhone}
                onChange={handleChange}
                required
                autoComplete="tel"
                className="mt-2 w-full rounded-xl border border-[#18312d]/10 px-4 py-3 text-left font-normal outline-none focus:border-[#ad7d43]"
              />
            </label>
          </div>

          {form.orderType === "delivery" && (
            <label className="block text-sm font-bold text-[#18312d]">
              Delivery address
              <textarea
                name="deliveryAddress"
                value={form.deliveryAddress}
                onChange={handleChange}
                required
                rows={3}
                autoComplete="street-address"
                className="mt-2 w-full resize-none rounded-xl border border-[#18312d]/10 px-4 py-3 text-left font-normal outline-none focus:border-[#ad7d43]"
              />
            </label>
          )}

          <fieldset>
            <legend className="font-bold text-[#18312d]">Payment method</legend>
            <label className="mt-3 flex items-center justify-center gap-3 rounded-xl border border-[#18312d]/10 p-4 text-sm">
              <FiCheckCircle className="text-[#ad7d43]" />
              <span><span className="font-bold">Cash</span><span className="block text-xs text-[#60706d]">Pay when your order is collected or delivered.</span></span>
            </label>
          </fieldset>
        </div>

        <aside className="card-hover h-fit rounded-[2rem] bg-[#18312d] p-6 text-white">
          <h2 className="font-serif text-2xl font-bold">Order Summary</h2>
          <div className="mt-5 space-y-3">
            {items.map((item) => (
              <div key={item.key} className="flex flex-col items-center gap-1 text-center text-sm">
                <span className="text-white/70">{item.quantity}× {item.name}</span>
                <span className="font-bold">{formatPrice(effectiveUnitPrice(item) * item.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-col items-center gap-1 border-t border-white/10 pt-5">
            <span className="text-sm text-white/70">Total</span>
            <span className="text-xl font-bold">{formatPrice(effectiveTotal)}</span>
          </div>

          {submitMutation.error && (
            <div className="mt-5 flex flex-col items-center gap-2 rounded-xl bg-red-950/40 p-3 text-center text-sm text-red-100">
              <FiAlertCircle className="shrink-0" />
              {submitMutation.error.message}
            </div>
          )}

          <button
            type="submit"
            disabled={submitMutation.isPending}
            className="mt-6 w-full rounded-full bg-[#d6ae73] px-6 py-4 text-sm font-bold text-[#071d1a] disabled:opacity-60"
          >
            {submitMutation.isPending ? "Placing order..." : "Place Order"}
          </button>
        </aside>
      </form>
    </div>
  );
}
