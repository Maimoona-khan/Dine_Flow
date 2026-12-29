import { Link } from "react-router-dom";
import { FiArrowRight, FiCoffee, FiSmile, FiSun } from "react-icons/fi";
import { useRestaurantConfig } from "../context/useRestaurantConfig";

export default function About() {
  const restaurant = useRestaurantConfig();

  return (
    <div className="bg-[#fbf8f2]">
      <section className="bg-[#071d1a] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#d6ae73]">Our story</p>
          <h1 className="mt-3 max-w-3xl font-serif text-4xl font-bold leading-tight text-white sm:text-6xl">
            Good food. Genuine hospitality.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-white/70">
            Discover the care, craft, and welcoming spirit behind {restaurant.name}.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="relative min-h-[380px] overflow-hidden rounded-[2.5rem] bg-[#18312d] sm:min-h-[480px]">
          <img
            src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=85"
            alt="A thoughtfully prepared restaurant table"
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#071d1a]/70 via-transparent to-transparent" />
          <p className="absolute bottom-7 left-7 max-w-xs font-serif text-2xl font-bold text-white sm:text-3xl">
            Made with care, shared with joy.
          </p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#ad7d43]">Who we are</p>
          <h2 className="mt-3 font-serif text-4xl font-bold text-[#18312d] sm:text-5xl">A place to feel at home</h2>
          <p className="mt-6 text-base leading-8 text-[#60706d]">{restaurant.story}</p>
          <div className="card-hover mt-7 rounded-2xl border-l-4 border-[#d6ae73] bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#ad7d43]">Our mission</p>
            <p className="mt-2 font-serif text-xl font-bold text-[#18312d]">{restaurant.mission}</p>
          </div>
        </div>
      </section>

      <section className="bg-[#edf1e8]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-5 md:grid-cols-3">
            {[
              { icon: FiSun, title: "Fresh by nature", copy: "Carefully selected ingredients bring quality and flavor to every plate." },
              { icon: FiCoffee, title: "Crafted with care", copy: "Every dish is prepared with attention to flavor, consistency, and detail." },
              { icon: FiSmile, title: "Here for you", copy: "Warm, thoughtful service makes every guest feel welcome." },
            ].map(({ icon: Icon, title, copy }) => (
              <article key={title} className="card-hover rounded-[2rem] bg-white p-7">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#18312d] text-[#d6ae73]"><Icon aria-hidden="true" /></span>
                <h3 className="mt-5 font-serif text-2xl font-bold text-[#18312d]">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-[#60706d]">{copy}</p>
              </article>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link to="/menu" className="inline-flex items-center gap-2 rounded-full bg-[#18312d] px-7 py-4 text-sm font-bold text-white transition hover:bg-[#ad7d43]">
              Explore our menu <FiArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
