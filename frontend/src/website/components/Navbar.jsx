import { useState } from "react";
import { NavLink, Link } from "react-router-dom";
import { FiCoffee, FiMenu, FiShoppingBag, FiX } from "react-icons/fi";
import { restaurantConfig } from "../config/restaurant";
import { useCart } from "../context/useCart";

const links = [
  { label: "Home", to: "/" },
  { label: "Menu", to: "/menu" },
  { label: "About", to: "/about" },
  { label: "Contact", to: "/contact" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { count } = useCart();

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#071d1a]/90 text-white backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="flex items-center gap-3"
          onClick={() => setOpen(false)}
          aria-label={`${restaurantConfig.name} home`}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#d6ae73]/50 bg-gradient-to-br from-[#e6c48e] to-[#b78a50] text-[#071d1a] shadow-[0_8px_24px_rgba(215,173,114,0.18)]">
            <FiCoffee size={21} aria-hidden="true" />
          </span>
          <span>
            <span className="block font-serif text-xl font-bold leading-none">
              {restaurantConfig.name}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-8 lg:flex" aria-label="Main navigation">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/"}
              className={({ isActive }) =>
                `text-sm font-semibold transition ${
                  isActive ? "text-[#d6ae73]" : "text-white/75 hover:text-white"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/cart"
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white transition hover:border-[#d6ae73] hover:text-[#d6ae73]"
            aria-label="Shopping cart"
          >
            <FiShoppingBag size={17} />
            {count > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#d6ae73] px-1 text-[9px] font-black text-[#071d1a]">
                {count}
              </span>
            )}
          </Link>
          <Link
            to="/menu"
            className="hidden rounded-full bg-[#d6ae73] px-5 py-3 text-sm font-bold text-[#071d1a] transition hover:bg-[#e6c48e] sm:inline-flex"
          >
            Order Now
          </Link>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 lg:hidden"
            aria-expanded={open}
            aria-label={open ? "Close navigation" : "Open navigation"}
          >
            {open ? <FiX /> : <FiMenu />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-white/10 px-4 py-4 lg:hidden" aria-label="Mobile navigation">
          <div className="mx-auto flex max-w-7xl flex-col">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === "/"}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-4 py-3 text-sm font-semibold ${
                    isActive ? "bg-white/10 text-[#d6ae73]" : "text-white/80"
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
