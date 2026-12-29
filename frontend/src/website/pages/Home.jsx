import { Link } from "react-router-dom";
import { FiArrowRight, FiClock, FiHeart, FiMapPin, FiStar } from "react-icons/fi";
import { restaurantConfig } from "../config/restaurant";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";

const categories = [
  {
    name: "Chef's Specials",
    description: "Signature dishes made to be remembered",
    image: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85",
  },
  {
    name: "From the Grill",
    description: "Bold flavors, expertly flame-kissed",
    image: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=85",
  },
  {
    name: "Fresh & Light",
    description: "Bright plates for every appetite",
    image: "https://images.unsplash.com/photo-1546793665-c746b2a8bf9c?auto=format&fit=crop&w=900&q=85",
  },
];

export default function Home() {
  return (
    <>
      <section className="relative isolate min-h-[520px] overflow-hidden bg-[#071d1a] sm:min-h-[580px] lg:min-h-[640px]">
        <img
          src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=2000&q=85"
          alt="Warmly lit restaurant dining room"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover opacity-65 scale-[1.02]"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#071d1a_0%,rgba(7,29,26,.92)_42%,rgba(7,29,26,.18)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#071d1a] to-transparent" />
        <div className="relative mx-auto flex min-h-[520px] max-w-7xl items-center px-4 py-14 sm:min-h-[580px] sm:px-6 sm:py-16 lg:min-h-[640px] lg:px-8">
          <div className="max-w-[680px]">
            <p className="mb-5 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.28em] text-[#d6ae73]">
              <span className="h-px w-10 bg-[#d6ae73]" />
              {restaurantConfig.tagline}
            </p>
            <h1 className="font-serif text-5xl font-bold leading-[1.02] text-white sm:text-6xl lg:text-[78px]">
              Gather around
              <span className="block text-[#d6ae73]">something memorable.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-white/75 sm:text-lg">
              {restaurantConfig.description}
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button as={Link} to="/menu" variant="gold" size="lg" className="shadow-[0_16px_40px_rgba(215,173,114,.18)]">
                Explore Menu <FiArrowRight />
              </Button>
              <Button as={Link} to="/checkout" size="lg" className="border border-white/25 bg-white/8 text-white hover:bg-white/15">
                Order Now
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-[#18312d]/10 bg-white">
        <div className="mx-auto grid max-w-7xl divide-y divide-[#18312d]/10 px-4 sm:px-6 md:grid-cols-3 md:divide-x md:divide-y-0 lg:px-8">
          <div className="flex items-center gap-4 py-6">
            <FiClock className="text-xl text-[#ad7d43]" />
            <div><p className="text-xs font-bold uppercase tracking-wider text-[#83918e]">Open today</p><p className="mt-1 text-sm font-semibold">See opening hours</p></div>
          </div>
          <div className="flex items-center gap-4 py-6 md:px-8">
            <FiMapPin className="text-xl text-[#ad7d43]" />
            <div><p className="text-xs font-bold uppercase tracking-wider text-[#83918e]">Visit us</p><p className="mt-1 text-sm font-semibold">{restaurantConfig.address || "Restaurant location"}</p></div>
          </div>
          <div className="flex items-center gap-4 py-6 md:pl-8">
            <FiStar className="text-xl text-[#ad7d43]" />
            <div><p className="text-xs font-bold uppercase tracking-wider text-[#83918e]">Freshly prepared</p><p className="mt-1 text-sm font-semibold">Quality in every order</p></div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="gold" className="mx-auto">Discover our menu</Badge>
          <h2 className="mt-3 font-serif text-4xl font-bold text-[#18312d] sm:text-5xl">Something for every craving</h2>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {categories.map((category, index) => (
            <Link
              key={category.name}
              to="/menu"
              className="group relative min-h-[390px] overflow-hidden rounded-[2rem] bg-[#18312d] text-white shadow-[0_18px_60px_rgba(23,56,47,.10)]"
            >
              <img
                src={category.image}
                alt={category.name}
                className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071d1a] via-[#071d1a]/45 to-transparent" />
              <div className="relative flex h-[390px] flex-col justify-end p-7">
                <Badge className="mb-3 w-fit bg-white/12 text-[#e6c48e]" variant="outline">
                  {index === 0 ? "Popular" : "Explore"}
                </Badge>
                <h3 className="font-serif text-3xl font-bold">{category.name}</h3>
                <p className="mt-2 max-w-xs text-sm leading-6 text-white/75">{category.description}</p>
                <span className="mt-5 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 backdrop-blur transition group-hover:border-[#d6ae73] group-hover:bg-[#d6ae73] group-hover:text-[#071d1a]">
                  <FiArrowRight />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-[#edf1e8]">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="relative min-h-[420px] overflow-hidden rounded-[2.5rem] bg-[#18312d]">
            <img
              src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=85"
              alt="DineFlow restaurant dining table"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#071d1a]/70 to-transparent" />
            <p className="absolute bottom-7 left-7 max-w-xs font-serif text-3xl font-bold text-white">
              Made fresh. Served with care.
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#ad7d43]">Our story</p>
            <h2 className="mt-3 font-serif text-4xl font-bold text-[#18312d] sm:text-5xl">
              Food that brings people together
            </h2>
            <p className="mt-6 text-base leading-8 text-[#60706d]">
              From relaxed lunches to memorable dinners, {restaurantConfig.name} focuses on generous hospitality, quality ingredients, and dishes prepared with attention to detail.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {[
                ["Fresh ingredients", "Carefully selected for quality and flavor."],
                ["Warm hospitality", "Thoughtful service from arrival to the last bite."],
              ].map(([title, copy]) => (
                <div key={title} className="rounded-2xl bg-white p-5">
                  <FiHeart className="text-[#ad7d43]" />
                  <h3 className="mt-3 font-bold">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[#60706d]">{copy}</p>
                </div>
              ))}
            </div>
            <Link to="/about" className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-[#18312d]">
              Discover our story <FiArrowRight />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
