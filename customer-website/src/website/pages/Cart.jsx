import { Link } from "react-router-dom";
import { FiMinus, FiPlus, FiTrash2 } from "react-icons/fi";
import { useCart } from "../context/useCart";

const formatPrice = (price) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(Number(price || 0));

export default function Cart() {
  const { items, total, updateQuantity, removeItem } = useCart();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 text-center sm:px-6 lg:px-8">
        <h1 className="font-serif text-4xl font-bold text-[#18312d]">Your Cart</h1>
        <p className="mt-3 text-[#60706d]">You haven’t added anything yet.</p>
        <Link to="/menu" className="mt-7 inline-flex rounded-full bg-[#18312d] px-6 py-3.5 text-sm font-bold text-white">
          Browse Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-serif text-4xl font-bold text-[#18312d]">Your Cart</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          {items.map((item) => (
            <article key={item.key} className="card-hover flex gap-4 rounded-[1.5rem] border border-[#18312d]/8 bg-white p-4">
              <img
                src={item.image || "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=480&q=80"}
                alt=""
                className="h-24 w-24 shrink-0 rounded-2xl object-cover"
              />
              <div className="min-w-0 flex-1 text-center">
                <div className="relative flex flex-col items-center gap-2">
                  <div className="w-full px-8">
                    <h2 className="font-serif text-xl font-bold text-[#18312d]">{item.name}</h2>
                    {[item.size, ...item.addons.map((addon) => addon.name)]
                      .filter(Boolean)
                      .length > 0 && (
                      <p className="mt-1 text-xs text-[#60706d]">
                        {[item.size, ...item.addons.map((addon) => addon.name)].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </div>
                  <button type="button" onClick={() => removeItem(item.key)} className="absolute right-0 top-0 rounded-full p-2 text-red-600 hover:bg-red-50" aria-label={`Remove ${item.name}`}>
                    <FiTrash2 />
                  </button>
                </div>
                <div className="mt-4 flex flex-col items-center gap-3">
                  <div className="flex items-center rounded-full border border-[#18312d]/10">
                    <button type="button" onClick={() => updateQuantity(item.key, item.quantity - 1)} className="flex h-9 w-9 items-center justify-center" aria-label="Decrease quantity"><FiMinus /></button>
                    <span className="w-8 text-center text-sm font-bold">{item.quantity}</span>
                    <button type="button" onClick={() => updateQuantity(item.key, item.quantity + 1)} className="flex h-9 w-9 items-center justify-center" aria-label="Increase quantity"><FiPlus /></button>
                  </div>
                  <p className="font-bold text-[#18312d]">{formatPrice(item.unitPrice * item.quantity)}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
        <aside className="card-hover h-fit rounded-[2rem] bg-[#18312d] p-6 text-white">
          <h2 className="font-serif text-2xl font-bold">Order Summary</h2>
          <div className="mt-6 flex flex-col items-center gap-1 border-t border-white/10 pt-5">
            <span className="text-sm text-white/70">Total</span>
            <span className="text-xl font-bold">{formatPrice(total)}</span>
          </div>
          <Link to="/checkout" className="mt-6 flex justify-center rounded-full bg-[#d6ae73] px-6 py-4 text-sm font-bold text-[#071d1a]">
            Continue to Checkout
          </Link>
        </aside>
      </div>
    </div>
  );
}
