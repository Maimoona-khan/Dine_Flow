import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FiAlertCircle, FiSearch, FiSliders } from "react-icons/fi";
import heroImage from "../../assets/hero.png";
import { getMenuItemBasePrice } from "../../services/menuPricing";
import { getPublicCategories, getPublicMenu } from "../services/publicApi";
import ProductModal from "../components/ProductModal";
import { Card } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";

const emptyMenuItems = [];
const emptyCategories = [];

const formatPrice = (price) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(Number(price || 0));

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

  return (
    <div className="bg-[#fbf8f2]">
      <section className="relative isolate overflow-hidden bg-[#071d1a] py-20">
        <img src={heroImage} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#071d1a] to-[#071d1a]/65" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#d6ae73]">Freshly prepared</p>
          <h1 className="mt-3 font-serif text-5xl font-bold text-white sm:text-6xl">Our Menu</h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-white/65">
            Explore the dishes available today and find your next favorite.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative flex-1">
            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <span className="sr-only">Search menu</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search dishes..."
              className="w-full rounded-2xl border border-[#18312d]/10 bg-white py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-[#ad7d43]"
            />
          </label>
          <label className="relative">
            <FiSliders className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <span className="sr-only">Sort menu</span>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              className="w-full appearance-none rounded-2xl border border-[#18312d]/10 bg-white py-3.5 pl-11 pr-10 text-sm outline-none lg:w-48"
            >
              <option value="featured">Featured</option>
              <option value="name">Name</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
            </select>
          </label>
        </div>

        <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-bold transition ${
              category === "all" ? "bg-[#18312d] text-white" : "border border-[#18312d]/10 bg-white text-[#60706d]"
            }`}
          >
            All
          </button>
          {categories.map((item) => (
            <button
              type="button"
              key={item._id}
              onClick={() => setCategory(item.name)}
              className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-bold transition ${
                category === item.name ? "bg-[#18312d] text-white" : "border border-[#18312d]/10 bg-white text-[#60706d]"
              }`}
            >
              {item.name}
            </button>
          ))}
        </div>

        {menuQuery.error && (
          <div className="mt-8 flex items-center gap-3 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
            <FiAlertCircle />
            <span className="flex-1">{menuQuery.error.message}</span>
            <button type="button" onClick={() => menuQuery.refetch()} className="font-bold underline">Retry</button>
          </div>
        )}

        {menuQuery.isPending ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div key={item} className="h-72 animate-pulse rounded-3xl bg-white" />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="mt-8 rounded-[2rem] border border-dashed border-[#18312d]/15 bg-white px-6 py-16 text-center">
            <h2 className="font-serif text-2xl font-bold">No dishes found</h2>
            <p className="mt-2 text-sm text-gray-500">Try another category or search term.</p>
          </div>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredItems.map((item) => (
              <Card key={item._id} className="group overflow-hidden transition duration-500 hover:-translate-y-1 hover:shadow-[0_24px_70px_rgba(23,56,47,.14)]">
                <div className="relative h-40 overflow-hidden bg-[#edf1e8] sm:h-44">
                  {item.image ? (
                    <img src={item.image} alt={item.name} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                  ) : (
                    <img
                      src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=85"
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    />
                  )}
                  <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#071d1a]/55 to-transparent" />
                  {item.sizesEnabled && <Badge className="absolute left-3 top-3 bg-white/95 text-[#17382f]" variant="outline">Multiple sizes</Badge>}
                </div>
                <div className="p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#ad7d43]">{item.category?.name || "Menu"}</p>
                      <h2 className="mt-1 font-serif text-lg font-bold text-[#18312d]">{item.name}</h2>
                    </div>
                  </div>
                  {item.description && <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-[#60706d]">{item.description}</p>}
                  {item.sizesEnabled ? (
                    <div className="mt-3 space-y-1.5">
                      {item.sizes.map((size) => (
                        <div key={size.name} className="flex items-center justify-between rounded-xl bg-[#f7f4ed] px-3 py-1.5 text-xs">
                          <span className="font-semibold text-[#60706d]">{size.name}</span>
                          <span className="font-bold text-[#18312d]">{formatPrice(size.price)}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-lg font-bold text-[#18312d]">{formatPrice(getMenuItemBasePrice(item))}</p>
                  )}
                  {item.addons?.length > 0 && (
                    <p className="mt-2 text-[11px] font-semibold text-[#83918e]">{item.addons.length} add-on option{item.addons.length === 1 ? "" : "s"} available</p>
                  )}
                  <Button
                    type="button"
                    onClick={() => setSelectedItem(item)}
                    className="mt-3 h-10 w-full"
                  >
                    Customize
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
      {selectedItem && (
        <ProductModal item={selectedItem} onClose={() => setSelectedItem(null)} />
      )}
    </div>
  );
}
