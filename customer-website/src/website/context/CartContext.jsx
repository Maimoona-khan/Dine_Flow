import { useEffect, useMemo, useState } from "react";
import { CartContext } from "./cartContext";
const storageKey = "dineflowPublicCart";

const readCart = () => {
  try {
    return JSON.parse(localStorage.getItem(storageKey) || "[]");
  } catch {
    return [];
  }
};

export function CartProvider({ children }) {
  const [items, setItems] = useState(readCart);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(items));
  }, [items]);

  const addItem = (item) => {
    setItems((current) => {
      const index = current.findIndex((entry) => entry.key === item.key);
      if (index === -1) return [...current, item];
      return current.map((entry, entryIndex) =>
        entryIndex === index
          ? { ...entry, quantity: entry.quantity + item.quantity }
          : entry,
      );
    });
  };

  const updateQuantity = (key, quantity) => {
    setItems((current) =>
      quantity < 1
        ? current.filter((item) => item.key !== key)
        : current.map((item) =>
            item.key === key ? { ...item, quantity } : item,
          ),
    );
  };

  const removeItem = (key) =>
    setItems((current) => current.filter((item) => item.key !== key));

  const clearCart = () => setItems([]);

  const total = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + Number(item.unitPrice) * Number(item.quantity),
        0,
      ),
    [items],
  );

  const count = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.quantity), 0),
    [items],
  );

  return (
    <CartContext.Provider
      value={{
        items,
        count,
        total,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
