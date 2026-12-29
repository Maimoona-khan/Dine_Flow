
import { useNavigate } from "react-router-dom";

import {
  FiBell,
  FiUser,
  FiLogOut,
  FiMenu,
} from "react-icons/fi";

const Header = ({ onMenuClick }) => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("dineflowAdminToken");
    sessionStorage.removeItem("dineflowAdminToken");
    localStorage.removeItem("dineflowManagerToken");
    sessionStorage.removeItem("dineflowManagerToken");
    navigate("/login", { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 flex min-h-16 w-full items-center justify-between gap-2 border-b border-gray-200 bg-white px-3 py-3 sm:min-h-20 sm:px-6 lg:px-8">

      {/* Left Side */}
      <div className="flex min-w-0 flex-1 items-center gap-3">

        {/* Mobile Menu */}
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open sidebar"
          className="shrink-0 rounded-lg p-2 text-gray-700 hover:bg-gray-100 lg:hidden"
        >
          <FiMenu size={23} />
        </button>

        <div className="min-w-0">
          <h2 className="truncate text-base font-bold text-gray-800 sm:text-xl">
            Dashboard Overview
          </h2>

          <p className="hidden text-sm text-gray-500 sm:block">
            Welcome back, Admin
          </p>
        </div>
      </div>

      {/* Right Side */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-4">

        <button
          type="button"
          aria-label="Notifications"
          className="relative rounded-full p-2 text-gray-600 hover:bg-gray-100"
        >
          <FiBell size={20} />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
        </button>

        {/* Profile */}
        <div className="flex items-center gap-2 border-l border-gray-200 pl-2 sm:pl-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-900 sm:h-10 sm:w-10">
            <FiUser size={19} />
          </div>

          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-gray-800">
              Restaurant Admin
            </p>
            <p className="text-xs text-gray-500">
              Administrator
            </p>
          </div>
        </div>

        {/* Logout */}
        <button
          type="button"
          onClick={handleLogout}
          title="Logout"
          aria-label="Logout"
          className="flex items-center gap-2 rounded-lg bg-red-50 p-2 text-red-600 transition hover:bg-red-100 sm:px-3 sm:py-2"
        >
          <FiLogOut size={18} />
          <span className="hidden md:inline text-sm font-medium">
            Logout
          </span>
        </button>

      </div>
    </header>
  );
};

export default Header;
