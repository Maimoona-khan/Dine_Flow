import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { FiAlertCircle, FiBookOpen, FiCheck, FiSearch, FiSliders } from "react-icons/fi";
import { getMenuItemBasePrice } from "../../services/menuPricing";
import { getPublicCategories, getPublicMenu } from "../services/publicApi";
import ProductModal from "../components/ProductModal";
import { Card } from "../../components/ui/card";

const emptyMenuItems = [];
const emptyCategories = [];

export default function Menu() {
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("featured");
  const [selectedItem, setSelectedItem] = useState(null);

  const menuQuery = useQuery({
    queryKey: ["public-menu"],
    queryFn: getPublicMenu,
  });
  const categoriesQuery = useQuery({
    queryKey: ["public-categories"],
    queryFn: getPublicCategories,
  });

  const menuItems = menuQuery.data?.menuItems || emptyMenuItems;
  const categories = categoriesQuery.data?.categories || emptyCategories;

  const filteredItems = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    const filtered = menuItems.filter((item) => {
      const itemCategory = item.category?.name || "";
      const matchesCategory = category === "all" || itemCategory === category;
      const matchesSearch =
        !normalizedSearch ||
        `${item.name} ${item.description || ""} ${itemCategory}`
          .toLowerCase()
          .includes(normalizedSearch);
      return matchesCategory && matchesSearch;
    });

    return [...filtered].sort((a, b) => {
      if (sort === "price-low") {
        return getMenuItemBasePrice(a) - getMenuItemBasePrice(b);
      }
      if (sort === "price-high") {
        return getMenuItemBasePrice(b) - getMenuItemBasePrice(a);
      }
      if (sort === "name") return a.name.localeCompare(b.name);
      return 0;
    });
  }, [category, menuItems, search, sort]);
  const categoryOptions = [
    { name: "All", value: "all", count: menuItems.length },
    ...categories.map((item) => ({
      name: item.name,
      value: item.name,
      count: menuItems.filter((menuItem) => menuItem.category?.name === item.name).length,
    })),
  ];

  return (
    <div className="bg-[#fbf8f2]">
      <section className="border-b border-[#18312d]/10 bg-[#f3efe6]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-5 text-left text-xs text-[#83918e]">
            <Link to="/" className="hover:text-[#18312d]">Home</Link>
            <span className="px-2" aria-hidden="true">/</span>
            <span className="font-semibold text-[#18312d]">The Menu</span>
          </nav>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl text-left">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#ad7d43]/25 bg-white/70 py-1.5 pl-1.5 pr-3 text-xs font-bold uppercase tracking-[0.16em] text-[#8c6335]">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#18312d] text-[#d6ae73]">
                  <FiBookOpen aria-hidden="true" />
                </span>
                Made to be savored
              </span>
              <h1 className="mt-3 font-serif text-4xl font-bold text-[#18312d] sm:text-5xl">The Menu</h1>
              <p className="mt-2 text-sm leading-6 text-[#60706d]">
                {menuQuery.isPending
                  ? "Explore our freshly prepared dishes, made with care and served with warmth."
                  : `${menuItems.length} dishes, thoughtfully prepared and made fresh to order.`}
              </p>
            </div>
            <form
              onSubmit={(event) => event.preventDefault()}
              className="flex w-full max-w-xl items-center gap-2 rounded-full border border-[#18312d]/10 bg-white p-1.5 shadow-sm md:w-[440px]"
            >
              <label className="flex min-w-0 flex-1 items-center gap-2 px-3">
                <FiSearch className="shrink-0 text-[#83918e]" aria-hidden="true" />
                <span className="sr-only">Search menu</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search dishes..."
                  className="w-full min-w-0 bg-transparent text-left text-sm outline-none placeholder:text-[#9aa4a1]"
                />
              </label>
              <button type="submit" className="shrink-0 rounded-full bg-[#d6ae73] px-5 py-2.5 text-xs font-bold text-[#071d1a] transition hover:bg-[#e6c48e]">
                Search
              </button>
            </form>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="card-hover h-fit rounded-2xl border border-[#18312d]/8 bg-white p-5 text-left shadow-[0_8px_30px_rgba(23,56,47,.04)]">
            <div className="flex items-center justify-between gap-3 border-b border-[#18312d]/8 pb-4">
              <h2 className="font-serif text-lg font-bold text-[#18312d]">Filters</h2>
              <button
                type="button"
                onClick={() => {
                  setCategory("all");
                  setSearch("");
                  setSort("featured");
                }}
                className="text-xs font-semibold text-[#ad7d43] hover:underline"
              >
                Clear all
              </button>
            </div>
            <fieldset className="mt-4">
              <legend className="text-sm font-bold text-[#18312d]">Category</legend>
              <div className="mt-2 grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
                {categoryOptions.map((option) => {
                  const isSelected = category === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setCategory(option.value)}
                      className={`flex items-center gap-2 rounded-lg px-2 py-2 text-left text-sm transition ${
                        isSelected ? "bg-[#fbf4e5] text-[#18312d]" : "text-[#60706d] hover:bg-[#fbf8f2]"
                      }`}
                    >
                      <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        isSelected ? "border-[#d6ae73] bg-[#d6ae73] text-[#071d1a]" : "border-[#18312d]/20"
                      }`}>
                        {isSelected && <FiCheck size={11} aria-hidden="true" />}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{option.name}</span>
                      <span className="text-xs text-[#83918e]">{option.count}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </aside>

          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-left text-sm font-bold text-[#18312d]">{filteredItems.length} Menu Items</p>
              <label className="flex items-center gap-2 text-left text-xs text-[#60706d]">
                <FiSliders aria-hidden="true" />
                <span>Sort by</span>
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value)}
                  className="rounded-lg border border-[#18312d]/10 bg-white px-3 py-2 text-left text-xs font-semibold text-[#18312d] outline-none focus:border-[#ad7d43]"
                >
                  <option value="featured">Featured</option>
                  <option value="name">Name</option>
                  <option value="price-low">Price: low to high</option>
                  <option value="price-high">Price: high to low</option>
                </select>
              </label>
            </div>

            {menuQuery.error && (
              <div className="mb-5 flex items-center justify-center gap-3 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
                <FiAlertCircle />
                <span>{menuQuery.error.message}</span>
                <button type="button" onClick={() => menuQuery.refetch()} className="font-bold underline">Retry</button>
              </div>
            )}

            {menuQuery.isPending ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[1, 2, 3, 4, 5, 6].map((item) => (
                  <div key={item} className="h-64 animate-pulse rounded-2xl bg-white" />
                ))}
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#18312d]/15 bg-white px-6 py-16 text-center">
                <h2 className="font-serif text-2xl font-bold">No dishes found</h2>
                <p className="mt-2 text-sm text-gray-500">Try another category or search term.</p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredItems.map((item) => (
                  <Card key={item._id} className="group overflow-hidden rounded-2xl">
                    <button
                      type="button"
                      onClick={() => setSelectedItem(item)}
                      aria-label={`View ${item.name} details`}
                      className="block w-full text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#ad7d43]"
                    >
                      <div className="relative h-32 overflow-hidden bg-[#edf1e8] sm:h-36">
                        <img
                          src={item.image || "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=85"}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                        />
                      </div>
                      <div className="px-3 py-3">
                        <h2 className="font-serif text-base font-bold text-[#18312d]">{item.name}</h2>
                      </div>
                    </button>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
      {selectedItem && (
        <ProductModal item={selectedItem} onClose={() => setSelectedItem(null)} />
      )}
    </div>
  );
}
