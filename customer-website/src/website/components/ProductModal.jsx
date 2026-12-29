import { useEffect, useMemo, useState } from "react";
import { FiMinus, FiPlus, FiX } from "react-icons/fi";
import { getMenuItemBasePrice } from "../../services/menuPricing";
import { useCart } from "../context/useCart";
import * as Dialog from "@radix-ui/react-dialog";

const formatPrice = (price) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(Number(price || 0));

export default function ProductModal({ item, onClose }) {
  const { addItem } = useCart();
  const [size, setSize] = useState("");
  const [addons, setAddons] = useState([]);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!item) return;
    const handleEscape = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [item, onClose]);

  const unitPrice = useMemo(() => {
    if (!item) return 0;
    const base = getMenuItemBasePrice(item, "dine-in", size);
    const addonTotal = addons.reduce((sum, name) => {
      const addon = item.addons?.find((option) => option.name === name);
      return sum + Number(addon?.price || 0);
    }, 0);
    return base + addonTotal;
  }, [addons, item, size]);
  const takeawayUnitPrice = useMemo(() => {
    if (!item) return 0;
    const base = getMenuItemBasePrice(item, "takeaway", size);
    const addonTotal = addons.reduce((sum, name) => {
      const addon = item.addons?.find((option) => option.name === name);
      return sum + Number(addon?.price || 0);
    }, 0);
    return base + addonTotal;
  }, [addons, item, size]);

  if (!item) return null;

  const toggleAddon = (name) =>
    setAddons((current) =>
      current.includes(name)
        ? current.filter((value) => value !== name)
        : [...current, name],
    );

  const handleAdd = () => {
    if (item.sizesEnabled && !size) return;
    const selectedAddons = addons
      .map((name) => item.addons?.find((option) => option.name === name))
      .filter(Boolean)
      .map((addon) => ({ name: addon.name, price: Number(addon.price) }));
    const key = JSON.stringify({
      menuItem: item._id,
      size: item.sizesEnabled ? size : "",
      addons: selectedAddons.map((addon) => addon.name).sort(),
    });
    addItem({
      key,
      menuItem: item._id,
      name: item.name,
      image: item.image,
      size: item.sizesEnabled ? size : "",
      addons: selectedAddons,
      quantity,
      unitPrice,
      takeawayUnitPrice,
    });
    onClose();
  };

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[80] bg-[#071d1a]/75 backdrop-blur-sm" />
        <Dialog.Content
          className="fixed inset-x-0 bottom-0 z-[81] flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-[#fbf8f2] shadow-2xl sm:inset-0 sm:m-auto sm:max-h-[88dvh] sm:max-w-4xl sm:flex-row sm:rounded-3xl"
          aria-describedby={undefined}
        >
        <div className="relative h-36 shrink-0 overflow-hidden sm:h-auto sm:min-h-[28rem] sm:w-[38%]">
          <img
            src={item.image || "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1200&q=85"}
            alt={item.name}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#071d1a]/35 to-transparent sm:bg-gradient-to-r sm:from-transparent sm:to-[#071d1a]/10" />
          <Dialog.Close
            type="button"
            className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-white/95 text-[#18312d] shadow-lg transition hover:bg-white"
            aria-label="Close customization"
          >
            <FiX />
          </Dialog.Close>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#ad7d43]">
            {item.category?.name || "Menu"}
          </p>
          <Dialog.Title className="mt-1.5 font-serif text-2xl font-bold text-[#18312d]">{item.name}</Dialog.Title>
          {item.description && (
            <p className="mt-2 text-sm leading-6 text-[#60706d]">{item.description}</p>
          )}

          {item.sizesEnabled && (
            <fieldset className="mt-5">
              <legend className="font-bold text-[#18312d]">Choose a size <span className="text-red-600">*</span></legend>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {item.sizes.map((option) => (
                  <label
                    key={option.name}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 text-sm transition ${
                      size === option.name
                        ? "border-[#ad7d43] bg-[#f4eddf] shadow-sm"
                        : "border-[#18312d]/10 bg-white hover:border-[#ad7d43]/50"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="size"
                        value={option.name}
                        checked={size === option.name}
                        onChange={() => setSize(option.name)}
                        className="accent-[#ad7d43]"
                      />
                      <span className="font-semibold">{option.name}</span>
                    </span>
                    <span className="font-bold">{formatPrice(option.price)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {item.addons?.length > 0 && (
            <fieldset className="mt-5">
              <legend className="font-bold text-[#18312d]">Add-ons <span className="text-xs font-normal text-[#83918e]">(optional)</span></legend>
              <div className="mt-3 space-y-2">
                {item.addons.map((addon) => (
                  <label
                    key={addon.name}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border bg-white p-3 text-sm transition ${
                      addons.includes(addon.name)
                        ? "border-[#ad7d43] bg-[#fdfaf4] shadow-sm"
                        : "border-[#18312d]/10 hover:border-[#ad7d43]/50"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={addons.includes(addon.name)}
                        onChange={() => toggleAddon(addon.name)}
                        className="h-4 w-4 accent-[#ad7d43]"
                      />
                      <span className="font-semibold">{addon.name}</span>
                    </span>
                    <span className="font-bold">+{formatPrice(addon.price)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <div className="mt-5 flex flex-row items-center gap-3 border-t border-[#18312d]/10 pt-4">
            <div className="flex items-center rounded-full border border-[#18312d]/10 bg-white p-1">
              <button
                type="button"
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-[#edf1e8]"
                aria-label="Decrease quantity"
              >
                <FiMinus />
              </button>
              <span className="w-12 text-center font-bold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((value) => value + 1)}
                className="flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-[#edf1e8]"
                aria-label="Increase quantity"
              >
                <FiPlus />
              </button>
            </div>
            <button
              type="button"
              onClick={handleAdd}
              disabled={item.sizesEnabled && !size}
              className="flex min-h-12 flex-1 items-center justify-between gap-3 rounded-xl bg-[#18312d] px-4 text-sm font-bold text-white transition hover:bg-[#0b2420] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>Add to Cart</span>
              <span>{formatPrice(unitPrice * quantity)}</span>
            </button>
          </div>
        </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
