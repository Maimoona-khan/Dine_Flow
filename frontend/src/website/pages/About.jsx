import { Link } from "react-router-dom";
import { FiHeart, FiStar, FiUsers } from "react-icons/fi";
import { restaurantConfig } from "../config/restaurant";

export default function About() {
  return (
    <div className="bg-[#fbf8f2]">
      <section className="relative isolate overflow-hidden bg-[#071d1a] py-20">
        <img
          src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1800&q=85"
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#071d1a] to-[#071d1a]/65" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#d6ae73]">Our story</p>
          <h1 className="mt-3 font-serif text-5xl font-bold text-white sm:text-6xl">Welcome to {restaurantConfig.name}</h1>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="relative min-h-[480px] overflow-hidden rounded-[2.5rem]">
          <img
            src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=85"
            alt={`${restaurantConfig.name} dining experience`}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#ad7d43]">Who we are</p>
          <h2 className="mt-3 font-serif text-4xl font-bold text-[#18312d] sm:text-5xl">Hospitality in every detail</h2>
          <p className="mt-6 text-base leading-8 text-[#60706d]">{restaurantConfig.story}</p>
          <div className="mt-7 rounded-2xl border-l-4 border-[#d6ae73] bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#ad7d43]">Our mission</p>
            <p className="mt-2 font-serif text-xl font-bold text-[#18312d]">{restaurantConfig.mission}</p>
          </div>
        </div>
      </section>

      <section className="bg-[#edf1e8]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-5 md:grid-cols-3">
            {[
              { icon: FiStar, title: "Quality ingredients", copy: "Fresh, carefully selected ingredients are the foundation of every dish." },
              { icon: FiHeart, title: "Prepared with care", copy: "Our menu is made with attention to flavor, consistency, and presentation." },
              { icon: FiUsers, title: "People first", copy: "Friendly service and a comfortable atmosphere make every visit welcoming." },
            ].map(({ icon: Icon, title, copy }) => (
              <article key={title} className="rounded-[2rem] bg-white p-7">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#edf1e8] text-[#ad7d43]"><Icon /></span>
                <h3 className="mt-5 font-serif text-2xl font-bold text-[#18312d]">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-[#60706d]">{copy}</p>
              </article>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link to="/menu" className="inline-flex rounded-full bg-[#18312d] px-7 py-4 text-sm font-bold text-white">
              Explore Our Menu
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
