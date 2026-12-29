import { FiClock, FiMail, FiMapPin, FiPhone } from "react-icons/fi";
import { restaurantConfig } from "../config/restaurant";

export default function Contact() {
  return (
    <div className="bg-[#fbf8f2]">
      <section className="border-b border-[#18312d]/8 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#ad7d43]">Get in touch</p>
          <h1 className="mt-3 font-serif text-5xl font-bold text-[#18312d]">Contact Us</h1>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-[380px_minmax(0,1fr)] lg:px-8">
        <div className="space-y-4">
          {restaurantConfig.address && (
            <div className="rounded-2xl bg-white p-5">
              <p className="flex items-center gap-3 font-bold text-[#18312d]"><FiMapPin className="text-[#ad7d43]" />Address</p>
              <p className="mt-3 text-sm leading-6 text-[#60706d]">{restaurantConfig.address}</p>
            </div>
          )}
          {restaurantConfig.phone && (
            <a href={`tel:${restaurantConfig.phone}`} className="block rounded-2xl bg-white p-5">
              <p className="flex items-center gap-3 font-bold text-[#18312d]"><FiPhone className="text-[#ad7d43]" />Phone</p>
              <p className="mt-3 text-sm text-[#60706d]">{restaurantConfig.phone}</p>
            </a>
          )}
          {restaurantConfig.email && (
            <a href={`mailto:${restaurantConfig.email}`} className="block rounded-2xl bg-white p-5">
              <p className="flex items-center gap-3 font-bold text-[#18312d]"><FiMail className="text-[#ad7d43]" />Email</p>
              <p className="mt-3 text-sm text-[#60706d]">{restaurantConfig.email}</p>
            </a>
          )}
          <div className="rounded-2xl bg-[#18312d] p-5 text-white">
            <p className="flex items-center gap-3 font-bold"><FiClock className="text-[#d6ae73]" />Opening hours</p>
            <div className="mt-4 space-y-3 text-sm text-white/70">
              {restaurantConfig.openingHours.map((item) => (
                <p key={item.label} className="flex justify-between gap-4">
                  <span>{item.label}</span>
                  <span className="text-right">{item.hours}</span>
                </p>
              ))}
            </div>
          </div>
        </div>

        <div className="min-h-[420px] overflow-hidden rounded-[2.5rem] bg-[#edf1e8]">
          {restaurantConfig.mapUrl ? (
            <iframe
              src={restaurantConfig.mapUrl}
              title={`${restaurantConfig.name} location`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full min-h-[420px] w-full border-0"
            />
          ) : (
            <div className="flex min-h-[420px] items-center justify-center p-8 text-center">
              <div>
                <FiMapPin className="mx-auto text-3xl text-[#ad7d43]" />
                <h2 className="mt-4 font-serif text-2xl font-bold text-[#18312d]">Location details</h2>
                <p className="mt-2 text-sm text-[#60706d]">The restaurant address and map link can be configured by the owner.</p>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
