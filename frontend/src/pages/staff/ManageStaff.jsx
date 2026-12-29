
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FiPlus,
  FiX,
  FiUser,
  FiMail,
  FiPhone,
  FiLock,
  FiEye,
  FiEyeOff,
} from "react-icons/fi";

import { API_URL, apiRequest, authHeaders } from "../../services/api";
import {
  canAccessAction,
  getCurrentAccessUser,
} from "../../services/roleAccess";

function ManageStaff() {
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const queryClient = useQueryClient();
  const staffQuery = useQuery({
    queryKey: ["staff"],
    queryFn: () =>
      apiRequest(`${API_URL}/api/users`, { headers: authHeaders() }),
  });
  const statusMutation = useMutation({
    mutationFn: ({ id, isActive }) =>
      apiRequest(`${API_URL}/api/users/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ isActive }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["staff"] }),
  });
  const loading = staffQuery.isPending;
  const allUsers = Array.isArray(staffQuery.data)
    ? staffQuery.data
    : staffQuery.data?.users || [];
  const staff = allUsers.filter((user) =>
    ["staff", "kitchen_head"].includes(user.role),
  );
  const displayError = error || staffQuery.error?.message;
  const currentUser = getCurrentAccessUser();
  const canAddStaff = canAccessAction("staff", "add", currentUser);
  const canChangeStaffStatus = canAccessAction(
    "staff",
    "status",
    currentUser,
  );

  const handleStatusChange = async (id, isActive) => {
    try {
      setUpdatingId(id);
      setError("");

      await statusMutation.mutateAsync({ id, isActive });

    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-4 sm:p-6 text-gray-600">
        Loading Staff...
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 sm:p-5 lg:p-6">

      {/* Heading */}
      <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-800">
            Manage Staff & Kitchen Heads
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Create and manage staff and Kitchen Head accounts.
          </p>
        </div>

        {canAddStaff && (
          <button
            onClick={() => setShowForm(true)}
            className="bg-[#103D38] hover:bg-[#0b302c] text-white px-5 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition"
          >
            <FiPlus size={18} />
            Add Team Member
          </button>
        )}
      </div>

      {/* Error */}
      {displayError && (
        <div className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-700 break-words">
          {displayError}
        </div>
      )}

      {/* Statistics */}
      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-gray-500">
            Total Team Members
          </p>
          <h2 className="mt-2 text-3xl font-bold text-teal-900">
            {staff.length}
          </h2>
        </div>

        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-gray-500">
            Active Team Members
          </p>
          <h2 className="mt-2 text-3xl font-bold text-green-600">
            {staff.filter((user) => user.isActive).length}
          </h2>
        </div>

        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-gray-500">
            Inactive Team Members
          </p>
          <h2 className="mt-2 text-3xl font-bold text-red-600">
            {staff.filter((user) => !user.isActive).length}
          </h2>
        </div>

      </div>

      {/* Desktop Table */}
      <div className="hidden md:block w-full overflow-x-auto rounded-xl bg-white shadow-sm">
        <table className="w-full min-w-[650px] text-left">
          <thead className="bg-gray-50 text-sm text-gray-600">
            <tr>
              <th className="p-4">Name</th>
              <th className="p-4">Email</th>
              <th className="p-4">Phone</th>
              <th className="p-4">Role</th>
              <th className="p-4">Status</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>

          <tbody>
            {staff.length > 0 ? (
              staff.map((user) => (
                <tr key={user._id} className="border-t">
                  <td className="p-4 font-medium text-gray-800">
                    {user.name}
                  </td>
                  <td className="p-4 text-gray-600 break-all">
                    {user.email}
                  </td>
                  <td className="p-4 text-gray-600">
                    {user.phone || "—"}
                  </td>
                  <td className="p-4">
                    <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800">
                      {user.role === "kitchen_head" ? "Kitchen Head" : "Staff"}
                    </span>
                  </td>
                  <td className="p-4">
                    <StatusBadge isActive={user.isActive} />
                  </td>
                  <td className="p-4">
                    <StatusButton
                      user={user}
                      updatingId={updatingId}
                      onChange={handleStatusChange}
                      canChangeStatus={canChangeStaffStatus}
                    />
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="p-6 text-center text-gray-500">
                  No staff or Kitchen Head accounts found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="grid grid-cols-1 gap-4 md:hidden">
        {staff.length > 0 ? (
          staff.map((user) => (
            <div
              key={user._id}
              className="w-full min-w-0 rounded-xl bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h3 className="break-words font-semibold text-gray-800">
                    {user.name}
                  </h3>
                  <p className="mt-1 break-all text-sm text-gray-500">
                    {user.email}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    {user.phone || "No phone number"}
                  </p>
                </div>

                <span className="shrink-0 rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800">
                  {user.role === "kitchen_head" ? "Kitchen Head" : "Staff"}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <div>
                  <p className="mb-2 text-xs text-gray-500">
                    Account Status
                  </p>
                  <StatusBadge isActive={user.isActive} />
                </div>

                <StatusButton
                  user={user}
                  updatingId={updatingId}
                  onChange={handleStatusChange}
                  canChangeStatus={canChangeStaffStatus}
                />
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-xl bg-white p-6 text-center text-gray-500 shadow-sm">
            No staff or Kitchen Head accounts found.
          </div>
        )}
      </div>

      {/* Add Team Member Modal */}
      {showForm && (
        <AddStaffModal
          onClose={() => setShowForm(false)}
          onSuccess={() => {
            setShowForm(false);
            staffQuery.refetch();
          }}
        />
      )}

    </div>
  );
}

/* Status Badge */
function StatusBadge({ isActive }) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${
        isActive
          ? "bg-green-100 text-green-700"
          : "bg-red-100 text-red-700"
      }`}
    >
      {isActive ? "Active" : "Inactive"}
    </span>
  );
}

/* Status Button */
function StatusButton({ user, updatingId, onChange, canChangeStatus }) {
  if (!canChangeStatus) return null;

  return (
    <button
      type="button"
      onClick={() => onChange(user._id, !user.isActive)}
      disabled={updatingId === user._id}
      className={`rounded-lg px-3 py-2 text-xs sm:text-sm font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
        user.isActive
          ? "bg-red-600 hover:bg-red-700"
          : "bg-green-600 hover:bg-green-700"
      }`}
    >
      {updatingId === user._id
        ? "Updating..."
        : user.isActive
          ? "Deactivate"
          : "Activate"}
    </button>
  );
}

/* Add Team Member Modal */
function AddStaffModal({ onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    role: "staff",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const registerStaffMutation = useMutation({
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
    setSaving(true);
    setError("");

    try {
      await registerStaffMutation.mutateAsync(formData);

      onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl">

        {/* Modal Header */}
        <div className="flex items-center justify-between border-b p-6">
          <div>
            <h2 className="text-xl font-bold text-gray-800">
              Add Team Member
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Create a staff or Kitchen Head account.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
          >
            <FiX size={22} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5 p-6">

          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          <FormField
            label="Full Name"
            icon={<FiUser />}
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="Enter full name"
          />

          <FormField
            label="Email Address"
            icon={<FiMail />}
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="Enter email address"
          />

          <FormField
            label="Phone Number"
            icon={<FiPhone />}
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            placeholder="Enter phone number"
          />

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Password
            </label>

            <div className="relative">
              <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />

              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Create password"
                required
                minLength={8}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-12 outline-none transition focus:border-[#103D38]"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
              >
                {showPassword ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Role
            </label>

            <select
              name="role"
              value={formData.role}
              onChange={handleChange}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 outline-none focus:border-[#103D38]"
            >
              <option value="staff">Staff</option>
              <option value="kitchen_head">Kitchen Head</option>
            </select>
          </div>

          {/* Buttons */}
          <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-gray-200 px-5 py-3 font-medium text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#103D38] px-6 py-3 font-semibold text-white transition hover:bg-[#0b302c] disabled:opacity-60"
            >
              {saving ? "Creating..." : "Create Team Account"}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}

/* Reusable Form Field */
function FormField({
  label,
  icon,
  name,
  value,
  onChange,
  placeholder,
  type = "text",
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-gray-700">
        {label}
      </label>

      <div className="relative">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
          {icon}
        </span>

        <input
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required
          className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-11 pr-4 outline-none transition focus:border-[#103D38]"
        />
      </div>
    </div>
  );
}

export default ManageStaff;
