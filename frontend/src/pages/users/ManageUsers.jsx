
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FiPlus, FiSearch, FiUsers } from "react-icons/fi";
import UserForm from "../../components/users/UserForm";
import { API_URL, apiRequest, authHeaders } from "../../services/api";

function ManageUsers() {
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  const usersQuery = useQuery({
    queryKey: ["users"],
    queryFn: () =>
      apiRequest(`${API_URL}/api/users`, { headers: authHeaders() }),
  });
  const queryClient = useQueryClient();
  const rolesQuery = useQuery({
    queryKey: ["access-roles"],
    queryFn: () =>
      apiRequest(`${API_URL}/api/access-roles`, { headers: authHeaders() }),
  });
  const updateAccessRole = useMutation({
    mutationFn: ({ userId, accessRoleId }) =>
      apiRequest(`${API_URL}/api/users/${userId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({ accessRoleId }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  });
  const users = usersQuery.data?.users || [];
  const error = usersQuery.error?.message;
  const loading = usersQuery.isPending;

  // Add newly created user to the table
  const handleUserAdded = (newUser) => {
    queryClient.setQueryData(["users"], (previous) => ({
      ...previous,
      users: [newUser, ...(previous?.users || [])],
    }));
  };

  // Search users
  const filteredUsers = users.filter((user) =>
    `${user.name} ${user.email} ${user.role}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6">

      {/* Page Header */}
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Manage Users
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage restaurant managers and staff members.
          </p>
        </div>

        <button
          onClick={() => setShowForm(true)}
          className="flex items-center justify-center gap-2 rounded-lg bg-teal-900 px-5 py-3 text-sm font-medium text-white hover:bg-teal-800"
        >
          <FiPlus size={18} />
          Add New User
        </button>
      </div>

      {/* Main Card */}
      <div className="rounded-xl border border-gray-100 bg-white shadow-sm">

        <div className="flex flex-col gap-4 border-b p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-gray-800">
              All Users
            </h2>

            <p className="mt-1 text-sm text-gray-400">
              {users.length} registered users
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />

            <input
              type="text"
              placeholder="Search users..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-teal-700"
            />
          </div>
        </div>

        {/* Users Table */}
        {updateAccessRole.error && (
          <div className="border-b border-red-100 bg-red-50 px-5 py-3 text-sm text-red-700">
            {updateAccessRole.error.message}
          </div>
        )}
        {rolesQuery.error && (
          <div className="border-b border-red-100 bg-red-50 px-5 py-3 text-sm text-red-700">
            Unable to load access roles: {rolesQuery.error.message}
          </div>
        )}
        {loading ? (
          <div className="py-16 text-center text-gray-500">
            Loading users...
          </div>
        ) : error ? (
          <div className="py-16 text-center text-red-500">
            {error}
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-16 text-center">
            <FiUsers className="mx-auto mb-3 text-4xl text-gray-300" />

            <p className="font-medium text-gray-600">
              {search
                ? "No matching users found"
                : "No users registered yet"}
            </p>

            <p className="mt-1 text-sm text-gray-400">
              Add your first manager or staff member.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4">User</th>
                  <th className="px-5 py-4">Email</th>
                  <th className="px-5 py-4">Phone</th>
                  <th className="px-5 py-4">Role</th>
                  <th className="px-5 py-4">Access Role</th>
                  <th className="px-5 py-4">Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.map((user) => (
                  <tr
                    key={user._id}
                    className="border-t hover:bg-gray-50"
                  >
                    <td className="px-5 py-4 font-medium text-gray-800">
                      {user.name}
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-500">
                      {user.email}
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-500">
                      {user.phone || "N/A"}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium capitalize text-blue-700">
                        {user.role}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <select
                        aria-label={`Page access role for ${user.name}`}
                        value={user.accessRole?._id || ""}
                        disabled={rolesQuery.isPending || updateAccessRole.isPending}
                        onChange={(event) =>
                          updateAccessRole.mutate({
                            userId: user._id,
                            accessRoleId: event.target.value || null,
                          })
                        }
                        className="rounded-lg border border-gray-200 px-2 py-1.5 text-sm"
                      >
                        <option value="">Default access</option>
                        {(rolesQuery.data?.roles || []).map((accessRole) => (
                          <option key={accessRole._id} value={accessRole._id}>
                            {accessRole.name}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          user.isActive
                            ? "bg-green-50 text-green-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {user.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* User Registration Modal */}
      {showForm && (
        <UserForm
          onClose={() => setShowForm(false)}
          onUserAdded={handleUserAdded}
        />
      )}

    </div>
  );
}

export default ManageUsers;
