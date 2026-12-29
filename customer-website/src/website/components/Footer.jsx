import { Link } from "react-router-dom";
import { FiClock, FiMail, FiMapPin, FiPhone } from "react-icons/fi";
import { useRestaurantConfig } from "../context/useRestaurantConfig";

export default function Footer() {
  const restaurant = useRestaurantConfig();

  return (
    <footer className="bg-[#071d1a] text-center text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div className="flex flex-col items-center">
          <p className="font-serif text-2xl font-bold">{restaurant.name}</p>
          <p className="mx-auto mt-4 max-w-xs text-sm leading-7 text-white/60">
            {restaurant.description}
          </p>
        </div>

        <div className="flex flex-col items-center">
          <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-[#d6ae73]">Explore</h2>
          <div className="mt-5 flex flex-col gap-3 text-sm text-white/70">
            <Link className="hover:text-white" to="/menu">Menu</Link>
            <Link className="hover:text-white" to="/about">About us</Link>
            <Link className="hover:text-white" to="/track-order">Track order</Link>
            <Link className="hover:text-white" to="/contact">Contact</Link>
          </div>
        </div>

        <div className="flex flex-col items-center">
          <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-[#d6ae73]">Opening hours</h2>
          <div className="mt-5 space-y-3 text-sm text-white/70">
            {restaurant.openingHours.map((item) => (
              <div key={item.label} className="flex flex-col items-center gap-1">
                <FiClock className="text-[#d6ae73]" />
                <p><span className="block text-white/90">{item.label}</span>{item.hours}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-center">
          <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-[#d6ae73]">Find us</h2>
          <div className="mt-5 space-y-3 text-sm text-white/70">
            {restaurant.address && (
              <p className="flex flex-col items-center gap-1"><FiMapPin className="text-[#d6ae73]" />{restaurant.address}</p>
            )}
            {restaurant.phone && (
              <p className="flex flex-col items-center gap-1"><FiPhone className="text-[#d6ae73]" />{restaurant.phone}</p>
            )}
            {restaurant.email && (
              <p className="flex flex-col items-center gap-1"><FiMail className="text-[#d6ae73]" />{restaurant.email}</p>
            )}
            {!restaurant.address && !restaurant.phone && !restaurant.email && (
              <p>Restaurant details can be configured by the owner.</p>
            )}
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-white/45 sm:flex-row sm:justify-between sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} {restaurant.name}. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
