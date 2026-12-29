import { Link } from "react-router-dom";
import { FiClock, FiMail, FiMapPin, FiPhone } from "react-icons/fi";
import { restaurantConfig } from "../config/restaurant";

export default function Footer() {
  return (
    <footer className="bg-[#071d1a] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div>
          <p className="font-serif text-2xl font-bold">{restaurantConfig.name}</p>
          <p className="mt-4 max-w-xs text-sm leading-7 text-white/60">
            {restaurantConfig.description}
          </p>
        </div>

        <div>
          <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-[#d6ae73]">Explore</h2>
          <div className="mt-5 flex flex-col gap-3 text-sm text-white/70">
            <Link className="hover:text-white" to="/menu">Menu</Link>
            <Link className="hover:text-white" to="/about">About us</Link>
            <Link className="hover:text-white" to="/track-order">Track order</Link>
            <Link className="hover:text-white" to="/contact">Contact</Link>
          </div>
        </div>

        <div>
          <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-[#d6ae73]">Opening hours</h2>
          <div className="mt-5 space-y-3 text-sm text-white/70">
            {restaurantConfig.openingHours.map((item) => (
              <div key={item.label} className="flex gap-3">
                <FiClock className="mt-0.5 shrink-0 text-[#d6ae73]" />
                <p><span className="block text-white/90">{item.label}</span>{item.hours}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-[#d6ae73]">Find us</h2>
          <div className="mt-5 space-y-3 text-sm text-white/70">
            {restaurantConfig.address && (
              <p className="flex gap-3"><FiMapPin className="mt-0.5 shrink-0 text-[#d6ae73]" />{restaurantConfig.address}</p>
            )}
            {restaurantConfig.phone && (
              <p className="flex gap-3"><FiPhone className="mt-0.5 shrink-0 text-[#d6ae73]" />{restaurantConfig.phone}</p>
            )}
            {restaurantConfig.email && (
              <p className="flex gap-3"><FiMail className="mt-0.5 shrink-0 text-[#d6ae73]" />{restaurantConfig.email}</p>
            )}
            {!restaurantConfig.address && !restaurantConfig.phone && !restaurantConfig.email && (
              <p>Restaurant details can be configured by the owner.</p>
            )}
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-white/45 sm:flex-row sm:justify-between sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} {restaurantConfig.name}. All rights reserved.</p>
          <Link to="/login" className="hover:text-white">Staff access</Link>
        </div>
      </div>
    </footer>
  );
}
