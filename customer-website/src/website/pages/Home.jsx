import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { FiArrowRight, FiAward, FiBookOpen, FiChevronLeft, FiChevronRight, FiClock, FiMapPin, FiMessageCircle, FiPause, FiPlay, FiSmile, FiStar, FiSun } from "react-icons/fi";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Card } from "../../components/ui/card";
import { getMenuItemBasePrice } from "../../services/menuPricing";
import ProductModal from "../components/ProductModal";
import { getPublicMenu } from "../services/publicApi";
import { useRestaurantConfig } from "../context/useRestaurantConfig";

const formatPrice = (price) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(Number(price || 0));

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

const heroSlides = [
  {
    image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=2000&q=85",
    heading: "Gather around",
    highlight: "something memorable.",
  },
  {
    image: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=2000&q=85",
    heading: "Make room for",
    highlight: "your new favorite.",
    description: "Discover fresh ingredients and signature dishes prepared with care.",
  },
  {
    image: "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=2000&q=85",
    heading: "Good food,",
    highlight: "better company.",
    description: "Bring everyone together over a meal worth sharing.",
  },
];

export default function Home() {
  const restaurant = useRestaurantConfig();
  const [selectedItem, setSelectedItem] = useState(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const menuQuery = useQuery({
    queryKey: ["public-menu"],
    queryFn: getPublicMenu,
  });
  const featuredItems = menuQuery.data?.menuItems?.slice(0, 3) || [];
  const currentSlide = heroSlides[activeSlide];

  useEffect(() => {
    if (isPaused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setActiveSlide((current) => (current + 1) % heroSlides.length);
    }, 2200);

    return () => window.clearTimeout(timer);
  }, [activeSlide, isPaused]);

  return (
    <>
      <section
        aria-label="Restaurant highlights"
        aria-roledescription="carousel"
        className="relative isolate min-h-[440px] overflow-hidden border-t border-[#d6ae73]/20 bg-[#071d1a] sm:min-h-[480px] lg:min-h-[500px]"
      >
        <img
          key={currentSlide.image}
          src={currentSlide.image}
          alt=""
          fetchPriority={activeSlide === 0 ? "high" : "auto"}
          className="hero-slide-image absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(7,29,26,.76)_0%,rgba(7,29,26,.62)_42%,rgba(7,29,26,.18)_100%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(7,29,26,.34)_0%,rgba(7,29,26,.08)_48%,transparent_74%)]" />
        <div className="relative mx-auto flex min-h-[440px] max-w-7xl items-center px-4 py-14 sm:min-h-[480px] sm:px-6 sm:py-14 lg:min-h-[500px] lg:px-8">
          <div
            key={currentSlide.heading}
            role="group"
            aria-roledescription="slide"
            aria-label={`${activeSlide + 1} of ${heroSlides.length}`}
            aria-live="off"
            className="hero-slide-content mx-auto w-full max-w-[680px] text-center"
          >
            <h1 className="font-serif text-4xl font-bold leading-[1.05] text-white sm:text-5xl lg:text-[64px]">
              {currentSlide.heading}
              <span className="block text-[#d6ae73]">{currentSlide.highlight}</span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-base leading-8 text-white/75 sm:text-lg">
              {currentSlide.description || restaurant.description}
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button as={Link} to="/menu" variant="gold" size="lg" className="shadow-[0_16px_40px_rgba(215,173,114,.18)]">
                Explore Menu <FiArrowRight />
              </Button>
              <Button
                as={Link}
                to="/checkout"
                variant="outline"
                size="lg"
                className="border-white bg-white text-[#071d1a] shadow-lg hover:bg-[#f5f1e8]"
              >
                Order Now
              </Button>
            </div>
          </div>
        </div>
        <div className="absolute bottom-4 right-3 z-10 flex items-center gap-1 rounded-full border border-white/15 bg-[#071d1a]/65 p-1.5 shadow-2xl backdrop-blur-md sm:bottom-5 sm:right-5 sm:gap-2 sm:p-2 lg:right-8">
          <Button
            type="button"
            aria-label="Previous slide"
            onClick={() => setActiveSlide((current) => (current - 1 + heroSlides.length) % heroSlides.length)}
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-white/85 hover:bg-white/12 hover:text-white focus-visible:ring-[#d6ae73] sm:h-10 sm:w-10"
          >
            <FiChevronLeft aria-hidden="true" />
          </Button>
          <div className="flex items-center gap-2 px-1" role="group" aria-label="Choose a slide">
            {heroSlides.map((slide, index) => (
              <Button
                key={slide.heading}
                type="button"
                aria-label={`Go to slide ${index + 1}`}
                aria-current={index === activeSlide}
                onClick={() => setActiveSlide(index)}
                variant="ghost"
                size="icon"
                className={`relative h-2.5 overflow-hidden rounded-full p-0 transition-all duration-300 focus-visible:ring-[#d6ae73] ${index === activeSlide ? "w-7 bg-white/25" : "w-2.5 bg-white/55 hover:bg-white"}`}
              >
                {index === activeSlide && (
                  <span
                    key={`${activeSlide}-${isPaused}`}
                    className={`hero-carousel-progress absolute inset-0 rounded-full bg-[#d6ae73] ${isPaused ? "[animation-play-state:paused]" : ""}`}
                    aria-hidden="true"
                  />
                )}
              </Button>
            ))}
          </div>
          <Button
            type="button"
            aria-label="Next slide"
            onClick={() => setActiveSlide((current) => (current + 1) % heroSlides.length)}
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-white/85 hover:bg-white/12 hover:text-white focus-visible:ring-[#d6ae73] sm:h-10 sm:w-10"
          >
            <FiChevronRight aria-hidden="true" />
          </Button>
          <span className="mx-0.5 h-6 w-px bg-white/20" aria-hidden="true" />
          <Button
            type="button"
            aria-label={isPaused ? "Play carousel" : "Pause carousel"}
            aria-pressed={isPaused}
            onClick={() => setIsPaused((paused) => !paused)}
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-white/85 hover:bg-white/12 hover:text-white focus-visible:ring-[#d6ae73] sm:h-10 sm:w-10"
          >
            {isPaused ? <FiPlay aria-hidden="true" /> : <FiPause aria-hidden="true" />}
          </Button>
        </div>
      </section>

      <section className="border-b border-[#18312d]/10 bg-white">
        <div className="mx-auto grid max-w-7xl divide-y divide-[#18312d]/10 px-4 sm:px-6 md:grid-cols-3 md:divide-x md:divide-y-0 lg:px-8">
          <div className="flex items-center justify-center gap-4 py-6 text-center">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#18312d] text-[#d6ae73]"><FiClock aria-hidden="true" /></span>
            <div><p className="text-xs font-bold uppercase tracking-wider text-[#83918e]">Open today</p><p className="mt-1 text-sm font-semibold">See opening hours</p></div>
          </div>
          <div className="flex items-center justify-center gap-4 py-6 text-center md:px-8">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#18312d] text-[#d6ae73]"><FiMapPin aria-hidden="true" /></span>
            <div><p className="text-xs font-bold uppercase tracking-wider text-[#83918e]">Visit us</p><p className="mt-1 text-sm font-semibold">{restaurant.address || "Restaurant location"}</p></div>
          </div>
          <div className="flex items-center justify-center gap-4 py-6 text-center md:pl-8">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#18312d] text-[#d6ae73]"><FiStar aria-hidden="true" /></span>
            <div><p className="text-xs font-bold uppercase tracking-wider text-[#83918e]">Freshly prepared</p><p className="mt-1 text-sm font-semibold">Quality in every order</p></div>
          </div>
        </div>
      </section>

      {featuredItems.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:justify-center">
            <div>
              <Badge variant="gold">From our kitchen</Badge>
              <h2 className="mt-3 font-serif text-3xl font-bold text-[#18312d] sm:text-4xl">
                A taste of our menu
              </h2>
            </div>
            <Link to="/menu" className="inline-flex items-center justify-center gap-2 text-sm font-bold text-[#18312d] hover:text-[#ad7d43]">
              Explore full menu <FiArrowRight />
            </Link>
          </div>
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredItems.map((item) => (
              <Card key={item._id} className="overflow-hidden">
                <img
                  src={item.image || "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85"}
                  alt={item.name}
                  loading="lazy"
                  className="h-48 w-full object-cover"
                />
                <div className="p-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#ad7d43]">
                    {item.category?.name || "Menu"}
                  </p>
                  <h3 className="mt-1 font-serif text-xl font-bold text-[#18312d]">
                    {item.name}
                  </h3>
                  {item.sizesEnabled ? (
                    <div className="mt-2 space-y-1">
                      {item.sizes?.map((size) => (
                        <div key={size.name} className="flex justify-between gap-3 text-xs">
                          <span className="text-[#60706d]">{size.name}</span>
                          <span className="font-bold text-[#18312d]">{formatPrice(size.price)}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-sm font-bold text-[#18312d]">
                      {formatPrice(getMenuItemBasePrice(item))}
                    </p>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-4 w-full"
                    onClick={() => setSelectedItem(item)}
                  >
                    View details
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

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
              className="card-hover group relative min-h-[390px] overflow-hidden rounded-[2rem] bg-[#18312d] text-white shadow-[0_18px_60px_rgba(23,56,47,.10)]"
            >
              <img
                src={category.image}
                alt={category.name}
                className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071d1a] via-[#071d1a]/45 to-transparent" />
              <div className="relative flex h-[390px] flex-col items-center justify-end p-7 text-center">
                <Badge className="mb-3 w-fit bg-white/12 text-[#e6c48e]" variant="outline">
                  {index === 0 ? "Popular" : "Explore"}
                </Badge>
                <h3 className="font-serif text-3xl font-bold">{category.name}</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-white/75">{category.description}</p>
                <span className="mx-auto mt-5 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 backdrop-blur transition group-hover:border-[#d6ae73] group-hover:bg-[#d6ae73] group-hover:text-[#071d1a]">
                  <FiArrowRight />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="gold">Why DineFlow</Badge>
            <h2 className="mt-3 font-serif text-3xl font-bold text-[#18312d] sm:text-4xl">
              A little more care in every visit
            </h2>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              {
                icon: FiAward,
                title: "Quality ingredients",
                copy: "Thoughtfully selected ingredients bring balance and flavor to every dish.",
              },
              {
                icon: FiBookOpen,
                title: "Prepared with care",
                copy: "Each order is made with attention to the details that make a meal memorable.",
              },
              {
                icon: FiMessageCircle,
                title: "Warm hospitality",
                copy: "Whether you dine in or order out, we want you to feel welcome.",
              },
            ].map(({ icon: Icon, title, copy }) => (
              <article key={title} className="card-hover rounded-2xl border border-[#18312d]/8 bg-[#fbf8f2] p-6">
                <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#18312d] text-lg text-[#d6ae73]">
                  <Icon aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-serif text-xl font-bold text-[#18312d]">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#60706d]">{copy}</p>
              </article>
            ))}
          </div>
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
            <p className="absolute bottom-7 left-1/2 max-w-xs -translate-x-1/2 text-center font-serif text-3xl font-bold text-white">
              Made fresh. Served with care.
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#ad7d43]">Our story</p>
            <h2 className="mt-3 font-serif text-4xl font-bold text-[#18312d] sm:text-5xl">
              Food that brings people together
            </h2>
            <p className="mt-6 text-base leading-8 text-[#60706d]">
              From relaxed lunches to memorable dinners, {restaurant.name} focuses on generous hospitality, quality ingredients, and dishes prepared with attention to detail.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {[
                ["Fresh ingredients", "Carefully selected for quality and flavor.", FiSun],
                ["Warm hospitality", "Thoughtful service from arrival to the last bite.", FiSmile],
              ].map(([title, copy, Icon]) => (
                <div key={title} className="card-hover rounded-2xl bg-white p-5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#18312d] text-[#d6ae73]">
                    <Icon aria-hidden="true" />
                  </span>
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
      {selectedItem && (
        <ProductModal item={selectedItem} onClose={() => setSelectedItem(null)} />
      )}
    </>
  );
}
