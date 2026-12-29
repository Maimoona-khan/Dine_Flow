
import { useEffect, useMemo, useState } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  FiArrowLeft,
  FiPlus,
  FiMinus,
  FiTrash2,
  FiShoppingBag,
  FiCoffee,
  FiUser,
  FiPhone,
  FiCreditCard,
  FiRefreshCw,
  FiCheckCircle,
  FiAlertCircle,
  FiSearch,
  FiX,
  FiClock,
  FiPackage,
} from "react-icons/fi";

import {
  API_URL,
  apiRequest,
  authHeaders,
  getAuthToken,
} from "../../services/api";
import { getMenuItemBasePrice } from "../../services/menuPricing";

const emptyList = [];

function WaiterNewOrder() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // -------------------------------
  // ORDER DETAILS
  // -------------------------------
  const [orderType, setOrderType] = useState("dine-in");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [floorId, setFloorId] = useState("");
  const [tableId, setTableId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [notes, setNotes] = useState("");

  // -------------------------------
  // MENU AND CART STATE
  // -------------------------------
  const [cart, setCart] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [cartOpen, setCartOpen] = useState(false);

  // -------------------------------
  // ITEM CUSTOMIZATION MODAL
  // -------------------------------
  const [selectedItem, setSelectedItem] = useState(null);
  const [modalSize, setModalSize] = useState("");
  const [modalAddons, setModalAddons] = useState([]);
  const [modalQuantity, setModalQuantity] = useState(1);

  // -------------------------------
  // FEEDBACK
  // -------------------------------
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const token = getAuthToken();

  const formatPrice = (amount) =>
    `Rs. ${Number(amount || 0).toLocaleString("en-PK")}`;

  // =================================
  // 1. FETCH FLOORS AND MENU
  // =================================
  const initialDataQuery = useQuery({
    queryKey: ["waiter-new-order-data"],

    enabled: Boolean(token),

    queryFn: async () => {
      const [floorData, menuData] = await Promise.all([
        apiRequest(`${API_URL}/api/floors`, {
          headers: authHeaders(),
        }),

        apiRequest(`${API_URL}/api/menu`, {
          headers: authHeaders(),
        }),
      ]);

      const floorList = Array.isArray(floorData)
        ? floorData
        : floorData.floors || [];

      const menuList = Array.isArray(menuData)
        ? menuData
        : menuData.menuItems ||
          menuData.items ||
          menuData.menu ||
          [];

      return {
        floors: floorList.filter(
          (floor) => floor.isActive !== false
        ),

        menuItems: menuList.filter(
          (item) =>
            item.isAvailable !== false &&
            item.isDeleted !== true
        ),
      };
    },
  });

  // =================================
  // 2. FETCH TABLES WHEN FLOOR CHANGES
  // =================================
  const tablesQuery = useQuery({
    queryKey: ["available-tables", floorId],

    enabled: Boolean(floorId && token),

    queryFn: async () => {
      const data = await apiRequest(
        `${API_URL}/api/tables/floor/${floorId}`,
        {
          headers: authHeaders(),
        }
      );

      const tableList = Array.isArray(data)
        ? data
        : data.tables || [];

      return tableList.filter(
        (table) =>
          table.isActive !== false &&
          table.status === "available"
      );
    },
  });

  // =================================
  // 3. CREATE ORDER MUTATION
  // =================================
  const createOrderMutation = useMutation({
    mutationFn: (payload) =>
      apiRequest(`${API_URL}/api/orders`, {
        method: "POST",

        headers: {
          ...authHeaders(),
          "Content-Type": "application/json",
        },

        body: JSON.stringify(payload),
      }),

    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["orders"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["waiter-orders"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["waiter-dashboard"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["available-tables"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["cash-dashboard"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["cash-transactions"],
        }),
      ]);
    },
  });

  // =================================
  // QUERY DATA
  // =================================
  const loading = initialDataQuery.isPending;
  const tablesLoading = tablesQuery.isFetching;

  const floors = initialDataQuery.data?.floors || emptyList;
  const menuItems =
    initialDataQuery.data?.menuItems || emptyList;

  const tables = tablesQuery.data || emptyList;

  const changeOrderType = (nextOrderType) => {
    setOrderType(nextOrderType);
    setFloorId("");
    setTableId("");
    setCart((previous) =>
      previous.map((cartItem) => {
        const menuItem = menuItems.find(
          (item) => item._id === cartItem.menuItem,
        );
        if (!menuItem) return cartItem;

        const addonTotal = cartItem.addons.reduce(
          (sum, addon) => sum + Number(addon.price || 0),
          0,
        );
        const price =
          getMenuItemBasePrice(
            menuItem,
            nextOrderType,
            cartItem.size,
          ) + addonTotal;

        return {
          ...cartItem,
          price,
          subtotal: price * cartItem.quantity,
        };
      }),
    );
  };

  const requestError =
    initialDataQuery.error?.message ||
    tablesQuery.error?.message;

  const displayError = error || requestError;

  // =================================
  // AUTHENTICATION / ERROR HANDLING
  // =================================
  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    const unauthorized =
      initialDataQuery.error?.status === 401 ||
      tablesQuery.error?.status === 401;

    if (unauthorized) {
      localStorage.removeItem("dineflowAdminToken");
      sessionStorage.removeItem("dineflowAdminToken");

      navigate("/login");
    }
  }, [
    token,
    navigate,
    initialDataQuery.error,
    tablesQuery.error,
  ]);

  // =================================
  // 4. GET UNIQUE CATEGORIES
  // =================================
  const categories = useMemo(() => {
    const unique = new Map();

    menuItems.forEach((item) => {
      const category = item.category;

      if (!category) return;

      const id =
        typeof category === "object"
          ? category._id
          : category;

      const name =
        typeof category === "object"
          ? category.name
          : "Other";

      if (id) {
        unique.set(String(id), name || "Other");
      }
    });

    return Array.from(unique, ([id, name]) => ({
      id,
      name,
    }));
  }, [menuItems]);

  // =================================
  // 5. FILTER MENU ITEMS
  // =================================
  const filteredMenu = useMemo(() => {
    return menuItems.filter((item) => {
      const categoryId =
        typeof item.category === "object"
          ? item.category?._id
          : item.category;

      const matchesCategory =
        categoryFilter === "all" ||
        String(categoryId) === String(categoryFilter);

      const searchText = search.toLowerCase();

      const matchesSearch =
        item.name?.toLowerCase().includes(searchText) ||
        item.description?.toLowerCase().includes(searchText);

      return matchesCategory && matchesSearch;
    });
  }, [menuItems, categoryFilter, search]);

  // =================================
  // 6. OPEN ITEM MODAL
  // =================================
  const openItemModal = (item) => {
    setSelectedItem(item);
    setModalSize("");
    setModalAddons([]);
    setModalQuantity(1);
    setError("");
    setSuccess("");
  };

  const closeItemModal = () => {
    setSelectedItem(null);
    setModalSize("");
    setModalAddons([]);
    setModalQuantity(1);
  };

  // =================================
  // 7. TOGGLE ADD-ONS
  // =================================
  const toggleModalAddon = (addonName) => {
    setModalAddons((previous) =>
      previous.includes(addonName)
        ? previous.filter((name) => name !== addonName)
        : [...previous, addonName]
    );
  };

  // =================================
  // 8. ITEM PRICE CALCULATION
  // =================================
  const modalBasePrice = selectedItem
    ? getMenuItemBasePrice(selectedItem, orderType, modalSize)
    : 0;

  const modalAddonTotal = selectedItem
    ? (selectedItem.addons || [])
        .filter((addon) =>
          modalAddons.includes(addon.name)
        )
        .reduce(
          (sum, addon) =>
            sum + Number(addon.price || 0),
          0
        )
    : 0;

  const modalUnitPrice =
    modalBasePrice + modalAddonTotal;

  const modalTotal =
    modalUnitPrice * modalQuantity;

  // =================================
  // 9. ADD ITEM TO CART
  // =================================
  const addToCart = () => {
    if (!selectedItem) return;

    if (
      selectedItem.sizesEnabled &&
      selectedItem.sizes?.length > 0 &&
      !modalSize
    ) {
      setError("Please select a size first.");
      return;
    }

    const selectedAddons = (
      selectedItem.addons || []
    ).filter((addon) =>
      modalAddons.includes(addon.name)
    );

    const cartKey = [
      selectedItem._id,
      modalSize || "",
      selectedAddons
        .map((addon) => addon.name)
        .sort()
        .join(","),
    ].join("-");

    setCart((previous) => {
      const existing = previous.find(
        (item) => item.cartKey === cartKey
      );

      if (existing) {
        return previous.map((item) =>
          item.cartKey === cartKey
            ? {
                ...item,
                quantity:
                  item.quantity + modalQuantity,
                subtotal:
                  (item.quantity + modalQuantity) *
                  item.price,
              }
            : item
        );
      }

      return [
        ...previous,
        {
          cartKey,
          menuItem: selectedItem._id,
          name: selectedItem.name,
          image: selectedItem.image || "",
          size: modalSize || "",

          addons: selectedAddons.map((addon) => ({
            name: addon.name,
            price: Number(addon.price || 0),
          })),

          price: modalUnitPrice,
          quantity: modalQuantity,
          subtotal: modalTotal,
        },
      ];
    });

    closeItemModal();
    setError("");
    setSuccess("");
  };

  // =================================
  // 10. CHANGE CART QUANTITY
  // =================================
  const changeQuantity = (cartKey, amount) => {
    setCart((previous) =>
      previous
        .map((item) => {
          if (item.cartKey !== cartKey) return item;

          const quantity = item.quantity + amount;

          return {
            ...item,
            quantity,
            subtotal: quantity * item.price,
          };
        })
        .filter((item) => item.quantity > 0)
    );
  };

  // =================================
  // 11. REMOVE CART ITEM
  // =================================
  const removeItem = (cartKey) => {
    setCart((previous) =>
      previous.filter(
        (item) => item.cartKey !== cartKey
      )
    );
  };

  // =================================
  // 12. CART TOTALS
  // =================================
  const totalItems = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const totalAmount = cart.reduce(
    (sum, item) => sum + item.subtotal,
    0
  );

  // =================================
  // 13. SUBMIT ORDER
  // =================================
  const handleSubmitOrder = async () => {
    setError("");
    setSuccess("");

    if (cart.length === 0) {
      setError("Please add at least one menu item.");
      return;
    }

    if (
      orderType === "dine-in" &&
      (!floorId || !tableId)
    ) {
      setError(
        "Please select a floor and an available table."
      );
      return;
    }

    if (
      orderType === "takeaway" &&
      (!customerName.trim() || !customerPhone.trim())
    ) {
      setError(
        "Customer name and phone are required for takeaway."
      );
      return;
    }

    try {
      const selectedTable = tables.find(
        (table) => table._id === tableId
      );

      const payload = {
        customerName:
          customerName.trim() || "Walk-in Customer",

        customerPhone:
          customerPhone.trim() || "N/A",

        orderType,

        tableNumber:
          orderType === "dine-in"
            ? selectedTable?.tableNumber || ""
            : "",

        paymentMethod,
        notes,

        items: cart.map((item) => ({
          menuItem: item.menuItem,
          quantity: item.quantity,
          size: item.size,
          addons: item.addons,
        })),
      };

      const data =
        await createOrderMutation.mutateAsync(payload);

      setSuccess(
        `Order ${
          data.order?.orderNumber || ""
        } created successfully!`
      );

      // Clear form after successful order
      setCart([]);
      setCustomerName("");
      setCustomerPhone("");
      setFloorId("");
      setTableId("");
      setNotes("");
      setPaymentMethod("cash");
      setCategoryFilter("all");
      setSearch("");
      setCartOpen(false);
    } catch (err) {
      setError(
        err.message || "Order creation failed."
      );
    }
  };

  // =================================
  // LOADING SCREEN
  // =================================
  if (loading) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center bg-[#f5f7f6]">
        <div className="text-center">
          <FiRefreshCw className="mx-auto mb-4 animate-spin text-3xl text-[#103D38]" />

          <p className="font-semibold text-gray-700">
            Preparing your menu...
          </p>

          <p className="mt-1 text-sm text-gray-400">
            Loading menu items
          </p>
        </div>
      </div>
    );
  }

  // =================================
  // MAIN UI
  // =================================
  return (
    <div className="min-h-screen bg-[#f4f7f5] px-3 py-4 sm:px-5 lg:px-7">
      <div className="mx-auto max-w-[1600px]">

        {/* HEADER */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/waiter/dashboard")}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 shadow-sm hover:text-[#103D38]"
            >
              <FiArrowLeft size={18} />
            </button>

            <div>
              <h1 className="text-2xl font-extrabold text-[#183b35] sm:text-3xl">
                Create Order
              </h1>

              <p className="mt-1 text-xs text-gray-500 sm:text-sm">
                Select menu items to start a new order.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex items-center gap-3 rounded-xl bg-[#103D38] px-4 py-3 text-white shadow-sm transition hover:bg-[#174f48]"
          >
            <FiShoppingBag size={20} />

            <div className="text-left">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-white/70">
                Your cart
              </p>

              <p className="text-sm font-extrabold">
                {totalItems} items · {formatPrice(totalAmount)}
              </p>
            </div>
          </button>
        </div>

        {/* FEEDBACK */}
        {displayError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <FiAlertCircle />
            <span className="flex-1">{displayError}</span>

            <button
              type="button"
              onClick={() => setError("")}
            >
              <FiX />
            </button>
          </div>
        )}

        {success && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
            <FiCheckCircle />
            {success}
          </div>
        )}

        {/* MENU SECTION */}
        <section className="rounded-2xl border border-[#e3ebe6] bg-white p-4 shadow-sm sm:p-5">

          {/* MENU HEADER */}
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-[#183b35]">
                Our Menu
              </h2>

              <p className="mt-1 text-xs text-gray-500">
                Select an item to customize it.
              </p>
            </div>

            <div className="relative w-full sm:max-w-[320px]">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />

              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search food or drinks..."
                className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-[#103D38] focus:ring-2 focus:ring-[#103D38]/10"
              />
            </div>
          </div>

          {/* CATEGORY FILTERS */}
          <div className="mb-5 flex gap-2 overflow-x-auto pb-2">
            <button
              type="button"
              onClick={() => setCategoryFilter("all")}
              className={`shrink-0 rounded-lg px-4 py-2.5 text-xs font-bold ${
                categoryFilter === "all"
                  ? "bg-[#103D38] text-white"
                  : "bg-[#f1f5f2] text-gray-600"
              }`}
            >
              All items
            </button>

            {categories.map((category) => (
              <button
                type="button"
                key={category.id}
                onClick={() =>
                  setCategoryFilter(category.id)
                }
                className={`shrink-0 rounded-lg px-4 py-2.5 text-xs font-bold ${
                  categoryFilter === category.id
                    ? "bg-[#103D38] text-white"
                    : "bg-[#f1f5f2] text-gray-600"
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>

          {/* MENU COUNT */}
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wide text-gray-500">
              {categoryFilter === "all"
                ? "Available items"
                : categories.find(
                    (category) =>
                      category.id === categoryFilter
                  )?.name}
            </p>

            <span className="text-xs text-gray-400">
              {filteredMenu.length} items
            </span>
          </div>

          {/* MENU GRID */}
          {filteredMenu.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 px-5 py-14 text-center">
              <FiPackage className="mx-auto mb-3 text-3xl text-gray-300" />

              <p className="font-bold text-gray-700">
                No menu items found
              </p>

              <p className="mt-1 text-xs text-gray-500">
                Try another search or category.
              </p>

              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategoryFilter("all");
                }}
                className="mt-3 text-xs font-bold text-[#103D38]"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {filteredMenu.map((item) => {
                const prices = item.sizesEnabled
                  ? (item.sizes || []).map((size) =>
                      Number(
                        orderType === "takeaway"
                          ? size.outsidePrice ?? size.price ?? 0
                          : size.price ?? 0,
                      ),
                    )
                  : [
                      Number(
                        orderType === "takeaway"
                          ? item.outsidePrice ?? item.price ?? 0
                          : item.price ?? 0,
                      ),
                    ];
                const startingPrice = prices.length ? Math.min(...prices) : 0;

                return (
                  <button
                    type="button"
                    key={item._id}
                    onClick={() => openItemModal(item)}
                    className="group overflow-hidden rounded-2xl border border-gray-200 bg-white text-left transition hover:border-[#a9c7b7] hover:shadow-md"
                  >
                    <div className="relative h-40 overflow-hidden bg-[#edf3ef]">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[#9bb3a7]">
                          <FiCoffee size={42} />
                        </div>
                      )}

                      <span className="absolute bottom-3 right-3 rounded-lg bg-white px-3 py-1.5 text-xs font-extrabold text-[#103D38] shadow">
                        Select item
                      </span>
                    </div>

                    <div className="p-4">
                      <h3 className="text-base font-extrabold text-gray-800 group-hover:text-[#103D38]">
                        {item.name}
                      </h3>

                      <p className="mt-1 line-clamp-2 min-h-9 text-xs leading-5 text-gray-500">
                        {item.description ||
                          "Freshly prepared for you."}
                      </p>

                      <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3">
                        <div>
                          <p className="text-xs text-gray-500">
                            {orderType === "takeaway" ? "Takeaway" : "Dine-in"}{" "}
                            <span className="font-bold text-[#103D38]">
                              {item.sizesEnabled ? "from " : ""}
                              {formatPrice(startingPrice)}
                            </span>
                          </p>
                        </div>
                        <span className="flex items-center gap-1 text-xs font-bold text-[#103D38]">
                          <FiPlus />
                          Customize
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* =================================
          ITEM CUSTOMIZATION MODAL
      ================================= */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:p-4"
          onClick={closeItemModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="customize-item-title"
            tabIndex={-1}
            className="grid h-[90vh] max-h-[90vh] w-full max-w-4xl overflow-hidden bg-white shadow-2xl sm:rounded-3xl md:h-[min(80vh,700px)] md:grid-cols-[0.9fr_1.1fr]"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === "Escape") closeItemModal();
            }}
          >
            <div className="relative h-48 overflow-hidden bg-[#edf3ef] md:h-full">
              {selectedItem.image ? (
                <img
                  src={selectedItem.image}
                  alt={selectedItem.name}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-[#9bb3a7]">
                  <FiCoffee size={76} strokeWidth={1.2} />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/20" />
              <button
                type="button"
                onClick={closeItemModal}
                aria-label="Close item customization"
                className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-gray-700 shadow-sm transition hover:bg-white md:hidden"
              >
                <FiX size={19} />
              </button>
              <div className="absolute bottom-0 left-0 right-0 p-5 text-white sm:p-7">
                {selectedItem.category?.name && (
                  <span className="mb-3 inline-flex rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold tracking-wide text-white backdrop-blur">
                    {selectedItem.category.name}
                  </span>
                )}
                <h2
                  id="customize-item-title"
                  className="text-2xl font-bold tracking-tight sm:text-3xl"
                >
                  {selectedItem.name}
                </h2>
                <p className="mt-2 line-clamp-3 max-w-md text-sm leading-6 text-white/80">
                  {selectedItem.description || "Freshly prepared to order."}
                </p>
              </div>
            </div>

            <div className="flex min-h-0 flex-col">
              <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-5 py-4 sm:px-7">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66877d]">
                    Personalize your selection
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    Choose options before adding to your order.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeItemModal}
                  aria-label="Close item customization"
                  className="hidden h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 md:flex"
                >
                  <FiX size={19} />
                </button>
              </div>

              <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-7">

              {/* SIZE OPTIONS */}
              {selectedItem.sizesEnabled &&
                selectedItem.sizes?.length > 0 && (
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-gray-900">
                          Choose a size · {orderType === "takeaway" ? "Takeaway" : "Dine-in"}
                        </h3>
                        <p className="mt-1 text-xs text-gray-500">
                          Select one option
                        </p>
                      </div>
                      <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-rose-700">
                        Required
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {selectedItem.sizes.map((size) => (
                        <button
                          type="button"
                          key={size._id || size.name}
                          aria-pressed={modalSize === size.name}
                          onClick={() => {
                            setModalSize(size.name);
                            setError("");
                          }}
                          className={`flex min-h-[76px] items-center justify-between rounded-2xl border p-4 text-left transition ${
                            modalSize === size.name
                              ? "border-[#103D38] bg-[#f0f6f2] text-[#103D38] ring-1 ring-[#103D38]"
                              : "border-gray-200 bg-white text-gray-700 hover:border-[#a9c7b7] hover:bg-gray-50"
                          }`}
                        >
                          <span>
                            <span className="block text-sm font-bold">
                              {size.name}
                            </span>
                            <span className="mt-1 block text-xs text-gray-500">
                              {formatPrice(
                                getMenuItemBasePrice(
                                  selectedItem,
                                  orderType,
                                  size.name,
                                ),
                              )}
                            </span>
                          </span>
                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                              modalSize === size.name
                                ? "border-[#103D38] bg-[#103D38] text-white"
                                : "border-gray-300 bg-white"
                            }`}
                          >
                            {modalSize === size.name && (
                              <FiCheckCircle size={13} />
                            )}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

              {/* REGULAR PRICE */}
              {!selectedItem.sizesEnabled && (
                <div className="flex items-center justify-between rounded-2xl border border-[#e4ece7] bg-[#f7faf8] px-4 py-3">
                  <span className="text-sm font-medium text-gray-600">
                    Price · {orderType === "takeaway" ? "Takeaway" : "Dine-in"}
                  </span>
                  <span className="text-base font-bold text-[#103D38]">
                    {formatPrice(
                      getMenuItemBasePrice(selectedItem, orderType),
                    )}
                  </span>
                </div>
              )}

              {/* ADD-ONS */}
              {selectedItem.addons?.length > 0 && (
                <div>
                  <div className="mb-3">
                    <h3 className="text-sm font-bold text-gray-900">
                      Add extras
                    </h3>
                    <p className="mt-1 text-xs text-gray-500">
                      Optional additions
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {selectedItem.addons.map((addon) => (
                      <label
                        key={addon._id || addon.name}
                        className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border p-3 transition ${
                          modalAddons.includes(addon.name)
                            ? "border-[#8bab99] bg-[#f4f8f5]"
                            : "border-gray-200 bg-white hover:border-[#a9c7b7]"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-3 text-sm text-gray-700">
                          <input
                            type="checkbox"
                            checked={modalAddons.includes(
                              addon.name
                            )}
                            onChange={() =>
                              toggleModalAddon(addon.name)
                            }
                            className="h-4 w-4 shrink-0 accent-[#103D38]"
                          />
                          <span className="truncate font-medium">
                            {addon.name}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs font-bold text-[#103D38]">
                          +{formatPrice(addon.price)}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* QUANTITY */}
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-gray-900">Quantity</h3>
                  <p className="mt-1 text-xs text-gray-500">
                    How many would you like?
                  </p>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-gray-200 p-1">
                  <button
                    type="button"
                    onClick={() =>
                      setModalQuantity((previous) =>
                        Math.max(1, previous - 1)
                      )
                    }
                    aria-label="Decrease quantity"
                    disabled={modalQuantity <= 1}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-600 transition hover:bg-gray-100 disabled:opacity-40"
                  >
                    <FiMinus size={14} />
                  </button>

                  <span className="min-w-6 text-center text-sm font-bold text-gray-900">
                    {modalQuantity}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setModalQuantity((previous) => previous + 1)
                    }
                    aria-label="Increase quantity"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#103D38] text-white transition hover:bg-[#174f48]"
                  >
                    <FiPlus size={14} />
                  </button>
                </div>
              </div>

              </div>

              {error && (
                <div className="flex shrink-0 items-center gap-2 border-t border-rose-100 bg-rose-50 px-5 py-3 text-xs font-semibold text-rose-700 sm:px-7">
                  <FiAlertCircle />
                  {error}
                </div>
              )}

              <div className="flex shrink-0 items-center justify-between gap-4 border-t border-gray-100 bg-white px-5 py-4 sm:px-7">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                    Item total
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-[#103D38]">
                    {formatPrice(modalTotal)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addToCart}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#103D38] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#174f48] focus:outline-none focus:ring-4 focus:ring-[#103D38]/20"
                >
                  <FiPlus />
                  Add to order
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================
          CART DRAWER
      ================================= */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-[110] flex justify-end bg-black/50"
          onClick={() => setCartOpen(false)}
        >
          <div
            className="flex h-full w-full max-w-[480px] flex-col bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* CART HEADER */}
            <div className="flex items-center justify-between bg-[#103D38] px-5 py-4 text-white">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-white/60">
                  Order summary
                </p>

                <h2 className="mt-1 text-xl font-extrabold">
                  Current Order
                </h2>

                <p className="mt-1 text-xs text-white/70">
                  {cart.length} products · {totalItems} items
                </p>
              </div>

              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20"
              >
                <FiX size={20} />
              </button>
            </div>

            {/* CART CONTENT */}
            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {cart.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 px-4 py-10 text-center">
                  <FiShoppingBag className="mx-auto mb-3 text-3xl text-gray-300" />

                  <p className="font-bold text-gray-700">
                    Your order is empty
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    Add items from the menu first.
                  </p>

                  <button
                    type="button"
                    onClick={() => setCartOpen(false)}
                    className="mt-4 text-xs font-bold text-[#103D38]"
                  >
                    Back to menu
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {cart.map((item) => (
                    <div
                      key={item.cartKey}
                      className="border-b border-gray-100 pb-4 last:border-0"
                    >
                      <div className="flex gap-3">
                        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-[#edf3ef]">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name}
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[#9bb3a7]">
                              <FiCoffee />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-extrabold text-gray-800">
                            {item.name}
                          </p>

                          {item.size && (
                            <p className="mt-1 text-xs text-gray-500">
                              Size: {item.size}
                            </p>
                          )}

                          {item.addons.length > 0 && (
                            <p className="mt-1 text-xs text-gray-500">
                              +{" "}
                              {item.addons
                                .map((addon) => addon.name)
                                .join(", ")}
                            </p>
                          )}

                          <p className="mt-1 text-sm font-extrabold text-[#103D38]">
                            {formatPrice(item.subtotal)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            removeItem(item.cartKey)
                          }
                          className="h-8 w-8 shrink-0 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500"
                        >
                          <FiTrash2 />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-xs text-gray-400">
                          {formatPrice(item.price)} each
                        </span>

                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              changeQuantity(item.cartKey, -1)
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-gray-200"
                          >
                            <FiMinus size={12} />
                          </button>

                          <span className="text-sm font-extrabold">
                            {item.quantity}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              changeQuantity(item.cartKey, 1)
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-gray-200"
                          >
                            <FiPlus size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* ORDER DETAILS */}
              <div className="border-t border-gray-100 pt-5">
                <h3 className="mb-3 text-sm font-extrabold text-gray-800">
                  Order details
                </h3>

                {/* ORDER TYPE */}
                <div className="mb-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => changeOrderType("dine-in")}
                    className={`rounded-lg py-3 text-xs font-bold ${
                      orderType === "dine-in"
                        ? "bg-[#103D38] text-white"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    <FiCoffee className="mr-1 inline" />
                    Dine-in
                  </button>

                  <button
                    type="button"
                    onClick={() => changeOrderType("takeaway")}
                    className={`rounded-lg py-3 text-xs font-bold ${
                      orderType === "takeaway"
                        ? "bg-[#103D38] text-white"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    <FiShoppingBag className="mr-1 inline" />
                    Takeaway
                  </button>
                </div>

                {/* FLOOR AND TABLE */}
                {orderType === "dine-in" && (
                  <div className="mb-4 space-y-3">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-gray-600">
                        Select floor *
                      </label>

                      <select
                        value={floorId}
                        onChange={(e) => {
                          setFloorId(e.target.value);
                          setTableId("");
                        }}
                        className="w-full rounded-lg border border-gray-200 px-3 py-3 text-sm outline-none focus:border-[#103D38]"
                      >
                        <option value="">Choose floor</option>

                        {floors.map((floor) => (
                          <option
                            key={floor._id}
                            value={floor._id}
                          >
                            {floor.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-gray-600">
                        Available table *
                      </label>

                      <select
                        value={tableId}
                        onChange={(e) =>
                          setTableId(e.target.value)
                        }
                        disabled={!floorId || tablesLoading}
                        className="w-full rounded-lg border border-gray-200 px-3 py-3 text-sm outline-none focus:border-[#103D38] disabled:bg-gray-100"
                      >
                        <option value="">
                          {tablesLoading
                            ? "Loading tables..."
                            : !floorId
                              ? "Select floor first"
                              : "Choose table"}
                        </option>

                        {tables.map((table) => (
                          <option
                            key={table._id}
                            value={table._id}
                          >
                            Table {table.tableNumber} ·{" "}
                            {table.capacity} seats
                          </option>
                        ))}
                      </select>

                      {floorId &&
                        !tablesLoading &&
                        tables.length === 0 && (
                          <p className="mt-1 text-xs text-amber-700">
                            No available tables on this floor.
                          </p>
                        )}
                    </div>
                  </div>
                )}

                {/* CUSTOMER NAME */}
                <div className="mb-3">
                  <label className="mb-1 block text-xs font-bold text-gray-600">
                    Customer name{" "}
                    {orderType === "takeaway" && "*"}
                  </label>

                  <div className="relative">
                    <FiUser className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />

                    <input
                      value={customerName}
                      onChange={(e) =>
                        setCustomerName(e.target.value)
                      }
                      placeholder="Customer name"
                      className="w-full rounded-lg border border-gray-200 py-3 pl-9 pr-3 text-sm outline-none focus:border-[#103D38]"
                    />
                  </div>
                </div>

                {/* CUSTOMER PHONE */}
                <div className="mb-4">
                  <label className="mb-1 block text-xs font-bold text-gray-600">
                    Phone number{" "}
                    {orderType === "takeaway" && "*"}
                  </label>

                  <div className="relative">
                    <FiPhone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />

                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) =>
                        setCustomerPhone(e.target.value)
                      }
                      placeholder="03XX XXXXXXX"
                      className="w-full rounded-lg border border-gray-200 py-3 pl-9 pr-3 text-sm outline-none focus:border-[#103D38]"
                    />
                  </div>
                </div>

                {/* PAYMENT METHOD */}
                <div className="mb-4">
                  <label className="mb-2 flex items-center gap-2 text-xs font-extrabold text-gray-700">
                    <FiCreditCard />
                    Payment method
                  </label>

                  <div className="grid grid-cols-3 gap-2">
                    {["cash", "card", "online"].map(
                      (method) => (
                        <button
                          type="button"
                          key={method}
                          onClick={() =>
                            setPaymentMethod(method)
                          }
                          className={`rounded-lg border py-2.5 text-xs font-bold capitalize ${
                            paymentMethod === method
                              ? "border-[#103D38] bg-[#edf4f0] text-[#103D38]"
                              : "border-gray-200 text-gray-500"
                          }`}
                        >
                          {method}
                        </button>
                      )
                    )}
                  </div>

                  <p className="mt-2 flex items-center gap-1.5 text-[10px] text-gray-500">
                    <FiClock />
                    {paymentMethod === "cash"
                      ? "Cash is added to cash in hand when this order is placed."
                      : "Card and online payments do not increase cash in hand."}
                  </p>
                </div>

                {/* NOTES */}
                <div>
                  <label className="mb-1 block text-xs font-bold text-gray-600">
                    Kitchen / order notes
                  </label>

                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={2}
                    placeholder="e.g. no onion, less spicy..."
                    className="w-full resize-none rounded-lg border border-gray-200 p-3 text-sm outline-none focus:border-[#103D38]"
                  />
                </div>
              </div>
            </div>

            {/* CART FOOTER */}
            <div className="border-t border-gray-100 bg-white p-5">
              {displayError && (
                <div className="mb-3 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-700">
                  <FiAlertCircle />
                  {displayError}
                </div>
              )}

              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm font-bold text-gray-600">
                  Total amount
                </span>

                <span className="text-2xl font-extrabold text-[#103D38]">
                  {formatPrice(totalAmount)}
                </span>
              </div>

              <button
                type="button"
                onClick={handleSubmitOrder}
                disabled={
                  createOrderMutation.isPending ||
                  cart.length === 0
                }
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#103D38] py-3.5 text-sm font-extrabold text-white transition hover:bg-[#174f48] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {createOrderMutation.isPending ? (
                  <>
                    <FiRefreshCw className="animate-spin" />
                    Creating order...
                  </>
                ) : (
                  <>
                    <FiCheckCircle />
                    Place Order
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default WaiterNewOrder;
