
import { useState } from "react";
import {useLocation, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { API_URL, apiRequest } from "../../services/api";
import { getFirstAllowedPath } from "../../services/roleAccess";

import {
  FiHome,
  FiMail,
  FiLock,
  FiEye,
  FiEyeOff,
  FiArrowRight,
  FiShield,
  FiCalendar,
  FiUsers,
  FiBarChart2,
  FiCoffee,
} from "react-icons/fi";

const AdminLogin = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const loginMutation = useMutation({
    mutationFn: (credentials) =>
      apiRequest(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credentials),
      }),
  });
  
  const handleChange = (e) => {
    setFormData((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };


  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    try {
      const result = await loginMutation.mutateAsync(formData);
      const roleKeys = {
        admin: "Admin",
        manager: "Manager",
        staff: "Staff",
        kitchen_head: "KitchenHead",
      };
      const storageRole = roleKeys[result.user?.role];

      if (!storageRole) {
        throw new Error("This account does not have a supported access role.");
      }

      ["Admin", "Manager", "Staff", "KitchenHead"].forEach((role) => {
        localStorage.removeItem(`dineflow${role}Token`);
        sessionStorage.removeItem(`dineflow${role}Token`);
        localStorage.removeItem(`dineflow${role}User`);
        sessionStorage.removeItem(`dineflow${role}User`);
      });

      const storage = rememberMe ? localStorage : sessionStorage;
      storage.setItem(`dineflow${storageRole}Token`, result.token);
      storage.setItem(
        `dineflow${storageRole}User`,
        JSON.stringify(result.user),
      );

      navigate(getFirstAllowedPath(result.user) || "/no-access", {
        replace: true,
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to reach the login service. Please try again.",
      );
    }
  };


  return (
<div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#F3F7FA]">

      {/* LEFT SECTION */}
  <div className="hidden lg:flex lg:w-1/2 lg:min-h-screen
  bg-[#063438] text-white
  flex-col justify-between
  px-12 xl:px-16 py-10
  overflow-hidden">

        {/* Background Effects */}
        <div className="absolute w-80 h-80 bg-teal-500/10
          rounded-full blur-3xl -top-20 -right-20" />

        <div className="absolute w-72 h-72 bg-teal-400/10
          rounded-full blur-3xl bottom-0 left-0" />

        {/* Branding */}
        <div className="relative z-10">

          <div className="flex items-center gap-3">

            <div className="w-11 h-11 rounded-xl bg-teal-700
              flex items-center justify-center">
              <FiCoffee size={23} />
            </div>

            <div>
              <h1 className="text-2xl font-bold">
                Dine<span className="text-teal-400">Flow</span>
              </h1>

              <p className="text-[9px] tracking-widest text-gray-400">
                RESTAURANT MANAGEMENT SYSTEM
              </p>
            </div>

          </div>

          {/* Introduction */}
          <div className="mt-14 xl:mt-16">

            <p className="text-sm text-gray-300 mb-5">
              Smart Restaurant Management Platform
            </p>

            <h2 className="text-4xl xl:text-5xl font-bold
              leading-tight mb-5">
              Manage Your Restaurant
              <span className="block text-teal-400">
                Smarter & Better
              </span>
            </h2>

            <p className="text-gray-300 text-sm xl:text-base
              leading-7 max-w-lg">
              Take control of your restaurant operations with
              one powerful platform. Manage orders, tables,
              staff and business performance from anywhere.
            </p>

          </div>

          {/* Features */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mt-10">

            <Feature
              icon={<FiHome />}
              title="Restaurant Management"
              description="Manage your restaurant operations in one place."
            />

            <Feature
              icon={<FiCalendar />}
              title="Order Management"
              description="Monitor customer orders and table bookings."
            />

            <Feature
              icon={<FiUsers />}
              title="Staff Management"
              description="Manage employees and their responsibilities."
            />

            <Feature
              icon={<FiBarChart2 />}
              title="Reports & Analytics"
              description="Track sales, revenue and business growth."
            />

          </div>

        </div>


      </div>


      {/* RIGHT SECTION */}
     <div className="w-full lg:w-1/2
  min-h-screen
  flex flex-col items-center lg:justify-center
  px-4 sm:px-8 lg:px-10
  py-5 sm:py-8 lg:py-10
  bg-[#F3F7FA]">

        {/* Security Label */}
        <div className="w-full max-w-md flex justify-between items-center mb-5 sm:mb-8 lg:mb-10">
          <div className="flex items-center gap-2 lg:invisible">
            <div className="w-9 h-9 rounded-lg bg-[#063438] text-white flex items-center justify-center">
              <FiCoffee size={18} />
            </div>
            <div>
              <p className="text-lg font-bold leading-tight text-[#063438]">
                Dine<span className="text-teal-700">Flow</span>
              </p>
              <p className="text-[8px] tracking-[0.16em] text-gray-500">
                RESTAURANT MANAGEMENT
              </p>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-2 bg-white/80 border border-gray-200
            rounded-lg px-3 py-2 shadow-sm">
            <FiShield className="text-teal-700 shrink-0" />
            <span className="text-[10px] sm:text-xs text-gray-600">
            Secure Role-Based Access
            </span>

          </div>
        </div>
        {/* Login Card */}
       <div className="w-full max-w-md
  bg-white rounded-2xl sm:rounded-3xl
  shadow-[0_18px_55px_rgba(15,45,43,0.08)] border border-gray-100
  p-5 sm:p-8 lg:p-9">

          {/* Icon */}
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-teal-50
            text-teal-700 flex items-center justify-center
            mx-auto mb-4 sm:mb-5">

            <FiHome size={21} />

          </div>

          {/* Heading */}
          <div className="text-center mb-6 sm:mb-8">

            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
              Welcome Back
            </h2>

            <p className="text-xs sm:text-sm text-gray-500 mt-2">
              Sign in to access your assigned restaurant workspace
            </p>

          </div>


          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
            {location.state?.registered && (
              <p
                role="status"
                className="rounded-lg bg-teal-50 px-4 py-3 text-sm text-teal-800"
              >
                Your admin account is ready. Sign in to continue.
              </p>
            )}
            {errorMessage && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {errorMessage}
              </p>
            )}

            {/* Email */}
            <div>

              <label htmlFor="login-email" className="block text-xs sm:text-sm font-medium
                text-gray-700 mb-2">
                Email Address
              </label>

              <div className="relative">

                <FiMail className="absolute left-4 top-1/2
                  -translate-y-1/2 text-gray-400" />

                <input
                  id="login-email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="name@restaurant.com"
                  autoComplete="username"
                  required
                  className="w-full h-11 sm:h-12 pl-11 pr-4
                    border border-gray-300 rounded-lg sm:rounded-xl
                    text-sm outline-none
                    focus:border-teal-600 focus:ring-2
                    focus:ring-teal-100 transition"
                />

              </div>

            </div>


            {/* Password */}
            <div>

              <label htmlFor="login-password" className="block text-xs sm:text-sm font-medium
                text-gray-700 mb-2">
                Password
              </label>

              <div className="relative">

                <FiLock className="absolute left-4 top-1/2
                  -translate-y-1/2 text-gray-400" />

                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="w-full h-11 sm:h-12 pl-11 pr-12
                    border border-gray-300 rounded-lg sm:rounded-xl
                    text-sm outline-none
                    focus:border-teal-600 focus:ring-2
                    focus:ring-teal-100 transition"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute right-4 top-1/2
                    -translate-y-1/2 text-gray-400
                    hover:text-teal-700"
                >
                  {showPassword ? <FiEyeOff /> : <FiEye />}
                </button>

              </div>

            </div>


            {/* Remember Me */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between
              gap-2 sm:gap-3 text-xs sm:text-sm">

              <label className="flex items-center gap-2
                text-gray-600 cursor-pointer">

                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="accent-teal-700 w-4 h-4"
                />

                Remember me

              </label>

              <span className="text-left sm:text-right text-[11px] sm:text-xs text-gray-500">
                Forgot your password? Contact your administrator.
              </span>

            </div>


            {/* Sign In Button */}
            <button
              type="submit"
              disabled={loginMutation.isPending}
              className="w-full py-3 sm:py-4 bg-teal-700
                hover:bg-teal-800 disabled:cursor-not-allowed
                disabled:opacity-60 text-white rounded-lg sm:rounded-xl
                font-semibold flex items-center justify-center
                gap-3 transition-all duration-200
                shadow-sm"
            >

              <FiArrowRight size={18} />
              {loginMutation.isPending ? "Signing In..." : "Sign In"}
            </button>
          </form>

        </div>
      </div>
    </div>  );
};


// Reusable Feature Component
const Feature = ({ icon, title, description }) => {
  return (
    <div className="flex items-start gap-3">

      <div className="w-11 h-11 shrink-0 rounded-xl
        bg-white/10 border border-white/10
        text-teal-400 flex items-center justify-center">

        <span className="text-xl">{icon}</span>

      </div>

      <div>
        <h3 className="text-sm font-semibold text-white">
          {title}
        </h3>

        <p className="text-xs text-gray-400 leading-5 mt-1">
          {description}
        </p>
      </div>

    </div>
  );
};

export default AdminLogin;
