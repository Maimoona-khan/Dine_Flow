
import { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import {
  FiGrid,
  FiShoppingBag,
  FiPlusCircle,
  FiLogOut,
  FiMenu,
  FiX,
  FiUser,
} from "react-icons/fi";

const WaiterLayout = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const user = JSON.parse(
    localStorage.getItem("dineflowStaffUser") ||
    sessionStorage.getItem("dineflowStaffUser") ||
    "{}"
  );

  const menuItems = [
    { name: "Dashboard", path: "/waiter/dashboard", icon: FiGrid },
    { name: "My Orders", path: "/waiter/orders", icon: FiShoppingBag },
    { name: "Create Order", path: "/waiter/new-order", icon: FiPlusCircle },
  ];

  const logout = () => {
    localStorage.removeItem("dineflowStaffToken");
    localStorage.removeItem("dineflowStaffUser");
    sessionStorage.removeItem("dineflowStaffToken");
    sessionStorage.removeItem("dineflowStaffUser");
    navigate("/staff/login", { replace: true });
  };

  return (
    <div className="h-screen bg-gray-50 flex overflow-hidden">

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-[#103D38] text-white flex flex-col transform transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-20 px-6 flex items-center justify-between border-b border-white/10">
          <h1 className="text-2xl font-bold tracking-wide">DineFlow</h1>

          <button
            className="lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <FiX size={22} />
          </button>
        </div>

        <div className="px-5 py-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-white/15 flex items-center justify-center">
              <FiUser size={22} />
            </div>
            <div className="min-w-0">
              <p className="font-semibold truncate">{user.name || "Waiter"}</p>
              <p className="text-xs text-gray-300">Waiter Account</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.path}
                onClick={() => {
                  navigate(item.path);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition ${
                  window.location.pathname === item.path
                    ? "bg-white text-[#103D38] font-semibold"
                    : "text-gray-200 hover:bg-white/10"
                }`}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10">
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-200 hover:bg-red-500/10 transition"
          >
            <FiLogOut size={19} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Area */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">

        {/* Header */}
        <header className="h-20 bg-white border-b border-gray-100 flex items-center justify-between px-5 sm:px-8 shrink-0">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-gray-700"
            >
              <FiMenu size={24} />
            </button>

            <div>
              <h2 className="font-bold text-gray-800 text-lg">
                Waiter Panel
              </h2>
              <p className="text-xs text-gray-400">
                Restaurant Operations
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right">
              <p className="text-sm font-semibold text-gray-800">
                {user.name || "Waiter"}
              </p>
              <p className="text-xs text-gray-400">Staff</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-[#e7f1ef] text-[#103D38] flex items-center justify-center">
              <FiUser size={20} />
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>

      </div>
    </div>
  );
};

export default WaiterLayout;
