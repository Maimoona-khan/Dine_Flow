import { useState } from "react";
import { FiArrowUpRight, FiMail, FiMapPin, FiPhone, FiSend } from "react-icons/fi";
import { useRestaurantConfig } from "../context/useRestaurantConfig";

const fieldClassName =
  "mt-2 block w-full rounded-lg border border-[#d9ddd8] bg-white px-4 py-3 text-sm text-[#18312d] outline-none transition placeholder:text-[#89938e] focus:border-[#ad7d43] focus:ring-2 focus:ring-[#ad7d43]/20";

export default function Contact() {
  const restaurant = useRestaurantConfig();
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  const [feedback, setFeedback] = useState(null);
  const contactDetails = [
    restaurant.phone && {
      label: restaurant.phone,
      href: `tel:${restaurant.phone}`,
      icon: FiPhone,
    },
    restaurant.email && {
      label: restaurant.email,
      href: `mailto:${restaurant.email}`,
      icon: FiMail,
    },
    restaurant.address && {
      label: restaurant.address,
      icon: FiMapPin,
    },
  ].filter(Boolean);

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setFeedback(null);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!restaurant.email) {
      setFeedback({
        type: "error",
        message: "The message form is not available yet. Please contact the restaurant directly.",
      });
      return;
    }

    const body = [
      `Name: ${form.name}`,
      `Email: ${form.email}`,
      `Phone: ${form.phone || "Not provided"}`,
      "",
      form.message,
    ].join("\n");
    const mailto = `mailto:${restaurant.email}?${new URLSearchParams({
      subject: form.subject,
      body,
    }).toString()}`;

    window.location.href = mailto;
    setFeedback({
      type: "success",
      message: "Your email app should open with your message. Send it there to complete delivery.",
    });
  };

  return (
    <section className="relative isolate overflow-hidden bg-[#071d1a] px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
      <img
        src="https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=2000&q=85"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-[#071d1a]/75" aria-hidden="true" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(7,29,26,.1)_0%,rgba(7,29,26,.64)_100%)]" aria-hidden="true" />

      <div className="relative mx-auto max-w-7xl">
        <div className="card-hover mx-auto max-w-3xl rounded-[1.75rem] border border-white/70 bg-white p-6 text-[#18312d] shadow-[0_30px_90px_rgba(0,0,0,.4)] sm:p-9 lg:p-11">
          <header className="mx-auto max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#ad7d43]">We’d love to hear from you</p>
            <h1 className="mt-3 font-serif text-4xl font-bold sm:text-5xl">Contact Us</h1>
            <p className="mt-4 text-sm leading-6 text-[#60706d] sm:text-base">
              Have a question, a special request, or something to share? Send us a message and we’ll be happy to help.
            </p>
          </header>

          <form onSubmit={handleSubmit} className="mt-8 grid gap-5">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block text-left text-xs font-semibold tracking-wide text-[#18312d]">
                Your name
                <input
                  autoComplete="name"
                  className={fieldClassName}
                  maxLength={100}
                  name="name"
                  onChange={updateField}
                  placeholder="Full name"
                  required
                  value={form.name}
                />
              </label>
              <label className="block text-left text-xs font-semibold tracking-wide text-[#18312d]">
                Email address
                <input
                  autoComplete="email"
                  className={fieldClassName}
                  maxLength={254}
                  name="email"
                  onChange={updateField}
                  placeholder="you@example.com"
                  required
                  type="email"
                  value={form.email}
                />
              </label>
              <label className="block text-left text-xs font-semibold tracking-wide text-[#18312d]">
                Phone number <span className="font-normal text-[#89938e]">(optional)</span>
                <input
                  autoComplete="tel"
                  className={fieldClassName}
                  maxLength={40}
                  name="phone"
                  onChange={updateField}
                  placeholder="Your phone number"
                  type="tel"
                  value={form.phone}
                />
              </label>
              <label className="block text-left text-xs font-semibold tracking-wide text-[#18312d]">
                Subject
                <input
                  className={fieldClassName}
                  maxLength={120}
                  name="subject"
                  onChange={updateField}
                  placeholder="How can we help?"
                  required
                  value={form.subject}
                />
              </label>
            </div>
            <label className="block text-left text-xs font-semibold tracking-wide text-[#18312d]">
              Message
              <textarea
                className={`${fieldClassName} min-h-32 resize-y`}
                maxLength={3000}
                name="message"
                onChange={updateField}
                placeholder="Write your message here..."
                required
                rows={5}
                value={form.message}
              />
            </label>

            {feedback && (
              <p
                className={`text-sm leading-6 ${feedback.type === "error" ? "text-[#a12b1b]" : "text-[#1f6b46]"}`}
                role={feedback.type === "error" ? "alert" : "status"}
              >
                {feedback.message}
              </p>
            )}

            <div className="text-center">
              <button
                type="submit"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#d6ae73] px-7 py-3 text-sm font-bold text-[#071d1a] transition hover:bg-[#e6c48e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ad7d43] focus-visible:ring-offset-2"
              >
                Send a message <FiSend aria-hidden="true" />
              </button>
              {restaurant.email && (
                <p className="mt-3 text-xs text-[#60706d]">Your email app will open to send your message.</p>
              )}
            </div>
          </form>

          {contactDetails.length > 0 && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 border-t border-[#18312d]/10 pt-6">
              {contactDetails.map(({ label, href, icon: Icon }) => {
                const content = (
                  <>
                    <Icon className="shrink-0 text-[#ad7d43]" aria-hidden="true" />
                    <span className="max-w-[240px] truncate">{label}</span>
                    {href && <FiArrowUpRight className="shrink-0 opacity-65" aria-hidden="true" />}
                  </>
                );

                return href ? (
                  <a key={label} href={href} className="inline-flex items-center gap-2 text-xs text-[#60706d] transition hover:text-[#18312d]">
                    {content}
                  </a>
                ) : (
                  <span key={label} className="inline-flex items-center gap-2 text-xs text-[#60706d]">
                    {content}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
