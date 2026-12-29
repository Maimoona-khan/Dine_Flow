
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FiX } from "react-icons/fi";
import { API_URL, apiRequest, authHeaders } from "../../services/api";

function UserForm({ onClose, onUserAdded }) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    role: "staff",
    accessRoleId: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const rolesQuery = useQuery({
    queryKey: ["access-roles"],
    queryFn: () =>
      apiRequest(`${API_URL}/api/access-roles`, { headers: authHeaders() }),
  });
  const accessRoles = rolesQuery.data?.roles || [];
  const createUserMutation = useMutation({
    mutationFn: (payload) =>
      apiRequest(`${API_URL}/api/users/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify(payload),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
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
    setError("");

    try {
      const data = await createUserMutation.mutateAsync(formData);

      onUserAdded(data.user);
      onClose();

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

      <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">

        <div className="flex items-center justify-between border-b p-5">
          <div>
            <h2 className="text-xl font-bold text-gray-800">
              Add New User
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Register a manager or staff member.
            </p>
          </div>

          <button onClick={onClose}>
            <FiX size={22} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">

          {error && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium">
              Full Name
            </label>
            <input
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              className="w-full rounded-lg border p-3 outline-none focus:border-teal-700"
              placeholder="Enter full name"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Email Address
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              className="w-full rounded-lg border p-3 outline-none focus:border-teal-700"
              placeholder="Enter email"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Phone Number
            </label>
            <input
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              required
              className="w-full rounded-lg border p-3 outline-none focus:border-teal-700"
              placeholder="Enter phone number"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Password
            </label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              minLength={8}
              className="w-full rounded-lg border p-3 outline-none focus:border-teal-700"
              placeholder="Create password"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              User Role
            </label>
            <select
              name="role"
              value={formData.role}
              onChange={handleChange}
              className="w-full rounded-lg border p-3 outline-none focus:border-teal-700"
            >
              <option value="staff">Staff</option>
              <option value="manager">Manager</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Page Access Role
            </label>
            <select
              name="accessRoleId"
              value={formData.accessRoleId}
              onChange={handleChange}
              disabled={rolesQuery.isPending || rolesQuery.isError}
              className="w-full rounded-lg border p-3 outline-none focus:border-teal-700 disabled:bg-gray-100"
            >
              <option value="">Use default access</option>
              {accessRoles.map((accessRole) => (
                <option key={accessRole._id} value={accessRole._id}>
                  {accessRole.name}
                </option>
              ))}
            </select>
            {rolesQuery.isError && (
              <p className="mt-1 text-sm text-red-600">
                Unable to load access roles: {rolesQuery.error.message}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border px-5 py-2.5 text-sm"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-teal-900 px-5 py-2.5 text-sm text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {loading ? "Creating..." : "Create User"}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}

export default UserForm;
