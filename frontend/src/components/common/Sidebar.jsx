
import { NavLink, useNavigate } from "react-router-dom";

import {
  FiGrid,
  FiCoffee,
  FiUsers,
  FiShoppingBag,
  FiCreditCard,
  FiLogOut,
  FiTag,
  FiX,
  FiLayers,
  FiClipboard,
  FiDollarSign,
  FiFileText,
  FiShield,
} from "react-icons/fi";
import { canAccessPage, getCurrentAccessUser } from "../../services/roleAccess";

const Sidebar = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const user = getCurrentAccessUser();
  const isAdmin = user?.role === "admin";

  const menuItems = [
    {
      name: "Dashboard",
      path: "/admin/dashboard",
      icon: FiGrid,
      page: "dashboard",
    },
    {
      name: "User Management",
      path: "/users",
      icon: FiUsers,
      adminOnly: true,
    },
    {
      name: "Role Management",
      path: "/roles",
      icon: FiShield,
      adminOnly: true,
    },
    {
      name: "Menu Management",
      path: "/menu",
      icon: FiCoffee,
      page: "menu",
    },
    {
      name: "Category Management",
      path: "/categories",
      icon: FiTag,
      page: "categories",
    },
    {
      name: "Floor & Table Management",
      path: "/floors",
      icon: FiLayers,
      page: "floors",
    },
    {
      name: "Staff & Kitchen Head Management",
      path: "/staff",
      icon: FiUsers,
      page: "staff",
    },
    {
      name: "Order Management",
      path: "/orders",
      icon: FiShoppingBag,
      page: "orders",
    },
    {
      name: "Kitchen Display",
      path: "/kitchen",
      icon: FiClipboard,
      page: "kitchen",
    },
    {
      name: "Billing & Payments",
      path: "/billing",
      icon: FiCreditCard,
      page: "billing",
    },
    {
      name: "Cash Management",
      path: "/cash",
      icon: FiDollarSign,
      page: "cash",
    },
    {
      name: "Expense Management",
      path: "/expenses",
      icon: FiFileText,
      page: "expenses",
    },
  ].filter(
    (item) =>
      isAdmin || (!item.adminOnly && canAccessPage(item.page, user)),
  );

  const handleLogout = () => {
    ["Admin", "Manager", "Staff", "KitchenHead"].forEach((role) => {
      localStorage.removeItem(`dineflow${role}Token`);
      sessionStorage.removeItem(`dineflow${role}Token`);
      localStorage.removeItem(`dineflow${role}User`);
      sessionStorage.removeItem(`dineflow${role}User`);
    });

    navigate("/login", { replace: true });
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sidebar overlay"
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        id="admin-sidebar"
        className={`
          fixed inset-y-0 left-0 z-50
          flex h-dvh w-64 max-w-[85vw] flex-col
          bg-[#103D38] text-white
          transition-transform duration-300 ease-in-out
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
        `}
      >
        {/* Logo */}
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-6 py-6">
          <div>
            <h1 className="text-2xl font-bold tracking-wide">
              DineFlow
            </h1>

            <p className="mt-1 text-xs text-gray-300">
              Restaurant Management
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-2 hover:bg-white/10 lg:hidden"
          >
            <FiX size={22} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="scrollbar-hide min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-6">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Main Menu
          </p>

          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-4 py-3 text-sm transition ${
                    isActive
                      ? "bg-white/15 font-semibold text-white"
                      : "text-gray-300 hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                <Icon className="shrink-0" size={19} />
                <span className="min-w-0">{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="shrink-0 border-t border-white/10 p-4">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm text-gray-300 transition hover:bg-white/10 hover:text-white"
          >
            <FiLogOut size={19} />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
