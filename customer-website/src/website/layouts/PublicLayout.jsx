import { useEffect, useRef } from "react";
import { Outlet } from "react-router-dom";
import { useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import RestaurantProvider from "../context/RestaurantProvider";

export default function PublicLayout() {
  const mainRef = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => {
    const main = mainRef.current;
    if (
      !main ||
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -32px 0px" },
    );

    const registerTarget = (target) => {
      if (target.matches("section")) target.classList.add("scroll-section");
      if (target.matches(".card-hover")) {
        target.classList.add("scroll-card");
        const cardSiblings = [...target.parentElement.children].filter((sibling) =>
          sibling.classList.contains("card-hover"),
        );
        target.style.setProperty(
          "--reveal-delay",
          `${Math.min(cardSiblings.indexOf(target) * 90, 360)}ms`,
        );
      }
      observer.observe(target);
    };

    const observeTargets = (node) => {
      if (!(node instanceof Element)) return;
      if (node.matches(".card-hover, section")) registerTarget(node);
      node.querySelectorAll(".card-hover, section").forEach(registerTarget);
    };

    document.documentElement.classList.add("has-scroll-reveal");
    observeTargets(main);

    const mutations = new MutationObserver((records) => {
      records.forEach((record) => {
        record.addedNodes.forEach(observeTargets);
      });
    });
    mutations.observe(main, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      observer.disconnect();
      document.documentElement.classList.remove("has-scroll-reveal");
    };
  }, [pathname]);

  return (
    <RestaurantProvider>
      <div className="min-h-screen bg-[#fbf8f2] text-[#18312d]">
        <Navbar />
        <main ref={mainRef} className="text-center">
          <Outlet />
        </main>
        <Footer />
      </div>
    </RestaurantProvider>
  );
}
