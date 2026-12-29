
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { API_URL, apiRequest } from "../../services/api";
import {
  FiMail,
  FiLock,
  FiEye,
  FiEyeOff,
  FiArrowRight,
  FiCoffee,
} from "react-icons/fi";

const StaffLogin = ({ role = "staff" }) => {
  const navigate = useNavigate();
  const isKitchenHead = role === "kitchen_head";
  const isManager = role === "manager";
  const isWaiterOrStaff = role === "staff";
  const storageRole = isKitchenHead
    ? "KitchenHead"
    : isManager
      ? "Manager"
      : "Staff";

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loginMutation = useMutation({
    mutationFn: (credentials) =>
      apiRequest(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
      }),
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await loginMutation.mutateAsync(formData);

      if (result.user?.role !== role) {
        throw new Error(
          isKitchenHead
            ? "This login is only for Kitchen Head accounts."
            : isManager
              ? "This login is only for Manager accounts."
              : "This login is only for Waiter and Staff accounts.",
        );
      }

      localStorage.removeItem(`dineflow${storageRole}Token`);
      localStorage.removeItem(`dineflow${storageRole}User`);
      sessionStorage.removeItem(`dineflow${storageRole}Token`);
      sessionStorage.removeItem(`dineflow${storageRole}User`);
      ["Admin", "Manager", "Staff", "KitchenHead"]
        .filter((accountRole) => accountRole !== storageRole)
        .forEach((accountRole) => {
          localStorage.removeItem(`dineflow${accountRole}Token`);
          localStorage.removeItem(`dineflow${accountRole}User`);
          sessionStorage.removeItem(`dineflow${accountRole}Token`);
          sessionStorage.removeItem(`dineflow${accountRole}User`);
        });

      const storage = rememberMe ? localStorage : sessionStorage;
      storage.setItem(`dineflow${storageRole}Token`, result.token);
      storage.setItem(
        `dineflow${storageRole}User`,
        JSON.stringify(result.user)
      );

      navigate(
        isKitchenHead
          ? "/kitchen-head/dashboard"
          : isManager
            ? "/admin/dashboard"
            : "/waiter/dashboard",
        { replace: true },
      );
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6f3] flex items-center justify-center p-4 sm:p-6">

      <div className="w-full max-w-6xl min-h-[650px] bg-white rounded-3xl overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-2">

        {/* Left Branding Section */}
        <div className="relative bg-[#103D38] text-white p-8 sm:p-12 lg:p-14 flex flex-col justify-between overflow-hidden">

          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full border border-white/10" />
          <div className="absolute -bottom-32 -left-20 w-96 h-96 rounded-full border border-white/10" />

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white/10 flex items-center justify-center">
                <FiCoffee size={24} />
              </div>
              <span className="text-2xl font-bold tracking-wide">
                DineFlow
              </span>
            </div>

            <div className="mt-16 lg:mt-20">
              <p className="text-sm uppercase tracking-[4px] text-[#b8d3ca]">
                Welcome to
              </p>

              <h1 className="text-4xl sm:text-5xl font-bold leading-tight mt-5">
                {isKitchenHead ? "Great food" : "Great service"}
                <br />
                {isKitchenHead ? "starts in" : "starts with"}
                <br />
                <span className="text-[#b8d3ca]">
                  {isKitchenHead ? "your kitchen." : "you."}
                </span>
              </h1>

              <p className="text-gray-300 leading-7 mt-6 max-w-sm">
                {isKitchenHead
                  ? "Track incoming orders and keep every dish moving smoothly."
                  : "Manage orders, serve customers, and keep every restaurant experience running smoothly."}
              </p>
            </div>
          </div>
          <div className="relative z-10 mt-16">
            <div className="border-t border-white/15 pt-6">
              <p className="text-sm text-gray-300">
                Your workspace. Your orders. Your service.
              </p>
              <p className="text-xs text-gray-400 mt-3">
                © {new Date().getFullYear()} DineFlow. All rights reserved.
              </p>
            </div>
          </div>
        </div>

        {/* Right Login Section */}
        <div className="flex items-center justify-center p-7 sm:p-12 lg:p-14">

          <div className="w-full max-w-md">

            <div className="mb-10">
              <div className="w-14 h-14 bg-[#eaf2ef] text-[#103D38] rounded-2xl flex items-center justify-center mb-6">
                <FiCoffee size={27} />
              </div>

              <p className="text-sm font-semibold text-[#66877d] uppercase tracking-widest">
                {isKitchenHead
                  ? "Kitchen Head Portal"
                  : isManager
                    ? "Manager Portal"
                    : isWaiterOrStaff
                      ? "Waiter & Staff Portal"
                      : "Staff Portal"}
              </p>

              <h2 className="text-3xl font-bold text-gray-800 mt-3">
                Welcome back!
              </h2>

              <p className="text-gray-500 mt-2">
                {isKitchenHead
                  ? "Sign in to manage kitchen orders and preparation."
                  : isManager
                    ? "Sign in to manage your restaurant operations."
                    : "Sign in to access your waiter and staff workspace."}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl p-3">
                  {error}
                </div>
              )}

              {/* Email */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Email Address
                </label>

                <div className="relative">
                  <FiMail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter your email"
                    required
                    className="w-full pl-11 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-[#103D38] focus:ring-2 focus:ring-[#103D38]/10 transition"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Password
                </label>

                <div className="relative">
                  <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    required
                    className="w-full pl-11 pr-12 py-3.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-[#103D38] focus:ring-2 focus:ring-[#103D38]/10 transition"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#103D38]"
                  >
                    {showPassword ? <FiEyeOff /> : <FiEye />}
                  </button>
                </div>
              </div>

              {/* Remember Me */}
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="accent-[#103D38] w-4 h-4"
                  />
                  Remember me
                </label>

                <span className="text-xs text-gray-400">
                  {isKitchenHead
                    ? "Kitchen Head Account"
                    : isManager
                      ? "Manager Account"
                      : isWaiterOrStaff
                        ? "Waiter / Staff Account"
                        : "Staff Account"}
                </span>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#103D38] hover:bg-[#0b302c] text-white py-4 rounded-xl font-semibold flex items-center justify-center gap-3 transition shadow-lg shadow-[#103D38]/15 disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Sign In to Dashboard"}
                {!loading && <FiArrowRight size={19} />}
              </button>

            </form>

            <p className="text-center text-xs text-gray-400 mt-10">
              Authorized restaurant staff only.
            </p>

          </div>
        </div>

      </div>
    </div>
  );
};

export default StaffLogin;
