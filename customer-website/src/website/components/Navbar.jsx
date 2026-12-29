import { useState } from "react";
import { NavLink, Link } from "react-router-dom";
import { FiCoffee, FiMail, FiMapPin, FiMenu, FiPhone, FiShoppingBag, FiX } from "react-icons/fi";
import { FaFacebookF, FaInstagram, FaWhatsapp } from "react-icons/fa";
import { useCart } from "../context/useCart";
import { useRestaurantConfig } from "../context/useRestaurantConfig";

const links = [
  { label: "Home", to: "/" },
  { label: "Menu", to: "/menu" },
  { label: "About", to: "/about" },
  { label: "Contact", to: "/contact" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { count } = useCart();
  const restaurant = useRestaurantConfig();
  const contactDetails = [
    { type: "address", value: restaurant.address, icon: FiMapPin },
    { type: "phone", value: restaurant.phone, href: `tel:${restaurant.phone}`, icon: FiPhone },
    { type: "email", value: restaurant.email, href: `mailto:${restaurant.email}`, icon: FiMail },
  ].filter((detail) => detail.value);
  const mobileContact = contactDetails.find((detail) => detail.type === "phone")
    || contactDetails.find((detail) => detail.type === "email")
    || contactDetails[0];
  const socialLinks = [
    { label: "Instagram", href: restaurant.instagram, icon: FaInstagram },
    { label: "Facebook", href: restaurant.facebook, icon: FaFacebookF },
    { label: "WhatsApp", href: restaurant.whatsapp, icon: FaWhatsapp },
  ];

  const renderTopbarContent = (decorative = false) => {
    const renderContact = ({ type, value, href, icon: Icon }) => {
      const visibility = type === "address" ? "hidden xl:inline-flex" : "inline-flex";
      const content = (
        <>
          <Icon className="shrink-0 text-[#9b713f]" aria-hidden="true" />
          <span className="truncate">{value}</span>
        </>
      );

      if (decorative || !href) {
        return (
          <span key={type} className={`${visibility} max-w-[220px] items-center gap-1.5 rounded-full px-2 py-1`}>
            {content}
          </span>
        );
      }

      return (
        <a key={type} href={href} className={`${visibility} max-w-[220px] items-center gap-1.5 rounded-full px-2 py-1 transition hover:bg-white/80 hover:text-[#9b713f]`}>
          {content}
        </a>
      );
    };

    return (
      <div
        role={decorative ? undefined : "group"}
        aria-label={decorative ? undefined : "Restaurant contact and social links"}
        aria-hidden={decorative || undefined}
        className="flex h-11 w-max shrink-0 items-center justify-center gap-2 px-4 text-[10px] font-semibold sm:gap-3 sm:px-6 lg:px-8"
      >
        {contactDetails.length > 0 ? (
          <div className="min-w-0">
            <div className="flex max-w-[55vw] items-center sm:hidden">
              {mobileContact.href && !decorative ? (
                <a href={mobileContact.href} className="inline-flex items-center gap-1.5 truncate rounded-full px-2 py-1 transition hover:bg-white/80">
                  <mobileContact.icon className="shrink-0 text-[#9b713f]" aria-hidden="true" />
                  <span className="truncate">{mobileContact.value}</span>
                </a>
              ) : (
                <span className="inline-flex items-center gap-1.5 truncate rounded-full px-2 py-1">
                  <mobileContact.icon className="shrink-0 text-[#9b713f]" aria-hidden="true" />
                  <span className="truncate">{mobileContact.value}</span>
                </span>
              )}
            </div>
            <div className="hidden items-center gap-1 sm:flex lg:gap-2">
              {contactDetails.map(renderContact)}
            </div>
          </div>
        ) : decorative ? (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-1">
            <FiMail className="text-[#9b713f]" aria-hidden="true" />
            <span>Questions? Get in touch</span>
          </span>
        ) : (
          <Link to="/contact" className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-1 transition hover:bg-white/80 hover:text-[#9b713f]">
            <FiMail className="text-[#9b713f]" aria-hidden="true" />
            <span>Questions? Get in touch</span>
          </Link>
        )}
        <span className="h-3 w-px shrink-0 bg-[#18312d]/20" aria-hidden="true" />
        <div className="flex shrink-0 items-center gap-1" role={decorative ? undefined : "group"} aria-label={decorative ? undefined : "Social media"}>
          {socialLinks.map(({ label, href, icon: Icon }) => {
            const icon = <Icon size={13} aria-hidden="true" />;
            const className = "flex h-5 w-5 items-center justify-center rounded-full border border-[#18312d]/15 bg-white/70 transition hover:border-[#18312d] hover:bg-[#18312d] hover:text-white";

            if (decorative || !href) {
              return (
                <span key={label} className={`${className} text-[#18312d]/70`}>
                  {icon}
                </span>
              );
            }

            return (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                className={`${className} focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#18312d]`}
              >
                {icon}
              </a>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="announcement-window h-11 border-b border-[#d6ae73]/35 bg-[#f5f0e7] text-[#18312d]">
        <div className="announcement-track">
          {renderTopbarContent()}
          {renderTopbarContent(true)}
        </div>
      </div>
      <header className="sticky top-0 z-50 border-b border-[#d6ae73]/25 bg-[#071d1a]/95 text-white backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-3"
            onClick={() => setOpen(false)}
            aria-label={`${restaurant.name} home`}
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#d6ae73]/50 bg-gradient-to-br from-[#e6c48e] to-[#b78a50] text-[#071d1a] shadow-[0_8px_24px_rgba(215,173,114,0.18)]">
              <FiCoffee size={21} aria-hidden="true" />
            </span>
            <span>
              <span className="block font-serif text-xl font-bold leading-none">
                {restaurant.name}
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
    </>
  );
}
