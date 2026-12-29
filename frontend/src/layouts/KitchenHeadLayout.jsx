import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { FiClipboard, FiCoffee, FiLogOut, FiUser } from "react-icons/fi";

function KitchenHeadLayout() {
  const navigate = useNavigate();
  const user = JSON.parse(
    localStorage.getItem("dineflowKitchenHeadUser") ||
      sessionStorage.getItem("dineflowKitchenHeadUser") ||
      "{}",
  );

  const logout = () => {
    localStorage.removeItem("dineflowKitchenHeadToken");
    localStorage.removeItem("dineflowKitchenHeadUser");
    sessionStorage.removeItem("dineflowKitchenHeadToken");
    sessionStorage.removeItem("dineflowKitchenHeadUser");
    navigate("/kitchen-head/login", { replace: true });
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <aside className="flex w-64 shrink-0 flex-col bg-[#103D38] text-white">
        <div className="border-b border-white/10 px-6 py-6">
          <div className="flex items-center gap-3">
            <FiCoffee size={24} />
            <h1 className="text-2xl font-bold tracking-wide">DineFlow</h1>
          </div>
          <p className="mt-1 text-xs text-gray-300">Kitchen Head Portal</p>
        </div>

        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15">
            <FiUser size={20} />
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold">{user.name || "Kitchen Head"}</p>
            <p className="text-xs text-gray-300">Kitchen Head</p>
          </div>
        </div>

        <nav className="flex-1 p-4">
          <NavLink
            to="/kitchen-head/dashboard"
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-4 py-3 text-sm transition ${
                isActive
                  ? "bg-white/15 font-semibold text-white"
                  : "text-gray-300 hover:bg-white/10 hover:text-white"
              }`
            }
          >
            <FiClipboard size={19} />
            Kitchen Orders
          </NavLink>
        </nav>

        <div className="border-t border-white/10 p-4">
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm text-gray-300 transition hover:bg-white/10 hover:text-white"
          >
            <FiLogOut size={19} />
            Logout
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}

export default KitchenHeadLayout;
