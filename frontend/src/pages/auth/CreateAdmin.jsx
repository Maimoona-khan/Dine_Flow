
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { API_URL, apiRequest, authHeaders } from "../../services/api";
import {
  FiUser,
  FiMail,
  FiLock,
  FiEye,
  FiEyeOff,
  FiUserPlus,
} from "react-icons/fi";

function CreateAdmin() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const createAdminMutation = useMutation({
    mutationFn: (payload) =>
      apiRequest(`${API_URL}/api/admin/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify(payload),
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

    setLoading(true);
    setMessage("");
    setIsError(false);

    try {
      await createAdminMutation.mutateAsync(formData);

      setMessage("Admin account created successfully!");

      setFormData({
        name: "",
        email: "",
        password: "",
      });
    } catch (error) {
      setIsError(true);
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-teal-700 focus:bg-white focus:ring-2 focus:ring-teal-700/10";

  return (
   <div className="w-full flex justify-center">
     <div className="w-full max-w-2xl rounded-2xl border border-gray-100 bg-white shadow-sm p-5 sm:p-7">

        {/* Heading */}
        <div className="mb-3">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-xl text-teal-800">
            <FiUserPlus />
          </div>

          <h1 className="text-2xl font-bold text-gray-800">
            Create New Admin
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Enter the details to create a new administrator account.
          </p>
        </div>

        {/* Message */}
        {message && (
          <div
            role="alert"
            className={`mb-4 rounded-lg border p-3 text-sm ${
              isError
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-green-200 bg-green-50 text-green-700"
            }`}
          >
            {message}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">

          {/* Name */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Full Name
            </label>

            <div className="relative">
              <FiUser className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

              <input
                type="text"
                name="name"
                placeholder="Enter full name"
                value={formData.name}
                onChange={handleChange}
                required
                className={inputClass}
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Email Address
            </label>

            <div className="relative">
              <FiMail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

              <input
                type="email"
                name="email"
                placeholder="Enter email address"
                value={formData.email}
                onChange={handleChange}
                required
                className={inputClass}
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Password
            </label>

            <div className="relative">
              <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Minimum 12 characters"
                value={formData.password}
                onChange={handleChange}
                minLength={12}
                required
                className={`${inputClass} pr-12`}
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-teal-800"
              >
                {showPassword ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex flex-col gap-3 pt-3 sm:flex-row">

            <button
              type="submit"
              disabled={loading}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-teal-800 px-5 py-3 font-semibold text-white transition hover:bg-teal-900 disabled:opacity-50"
            >
              <FiUserPlus />
              {loading ? "Creating..." : "Create Admin"}
            </button>

            <button
              type="button"
              onClick={() => navigate("/admin/dashboard")}
              className="rounded-xl border border-gray-200 px-6 py-3 font-medium text-gray-600 transition hover:bg-gray-50"
            >
              Cancel
            </button>

          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateAdmin;
