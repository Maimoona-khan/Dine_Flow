
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { API_URL, apiRequest, authHeaders, getAuthToken } from "../../services/api";

const UserRegister = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    role: "staff",
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const registerUserMutation = useMutation({
    mutationFn: (payload) =>
      apiRequest(`${API_URL}/api/users/register`, {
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
    setError("");

    try {
      const token = getAuthToken();

      if (!token) {
        throw new Error("Please login as Admin first.");
      }

      const data = await registerUserMutation.mutateAsync(formData);

      setMessage(data.message);

      setFormData({
        name: "",
        email: "",
        password: "",
        phone: "",
        role: "staff",
      });

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">

      <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-sm p-8">

        <h1 className="text-2xl font-bold text-gray-800">
          Register New User
        </h1>

        <p className="text-gray-500 mt-2 mb-6">
          Create Manager or Staff accounts.
        </p>

        {message && (
          <p className="bg-green-100 text-green-700 p-3 rounded-lg mb-4">
            {message}
          </p>
        )}

        {error && (
          <p className="bg-red-100 text-red-700 p-3 rounded-lg mb-4">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">

          <div>
            <label className="block mb-2 font-medium">
              Full Name
            </label>

            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter full name"
              required
              className="w-full border rounded-lg p-3 outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div>
            <label className="block mb-2 font-medium">
              Email Address
            </label>

            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter email"
              required
              className="w-full border rounded-lg p-3 outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div>
            <label className="block mb-2 font-medium">
              Password
            </label>

            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Create password"
              minLength={8}
              required
              className="w-full border rounded-lg p-3 outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div>
            <label className="block mb-2 font-medium">
              Phone Number
            </label>

            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="Enter phone number"
              required
              className="w-full border rounded-lg p-3 outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <div>
            <label className="block mb-2 font-medium">
              Select Role
            </label>

            <select
              name="role"
              value={formData.role}
              onChange={handleChange}
              className="w-full border rounded-lg p-3 outline-none focus:ring-2 focus:ring-teal-600"
            >
              <option value="staff">Staff</option>
              <option value="manager">Manager</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-teal-800 text-white py-3 rounded-lg hover:bg-teal-900 disabled:opacity-50"
          >
            {loading ? "Creating Account..." : "Create User"}
          </button>

        </form>
      </div>
    </div>
  );
};

export default UserRegister;
