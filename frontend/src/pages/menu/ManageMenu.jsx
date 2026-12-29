
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FiEdit2, FiTrash2 } from "react-icons/fi";
import Swal from "sweetalert2";
import { API_URL, apiRequest, authHeaders } from "../../services/api";
import { getMenuItemBasePrice } from "../../services/menuPricing";

const API = `${API_URL}/api`;
const emptyList = [];

const initialForm = {
  name: "",
  description: "",
  price: "",
  outsidePrice: "",
  category: "",
  image: "",
  sizesEnabled: false,
  sizes: [],
  addons: [],
};

const showToast = (icon, title) => {
  Swal.fire({
    toast: true,
    position: "top-end",
    icon,
    title,
    showConfirmButton: false,
    timer: 2500,
    timerProgressBar: true,
  });
};

const formatPrice = (price) =>
  `Rs. ${Number(price || 0).toLocaleString("en-PK")}`;

function ManageMenu() {
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [activePriceTab, setActivePriceTab] = useState("inhouse");

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null);

  const [cardSelections, setCardSelections] = useState({});
  const [openAddonDropdown, setOpenAddonDropdown] = useState(null);

  const updateCardSelection = (itemId, updates) => {
    setCardSelections((prev) => ({
      ...prev,
      [itemId]: {
        sizeName: prev[itemId]?.sizeName || "",
        addons: prev[itemId]?.addons || [],
        ...updates,
      },
    }));
  };

  // Update size
  const updateSize = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      sizes: prev.sizes.map((size, i) =>
        i === index ? { ...size, [field]: value } : size
      ),
    }));
  };

  // Add a custom size
  const addSize = () => {
    setForm((prev) => ({
      ...prev,
      sizes: [
        ...prev.sizes,
        { name: "", price: "", outsidePrice: "" },
      ],
    }));
  };

  // Remove a size
  const removeSize = (index) => {
    setForm((prev) => ({
      ...prev,
      sizes: prev.sizes.filter((_, i) => i !== index),
    }));
  };

  // Add new add-on
  const addAddon = () => {
    setForm((prev) => ({
      ...prev,
      addons: [...prev.addons, { name: "", price: "" }],
    }));
  };

  // Update add-on
  const updateAddon = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      addons: prev.addons.map((addon, i) =>
        i === index ? { ...addon, [field]: value } : addon
      ),
    }));
  };

  // Remove add-on
  const removeAddon = (index) => {
    setForm((prev) => ({
      ...prev,
      addons: prev.addons.filter((_, i) => i !== index),
    }));
  };

  const menuQuery = useQuery({
    queryKey: ["menu-management"],
    queryFn: async () => {
      const [menuData, categoryData] = await Promise.all([
        apiRequest(`${API}/menu`, { headers: authHeaders() }),
        apiRequest(`${API}/categories`, { headers: authHeaders() }),
      ]);
      return { menuData, categoryData };
    },
  });
  const queryClient = useQueryClient();
  const menuMutation = useMutation({
    mutationFn: ({ endpoint, options }) => apiRequest(endpoint, options),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["waiter-new-order-data"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["order-creation-menu"],
        }),
      ]),
  });
  const menuItems = menuQuery.data?.menuData?.menuItems || emptyList;
  const categories = menuQuery.data?.categoryData?.categories || emptyList;
  const loading = menuQuery.isPending;
  const fetchMenu = menuQuery.refetch;

  useEffect(() => {
    if (menuQuery.error) {
      showToast("error", menuQuery.error.message);
    }
  }, [menuQuery.error]);

  // Search and category filtering
  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      const matchesSearch = item.name
        ?.toLowerCase()
        .includes(search.toLowerCase());

      const categoryId = item.category?._id || item.category;

      const matchesCategory =
        selectedCategory === "all" || categoryId === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [menuItems, search, selectedCategory]);

  const availableCount = menuItems.filter(
    (item) => item.isAvailable
  ).length;

  const unavailableCount = menuItems.length - availableCount;

  const activeCategories = categories.filter(
    (category) => category.isActive !== false
  );

  // Open add form
  const openAddForm = () => {
    setEditingId(null);

    setForm({
      ...initialForm,
      sizes: [],
      addons: [],
      category: activeCategories[0]?._id || "",
    });

    setShowForm(true);
  };

  // Open edit form
  const openEditForm = (item) => {
    setEditingId(item._id);

    setForm({
      name: item.name || "",
      description: item.description || "",

      // Base price is always zero when sizes are enabled.
      price: item.sizesEnabled ? "0" : item.price ?? "",
      outsidePrice: item.sizesEnabled
        ? "0"
        : item.outsidePrice ?? item.price ?? "",

      category: item.category?._id || item.category || "",
      image: item.image || "",
      sizesEnabled: item.sizesEnabled || false,

      sizes: item.sizes?.length
        ? item.sizes.map((size) => ({
            ...size,
            outsidePrice: size.outsidePrice ?? size.price,
          }))
        : [],

      addons: item.addons?.length
        ? item.addons.map((addon) => ({ ...addon }))
        : [],
    });

    setShowForm(true);
  };

  // Handle sizes toggle
  const handleSizesToggle = (checked) => {
    setForm((prev) => ({
      ...prev,
      sizesEnabled: checked,

      // Automatically set base price to zero when sizes are enabled.
      price: checked ? "0" : prev.price === "0" ? "" : prev.price,
      outsidePrice: checked
        ? "0"
        : prev.outsidePrice === "0"
          ? ""
          : prev.outsidePrice,
    }));
  };

  // Save menu item
  const handleSubmit = async (e) => {
    e.preventDefault();
    const activePriceField =
      activePriceTab === "takeaway" ? "outsidePrice" : "price";
    const priceLabel =
      activePriceTab === "takeaway" ? "takeaway" : "in-house";

    if (!form.category) {
      showToast("warning", "Please select a category");
      return;
    }

    if (form.sizesEnabled) {
      if (form.sizes.length === 0) {
        showToast("warning", "Please add at least one size option");
        return;
      }

      const incompleteSize = form.sizes.some(
        (size) =>
          !size.name?.trim() ||
          size[activePriceField] === "" ||
          !Number.isFinite(Number(size[activePriceField])) ||
          Number(size[activePriceField]) < 0
      );

      if (incompleteSize) {
        showToast(
          "warning",
          `Please enter a size name and valid ${priceLabel} price for every size`
        );
        return;
      }
    } else if (
      form[activePriceField] === "" ||
      !Number.isFinite(Number(form[activePriceField])) ||
      Number(form[activePriceField]) < 0
    ) {
      showToast("warning", `Please enter a valid ${priceLabel} price`);
      return;
    }

    const validAddons = form.addons.filter(
      (addon) => addon.name.trim() !== ""
    );

    const invalidAddon = validAddons.some(
      (addon) =>
        addon.price === "" ||
        !Number.isFinite(Number(addon.price)) ||
        Number(addon.price) < 0
    );

    if (invalidAddon) {
      showToast("warning", "Please enter a valid price for every add-on");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const url = editingId
        ? `${API}/menu/${editingId}`
        : `${API}/menu`;

      const payload = {
        ...form,

        // IMPORTANT:
        // Sizes enabled = base price 0.
        // Sizes disabled = use the regular item price.
        price: form.sizesEnabled
          ? 0
          : Number(form.price === "" ? form.outsidePrice : form.price),
        outsidePrice: form.sizesEnabled
          ? 0
          : Number(form.outsidePrice === "" ? form.price : form.outsidePrice),

        sizes: form.sizesEnabled
          ? form.sizes.map((size) => ({
              name: size.name.trim(),
              price: Number(
                size.price === "" ? size.outsidePrice : size.price,
              ),
              outsidePrice: Number(
                size.outsidePrice === "" ? size.price : size.outsidePrice,
              ),
            }))
          : [],

        addons: validAddons.map((addon) => ({
          name: addon.name.trim(),
          price: Number(addon.price),
        })),
      };

      await menuMutation.mutateAsync({
        endpoint: url,
        options: {
          method: editingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            ...authHeaders(),
          },
          body: JSON.stringify(payload),
        },
      });

      setShowForm(false);
      setForm(initialForm);
      setEditingId(null);

      await fetchMenu();

      showToast(
        "success",
        editingId
          ? "Menu item updated successfully!"
          : "Menu item added successfully!"
      );
    } catch (err) {
      setError(err.message);
      showToast("error", err.message);
    } finally {
      setSaving(false);
    }
  };

  // Delete menu item
  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: "Delete Menu Item?",
      text: "Are you sure you want to delete this menu item?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#991b1b",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, delete it",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      setActionId(id);

      await menuMutation.mutateAsync({
        endpoint: `${API}/menu/${id}`,
        options: {
          method: "DELETE",
          headers: authHeaders(),
        },
      });

      await fetchMenu();
      showToast("success", "Menu item deleted successfully!");
    } catch (err) {
      setError(err.message);
      showToast("error", err.message);
    } finally {
      setActionId(null);
    }
  };

  // Change availability
  const handleAvailability = async (item) => {
    try {
      setActionId(item._id);

      await menuMutation.mutateAsync({
        endpoint: `${API}/menu/${item._id}/availability`,
        options: {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...authHeaders(),
          },
          body: JSON.stringify({
            isAvailable: !item.isAvailable,
          }),
        },
      });

      queryClient.setQueryData(["menu-management"], (previous) =>
        previous
          ? {
              ...previous,
              menuData: {
                ...previous.menuData,
                menuItems: previous.menuData.menuItems.map((menuItem) =>
                  menuItem._id === item._id
                    ? { ...menuItem, isAvailable: !item.isAvailable }
                    : menuItem,
                ),
              },
            }
          : previous,
      );
      await fetchMenu();

      showToast(
        "success",
        item.isAvailable
          ? "Item marked out of stock"
          : "Item marked available"
      );
    } catch (err) {
      setError(err.message);
      showToast("error", err.message);
    } finally {
      setActionId(null);
    }
  };

  // Calculate selected size + add-on price
  const getCardTotal = (item) => {
    const selectedSizeName =
      cardSelections[item._id]?.sizeName || item.sizes?.[0]?.name;

    const basePrice = getMenuItemBasePrice(
      item,
      activePriceTab === "takeaway" ? "takeaway" : "dine-in",
      selectedSizeName,
    );

    const selectedAddons = cardSelections[item._id]?.addons || [];

    const addonTotal = selectedAddons.reduce(
      (total, index) =>
        total + Number(item.addons?.[index]?.price || 0),
      0
    );

    return basePrice + addonTotal;
  };

  return (
    <div className="min-h-full space-y-4 bg-gray-50/60 p-4 sm:p-6 lg:p-8">
      {/* Heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-teal-950 sm:text-3xl">
            Menu Management
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Manage your food items, prices and availability.
          </p>
        </div>

        <button
          onClick={openAddForm}
          className="flex items-center justify-center gap-2 rounded-xl bg-teal-900 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-teal-900/10 transition hover:bg-teal-800"
        >
          <span className="text-lg">+</span>
          Add New Item
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          {error}
          <button onClick={() => setError("")}>✕</button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Menu Items"
          value={menuItems.length}
          icon="🍽️"
          color="teal"
        />

        <StatCard
          title="Available Items"
          value={availableCount}
          icon="✓"
          color="green"
        />

        <StatCard
          title="Out of Stock"
          value={unavailableCount}
          icon="⏸"
          color="orange"
        />

        <StatCard
          title="Total Categories"
          value={categories.length}
          icon="▦"
          color="blue"
        />
      </div>

      <div
        role="tablist"
        aria-label="Price lists"
        className="flex flex-wrap gap-2 rounded-2xl border border-gray-100 bg-white p-2 shadow-sm"
      >
        {[
          {
            id: "inhouse",
            label: "In-house",
            description: "Dine-in prices",
          },
          {
            id: "takeaway",
            label: "Takeaway",
            description: "Takeaway prices",
          },
        ].map((tab) => (
          <button
            type="button"
            key={tab.id}
            onClick={() => setActivePriceTab(tab.id)}
            role="tab"
            id={`${tab.id}-price-tab`}
            aria-selected={activePriceTab === tab.id}
            className={`flex min-w-40 flex-col items-start rounded-xl px-4 py-3 text-left transition ${
              activePriceTab === tab.id
                ? "bg-teal-900 text-white shadow-sm"
                : "text-gray-600 hover:bg-gray-50 hover:text-teal-900"
            }`}
          >
            <span className="text-sm font-semibold">{tab.label}</span>
            <span
              className={`mt-1 text-xs ${
                activePriceTab === tab.id ? "text-white/70" : "text-gray-400"
              }`}
            >
              {tab.description}
            </span>
          </button>
        ))}
      </div>

      {/* Search and Categories */}
      <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
              ⌕
            </span>

            <input
              type="text"
              placeholder="Search food items..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-teal-700 focus:bg-white"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            <CategoryButton
              active={selectedCategory === "all"}
              onClick={() => setSelectedCategory("all")}
            >
              All Items
            </CategoryButton>

            {categories.map((category) => (
              <CategoryButton
                key={category._id}
                active={selectedCategory === category._id}
                onClick={() => setSelectedCategory(category._id)}
              >
                {category.name}
              </CategoryButton>
            ))}
          </div>
        </div>
      </div>

      {/* Menu Items */}
      <div
        role="tabpanel"
        aria-labelledby={`${activePriceTab}-price-tab`}
      >
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              {activePriceTab === "takeaway"
                ? "Takeaway Menu"
                : "In-house Menu"}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {filteredItems.length} items found
            </p>
          </div>

          <button
            onClick={fetchMenu}
            className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50"
          >
            ↻ Refresh
          </button>
        </div>

        {loading ? (
          <div className="rounded-2xl bg-white p-12 text-center text-gray-500 shadow-sm">
            Loading menu items...
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
            <div className="mb-3 text-4xl">🍽️</div>

            <h3 className="font-semibold text-gray-800">
              No menu items found
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              Add your first menu item or change your search filters.
            </p>

            <button
              onClick={openAddForm}
              className="mt-5 rounded-lg bg-teal-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Add Menu Item
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {filteredItems.map((item) => {
              const selectedSizeName =
                cardSelections[item._id]?.sizeName ||
                item.sizes?.[0]?.name ||
                "";

              const selectedAddons =
                cardSelections[item._id]?.addons || [];

              return (
                <div
                  key={item._id}
                  className="group overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                >
                  {/* Food Image */}
                  <div className="relative h-32 overflow-hidden bg-gradient-to-br from-teal-100 via-orange-50 to-amber-100 sm:h-36">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-6xl">
                        🍽️
                      </div>
                    )}

                    <span
                      className={`absolute right-3 top-3 rounded-full px-3 py-1.5 text-xs font-semibold shadow-sm ${
                        item.isAvailable
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {item.isAvailable ? "Available" : "Out of Stock"}
                    </span>
                  </div>

                  {/* Compact Food Details */}
                  <div className="space-y-3 p-4">
                    <div>
                      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-teal-700">
                        {item.category?.name || "Uncategorized"}
                      </p>

                      <h3 className="text-base font-bold text-gray-900">
                        {item.name}
                      </h3>

                      <p className="mt-1.5 h-10 overflow-hidden text-sm leading-5 text-gray-500 line-clamp-2">
                        {item.description || "No description available."}
                      </p>
                    </div>

                    {/* Size Dropdown */}
                    {item.sizesEnabled && item.sizes?.length > 0 && (
                      <div className="border-t border-gray-100 pt-3">
                        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Choose Size
                        </label>

                        <select
                          value={selectedSizeName}
                          onChange={(e) =>
                            updateCardSelection(item._id, {
                              sizeName: e.target.value,
                            })
                          }
                          className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm font-medium text-gray-700 outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
                        >
                          {item.sizes.map((size, index) => (
                            <option
                              key={`${size.name}-${index}`}
                              value={size.name}
                            >
                              {size.name} —{" "}
                              {formatPrice(
                                activePriceTab === "takeaway"
                                  ? size.outsidePrice ?? size.price
                                  : size.price,
                              )}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Add-on Dropdown */}
                    {item.addons?.length > 0 && (
                      <div className="relative border-t border-gray-100 pt-3">
                        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Optional Add-ons
                        </label>

                        <button
                          type="button"
                          onClick={() =>
                            setOpenAddonDropdown(
                              openAddonDropdown === item._id
                                ? null
                                : item._id
                            )
                          }
                          className="flex w-full items-center justify-between rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 transition hover:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-100"
                        >
                          <span>
                            {selectedAddons.length > 0
                              ? `${selectedAddons.length} extra(s) selected`
                              : "Choose optional extras"}
                          </span>

                          <span className="text-gray-400">
                            {openAddonDropdown === item._id ? "▲" : "▼"}
                          </span>
                        </button>

                        {openAddonDropdown === item._id && (
                          <div className="absolute left-0 right-0 z-30 mt-2 max-h-52 overflow-y-auto rounded-xl border border-gray-200 bg-white p-2 shadow-xl">
                            {item.addons.map((addon, index) => {
                              const checked =
                                selectedAddons.includes(index);

                              return (
                                <label
                                  key={`${addon.name}-${index}`}
                                  className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 transition hover:bg-teal-50"
                                >
                                  <span className="flex items-center gap-2 text-sm text-gray-700">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => {
                                        const updated = checked
                                          ? selectedAddons.filter(
                                              (i) => i !== index
                                            )
                                          : [...selectedAddons, index];

                                        updateCardSelection(item._id, {
                                          addons: updated,
                                        });
                                      }}
                                      className="h-4 w-4 accent-teal-900"
                                    />

                                    {addon.name}
                                  </span>

                                  <span className="whitespace-nowrap text-xs font-semibold text-teal-800">
                                    + {formatPrice(addon.price)}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Dynamic Total Price */}
                    <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
                      <div>
                        <p className="text-xs text-gray-400">
                          {activePriceTab === "takeaway"
                            ? "Takeaway price"
                            : "In-house price"}
                        </p>
                        <p className="mt-1 text-base font-bold text-teal-900">
                          {formatPrice(getCardTotal(item))}
                        </p>
                      </div>

                      {selectedAddons.length > 0 && (
                        <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800">
                          {selectedAddons.length} extra(s)
                        </span>
                      )}
                    </div>

                    {/* Availability */}
                    <div className="border-t border-gray-100 pt-3">
                      <button
                        disabled={actionId === item._id}
                        onClick={() => handleAvailability(item)}
                        className={`w-full rounded-lg px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                          item.isAvailable
                            ? "bg-orange-50 text-orange-700 hover:bg-orange-100"
                            : "bg-green-50 text-green-700 hover:bg-green-100"
                        }`}
                      >
                        {actionId === item._id
                          ? "Updating..."
                          : item.isAvailable
                          ? "Mark Out of Stock"
                          : "Mark Available"}
                      </button>
                    </div>

                    {/* Edit and Delete Buttons */}
                    <div className="flex items-center gap-2 border-t border-gray-100 pt-3">
                      <button
                        type="button"
                        onClick={() => openEditForm(item)}
                        className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-600 transition-all duration-200 hover:border-indigo-300 hover:bg-indigo-600 hover:text-white"
                      >
                        <FiEdit2 size={15} />
                        Edit
                      </button>

                      <button
                        type="button"
                        disabled={actionId === item._id}
                        onClick={() => handleDelete(item._id)}
                        className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm font-semibold text-red-600 transition-all duration-200 hover:border-red-600 hover:bg-red-500 hover:text-white disabled:opacity-50"
                      >
                        <FiTrash2 size={15} />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 p-5 sm:p-6">
              <div>
                <h2 className="text-xl font-bold text-teal-950">
                  {editingId ? "Edit Menu Item" : "Add New Menu Item"}
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Editing {activePriceTab === "takeaway" ? "takeaway" : "in-house"} prices.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-5 overflow-y-auto p-5 sm:p-6"
            >
              {/* Item Name */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Item Name *
                </label>

                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="e.g. Chicken Burger"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-teal-700"
                />
              </div>

              {/* Description */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Description
                </label>

                <textarea
                  rows="3"
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Describe your food item..."
                  className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-teal-700"
                />
              </div>

              {/* Price and Sizes Toggle */}
              <div>
                {!form.sizesEnabled && (
                  <label className="block text-sm font-medium text-gray-700">
                    {activePriceTab === "takeaway"
                      ? "Takeaway price (Rs.) *"
                      : "In-house price (Rs.) *"}
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={
                        activePriceTab === "takeaway"
                          ? form.outsidePrice
                          : form.price
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          [activePriceTab === "takeaway"
                            ? "outsidePrice"
                            : "price"]: e.target.value,
                        })
                      }
                      placeholder="500"
                      className="mt-1.5 w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-teal-700"
                    />
                  </label>
                )}

                <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={form.sizesEnabled}
                    onChange={(e) => handleSizesToggle(e.target.checked)}
                    className="h-4 w-4 accent-teal-900"
                  />
                  This item has different sizes and prices
                </label>
              </div>

              {/* Sizes */}
              {form.sizesEnabled && (
                <div className="rounded-xl border border-teal-100 bg-teal-50/50 p-4">
                  <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <h3 className="font-semibold text-teal-950">
                        Size Prices
                      </h3>
                      <p className="mt-1 text-xs text-gray-500">
                        Set the {activePriceTab === "takeaway" ? "takeaway" : "in-house"} price for each size.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={addSize}
                      className="inline-flex shrink-0 items-center justify-center rounded-lg bg-teal-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-800"
                    >
                      + Add Size
                    </button>
                  </div>

                  {form.sizes.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-teal-200 bg-white/70 px-4 py-6 text-center">
                      <p className="text-sm font-medium text-gray-600">
                        No sizes added yet.
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        Click “Add Size” to create your first size option.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="hidden grid-cols-[1fr_1fr_auto] gap-2 px-1 sm:grid">
                        <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Size Name
                        </span>
                        <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                          {activePriceTab === "takeaway" ? "Takeaway" : "In-house"} (Rs.)
                        </span>
                        <span className="w-10" />
                      </div>

                      {form.sizes.map((size, index) => (
                        <div
                          key={index}
                          className="grid grid-cols-1 items-center gap-2 rounded-lg border border-teal-100 bg-white p-3 sm:grid-cols-[1fr_1fr_auto] sm:border-0 sm:bg-transparent sm:p-0"
                        >
                          <input
                            type="text"
                            required
                            value={size.name}
                            onChange={(e) =>
                              updateSize(index, "name", e.target.value)
                            }
                            placeholder="e.g. Small, Medium, Family"
                            aria-label={`Size ${index + 1} name`}
                            className="min-w-0 w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
                          />

                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            required
                            placeholder={`${activePriceTab === "takeaway" ? "Takeaway" : "In-house"} price`}
                            value={
                              activePriceTab === "takeaway"
                                ? size.outsidePrice
                                : size.price
                            }
                            onChange={(e) =>
                              updateSize(
                                index,
                                activePriceTab === "takeaway"
                                  ? "outsidePrice"
                                  : "price",
                                e.target.value,
                              )
                            }
                            aria-label={`Size ${index + 1} ${activePriceTab} price`}
                            className="min-w-0 w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-100"
                          />

                          <button
                            type="button"
                            onClick={() => removeSize(index)}
                            title="Remove size"
                            aria-label={`Remove size ${index + 1}`}
                            className="flex h-10 w-full items-center justify-center rounded-lg border border-red-100 bg-red-50 text-sm font-semibold text-red-600 transition hover:border-red-600 hover:bg-red-600 hover:text-white sm:w-10"
                          >
                            <FiTrash2 size={15} />
                            <span className="ml-2 sm:hidden">Remove size</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Category */}
              <div>
                <label className="mb-3 block text-sm font-semibold text-gray-700">
                  Select Category *
                </label>

                {activeCategories.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-5 text-center">
                    <p className="text-sm text-gray-600">
                      No active categories available.
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      Please add a category in Category Management first.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {categories
                      .filter(
                        (category) =>
                          category.isActive !== false ||
                          category._id === form.category
                      )
                      .map((category) => {
                        const isSelected = form.category === category._id;

                        return (
                          <button
                            key={category._id}
                            type="button"
                            onClick={() =>
                              setForm({
                                ...form,
                                category: category._id,
                              })
                            }
                            aria-pressed={isSelected}
                            className={`relative flex min-h-[85px] items-center justify-center rounded-xl border-2 px-3 py-4 text-sm font-semibold transition-all duration-200 ${
                              isSelected
                                ? "border-teal-900 bg-teal-50 text-teal-950 shadow-sm"
                                : "border-gray-200 bg-white text-gray-600 hover:border-teal-400 hover:bg-teal-50/50"
                            }`}
                          >
                            <span className="text-center">
                              {category.name}

                              {category.isActive === false && (
                                <span className="mt-1 block text-xs text-gray-400">
                                  Inactive
                                </span>
                              )}
                            </span>

                            {isSelected && (
                              <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-teal-900 text-xs text-white">
                                ✓
                              </span>
                            )}
                          </button>
                        );
                      })}
                  </div>
                )}

                {!form.category && activeCategories.length > 0 && (
                  <p className="mt-2 text-xs text-red-500">
                    Please select a category.
                  </p>
                )}
              </div>

              {/* Optional Add-ons Form */}
              <div className="rounded-xl border border-gray-200 bg-white p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-gray-800">
                      Optional Add-ons
                    </h3>

                    <p className="mt-1 text-xs text-gray-500">
                      Add extras with additional prices.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={addAddon}
                    className="rounded-lg bg-teal-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-teal-800"
                  >
                    + Add Extra
                  </button>
                </div>

                {form.addons.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 p-4 text-center">
                    <p className="text-sm text-gray-500">
                      No add-ons added.
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      Example: Extra Cheese, Extra Sauce, Extra Patty.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {form.addons.map((addon, index) => (
                      <div
                        key={index}
                        className="flex items-start gap-2"
                      >
                        <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
                          <input
                            type="text"
                            placeholder="Add-on name"
                            value={addon.name}
                            onChange={(e) =>
                              updateAddon(index, "name", e.target.value)
                            }
                            className="min-w-0 w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-teal-700"
                          />

                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="Price (Rs.)"
                            value={addon.price}
                            onChange={(e) =>
                              updateAddon(index, "price", e.target.value)
                            }
                            className="min-w-0 w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-teal-700"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => removeAddon(index)}
                          className="rounded-lg bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-100"
                          title="Remove add-on"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Image URL */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Image URL
                </label>

                <input
                  type="url"
                  value={form.image}
                  onChange={(e) =>
                    setForm({ ...form, image: e.target.value })
                  }
                  placeholder="https://example.com/food-image.jpg"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-teal-700"
                />
              </div>

              {/* Form Buttons */}
              <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-teal-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Item"
                    : "Save Menu Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// Statistics Card
function StatCard({ title, value, icon, color }) {
  const styles = {
    teal: "bg-teal-50 text-teal-800",
    green: "bg-green-50 text-green-700",
    orange: "bg-orange-50 text-orange-700",
    blue: "bg-blue-50 text-blue-700",
  };

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-500">{title}</p>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl font-bold ${styles[color]}`}
        >
          {icon}
        </div>
      </div>

      <h2 className="mt-4 text-3xl font-bold text-gray-900">{value}</h2>
    </div>
  );
}

// Category Button
function CategoryButton({ children, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-medium transition ${
        active
          ? "bg-teal-900 text-white shadow-sm"
          : "bg-gray-100 text-gray-600 hover:bg-teal-50 hover:text-teal-900"
      }`}
    >
      {children}
    </button>
  );
}

export default ManageMenu;
