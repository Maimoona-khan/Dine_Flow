import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { API_URL, apiRequest } from "../../services/api";
import {
  FiArrowRight,
  FiCoffee,
  FiEye,
  FiEyeOff,
  FiLock,
  FiMail,
  FiShield,
} from "react-icons/fi";

const AdminRegister = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [formData, setFormData] = useState({
    restaurantName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const setupQuery = useQuery({
    queryKey: ["admin", "setup-status"],
    queryFn: () => apiRequest(`${API_URL}/api/admin/setup-status`),
  });
  const registerMutation = useMutation({
    mutationFn: (payload) =>
      apiRequest(`${API_URL}/api/admin/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }),
  });

  const registrationAvailable =
    setupQuery.data?.registrationAvailable ?? null;
  const statusError = setupQuery.error?.message || "";

  const handleChange = (event) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");

    if (formData.password !== formData.confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      await registerMutation.mutateAsync({
          restaurantName: formData.restaurantName,
          email: formData.email,
          password: formData.password,
      });

      navigate("/login", {
        replace: true,
        state: { registered: true },
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to reach the registration service. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#F3F7FA]">
      <section className="hidden lg:flex lg:w-1/2 min-h-screen bg-[#063438] text-white flex-col justify-between px-12 xl:px-16 py-10">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-teal-700 flex items-center justify-center">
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

          <div className="mt-20">
            <p className="text-sm text-gray-300 mb-5">
              Your restaurant, all in one place
            </p>
            <h2 className="text-4xl xl:text-5xl font-bold leading-tight">
              Start managing
              <span className="block text-teal-400">smarter today.</span>
            </h2>
            <p className="mt-6 text-gray-300 leading-7 max-w-lg">
              Create the first admin account to set up your secure DineFlow
              workspace.
            </p>
          </div>
        </div>
        <p className="text-sm text-gray-400">
          The first account becomes the workspace administrator.
        </p>
      </section>

      <main className="w-full lg:w-1/2 min-h-screen flex items-center justify-center px-4 sm:px-8 py-12 bg-[#F3F7FA]">
        <div className="absolute top-6 right-6 sm:top-8 sm:right-10 flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-sm">
          <FiShield className="text-teal-700" />
          <span className="text-xs text-gray-600">Secure Admin Setup</span>
        </div>

        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8 lg:p-10">
          <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mx-auto mb-5">
            <FiCoffee size={25} />
          </div>
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900">
              Create Admin Account
            </h2>
            <p className="text-sm text-gray-500 mt-2">
              Set up the first administrator for your restaurant
            </p>
          </div>

          {statusError && (
            <p role="alert" className="mb-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
              {statusError} You can still submit the form and check account availability.
            </p>
          )}
          {registrationAvailable === false && (
            <p role="status" className="mb-5 rounded-lg bg-teal-50 px-4 py-3 text-sm text-teal-800">
              Initial setup is complete. You can sign in with your admin account.
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {errorMessage && (
              <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                {errorMessage}
              </p>
            )}

            <div>
              <label htmlFor="restaurantName" className="block text-sm font-medium text-gray-700 mb-2">
                Restaurant Name
              </label>
              <div className="relative">
                <FiCoffee className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  id="restaurantName"
                  type="text"
                  name="restaurantName"
                  autoComplete="organization"
                  value={formData.restaurantName}
                  onChange={handleChange}
                  placeholder="Your restaurant"
                  required
                  className="w-full h-12 pl-11 pr-4 border border-gray-300 rounded-xl text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 transition"
                />
              </div>
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <div className="relative">
                <FiMail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  id="email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="admin@restaurant.com"
                  required
                  className="w-full h-12 pl-11 pr-4 border border-gray-300 rounded-xl text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 transition"
                />
              </div>
            </div>

            <PasswordField
              id="password"
              label="Password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              visible={showPassword}
              onToggle={() => setShowPassword(!showPassword)}
              placeholder="At least 12 characters"
            />
            <PasswordField
              id="confirmPassword"
              label="Confirm Password"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              visible={showConfirmPassword}
              onToggle={() => setShowConfirmPassword(!showConfirmPassword)}
              placeholder="Re-enter your password"
            />

            <p className="text-xs text-gray-500">
              Use at least 12 characters for your password.
            </p>

            <button
              type="submit"
              disabled={isSubmitting || registrationAvailable === false}
              className="w-full py-4 bg-teal-700 hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60 text-white rounded-xl font-semibold flex items-center justify-center gap-3 transition"
            >
              <FiArrowRight size={18} />
              {isSubmitting
                ? "Creating Account..."
                : registrationAvailable === false
                  ? "Account Already Set Up"
                  : "Create Admin Account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-teal-700 hover:text-teal-900">
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
};

const PasswordField = ({
  id,
  label,
  name,
  value,
  onChange,
  visible,
  onToggle,
  placeholder,
}) => (
  <div>
    <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-2">
      {label}
    </label>
    <div className="relative">
      <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
      <input
        id={id}
        type={visible ? "text" : "password"}
        name={name}
        autoComplete={id === "password" ? "new-password" : "new-password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        minLength={id === "password" ? 12 : undefined}
        required
        className="w-full h-12 pl-11 pr-12 border border-gray-300 rounded-xl text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 transition"
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-teal-700"
      >
        {visible ? <FiEyeOff /> : <FiEye />}
      </button>
    </div>
  </div>
);

export default AdminRegister;
