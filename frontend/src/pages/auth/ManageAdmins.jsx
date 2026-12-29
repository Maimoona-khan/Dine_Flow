
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { API_URL, apiRequest, authHeaders } from "../../services/api";

function ManageAdmins() {
  const [activeTab, setActiveTab] = useState("active");
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [restoringId, setRestoringId] = useState(null);

  const queryClient = useQueryClient();
  const adminsQuery = useQuery({
    queryKey: ["admins", activeTab],
    queryFn: () =>
      apiRequest(
        `${API_URL}${activeTab === "active" ? "/api/admin/all" : "/api/admin/deleted"}`,
        { headers: authHeaders() },
      ),
  });
  const adminMutation = useMutation({
    mutationFn: ({ endpoint, options }) => apiRequest(endpoint, options),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["admins"] }),
  });
  const admins = adminsQuery.data?.admins || [];
  const displayError = error || adminsQuery.error?.message;
  const loading = adminsQuery.isPending;

  // Activate / Deactivate
  const handleStatusChange = async (id, isActive) => {
    try {
      setUpdatingId(id);
      setError("");

      await adminMutation.mutateAsync({
        endpoint: `${API_URL}/api/admin/${id}/status`,
        options: {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...authHeaders(),
          },
          body: JSON.stringify({ isActive }),
        },
      });

    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  // Soft Delete
  const handleDeleteAdmin = async (id, name) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${name}?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      setError("");

      await adminMutation.mutateAsync({
        endpoint: `${API_URL}/api/admin/${id}`,
        options: {
          method: "DELETE",
          headers: authHeaders(),
        },
      });

    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  // Restore Admin
  const handleRestore = async (id, name) => {
    const confirmed = window.confirm(
      `Are you sure you want to restore ${name}?`
    );

    if (!confirmed) return;

    try {
      setRestoringId(id);
      setError("");

      await adminMutation.mutateAsync({
        endpoint: `${API_URL}/api/admin/restore/${id}`,
        options: {
          method: "PATCH",
          headers: authHeaders(),
        },
      });

    } catch (err) {
      setError(err.message);
    } finally {
      setRestoringId(null);
    }
  };

  return (
    <div className="w-full min-w-0 sm:p-5 lg:p-6">

      {/* Heading */}
      <div className="mb-5 sm:mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-800">
          Manage Admins
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          View and manage registered administrator accounts.
        </p>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-gray-200">
        <button
          type="button"
          onClick={() => setActiveTab("active")}
          className={`border-b-2 px-4 py-3 text-sm font-medium transition ${
            activeTab === "active"
              ? "border-teal-800 text-teal-900"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          Active Admins
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("deleted")}
          className={`border-b-2 px-4 py-3 text-sm font-medium transition ${
            activeTab === "deleted"
              ? "border-teal-800 text-teal-900"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          Deleted Admins
        </button>
      </div>

      {/* Error */}
      {displayError && (
        <div className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-700 break-words">
          {displayError}
        </div>
      )}

      {/* Total Admins */}
      <div className="mb-5 w-full rounded-xl bg-white p-4 sm:p-5 shadow-sm sm:max-w-xs">
        <p className="text-sm text-gray-500">
          {activeTab === "active" ? "Total Admins" : "Deleted Admins"}
        </p>

        <h2 className="mt-2 text-3xl font-bold text-teal-900">
          {loading ? "..." : admins.length}
        </h2>
      </div>

      {/* Loading */}
      {loading ? (
        <div className="rounded-xl bg-white p-6 text-center text-gray-500 shadow-sm">
          Loading Admins...
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block w-full max-h-[65vh] overflow-auto rounded-xl bg-white shadow-sm">
            <table className="w-full min-w-[750px] text-left">
              <thead className="sticky top-0 z-10 bg-gray-50 text-sm text-gray-600">
                <tr>
                  <th className="p-4">Name</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Role</th>

                  {activeTab === "active" ? (
                    <th className="p-4">Status</th>
                  ) : (
                    <th className="p-4">Deleted At</th>
                  )}

                  <th className="p-4">Actions</th>
                </tr>
              </thead>

              <tbody>
                {admins.length > 0 ? (
                  admins.map((admin) => (
                    <tr key={admin._id} className="border-t">
                      <td className="p-4 font-medium text-gray-800">
                        {admin.name}
                      </td>

                      <td className="p-4 text-gray-600 break-all">
                        {admin.email}
                      </td>

                      <td className="p-4">
                        <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800">
                          Admin
                        </span>
                      </td>

                      <td className="p-4">
                        {activeTab === "active" ? (
                          <StatusBadge isActive={admin.isActive} />
                        ) : (
                          <span className="text-sm text-gray-500">
                            {admin.deletedAt
                              ? new Date(admin.deletedAt).toLocaleDateString()
                              : "N/A"}
                          </span>
                        )}
                      </td>

                      <td className="p-4">
                        {activeTab === "active" ? (
                          <div className="flex flex-wrap gap-2">
                            <StatusButton
                              admin={admin}
                              updatingId={updatingId}
                              onChange={handleStatusChange}
                            />

                            <button
                              type="button"
                              onClick={() =>
                                handleDeleteAdmin(admin._id, admin.name)
                              }
                              disabled={
                                deletingId === admin._id ||
                                updatingId === admin._id
                              }
                              className="rounded-lg bg-gray-800 px-3 py-2 text-xs sm:text-sm font-medium text-white hover:bg-black disabled:opacity-50"
                            >
                              {deletingId === admin._id
                                ? "Deleting..."
                                : "Delete"}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              handleRestore(admin._id, admin.name)
                            }
                            disabled={restoringId === admin._id}
                            className="rounded-lg bg-teal-800 px-3 py-2 text-xs sm:text-sm font-medium text-white hover:bg-teal-900 disabled:opacity-50"
                          >
                            {restoringId === admin._id
                              ? "Restoring..."
                              : "Restore"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan="5"
                      className="p-6 text-center text-gray-500"
                    >
                      {activeTab === "active"
                        ? "No Admin accounts found."
                        : "No deleted Admin accounts found."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-4 md:hidden">
            {admins.length > 0 ? (
              admins.map((admin) => (
                <div
                  key={admin._id}
                  className="w-full min-w-0 rounded-xl bg-white p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words font-semibold text-gray-800">
                        {admin.name}
                      </h3>

                      <p className="mt-1 break-all text-sm text-gray-500">
                        {admin.email}
                      </p>
                    </div>

                    <span className="shrink-0 rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800">
                      Admin
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                    <div>
                      {activeTab === "active" ? (
                        <>
                          <p className="mb-2 text-xs text-gray-500">
                            Account Status
                          </p>
                          <StatusBadge isActive={admin.isActive} />
                        </>
                      ) : (
                        <>
                          <p className="mb-1 text-xs text-gray-500">
                            Deleted At
                          </p>
                          <p className="text-sm text-gray-700">
                            {admin.deletedAt
                              ? new Date(admin.deletedAt).toLocaleDateString()
                              : "N/A"}
                          </p>
                        </>
                      )}
                    </div>

                    {activeTab === "active" ? (
                      <div className="flex flex-wrap gap-2">
                        <StatusButton
                          admin={admin}
                          updatingId={updatingId}
                          onChange={handleStatusChange}
                        />

                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteAdmin(admin._id, admin.name)
                          }
                          disabled={
                            deletingId === admin._id ||
                            updatingId === admin._id
                          }
                          className="rounded-lg bg-gray-800 px-3 py-2 text-xs font-medium text-white hover:bg-black disabled:opacity-50"
                        >
                          {deletingId === admin._id
                            ? "Deleting..."
                            : "Delete"}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          handleRestore(admin._id, admin.name)
                        }
                        disabled={restoringId === admin._id}
                        className="rounded-lg bg-teal-800 px-4 py-2 text-xs font-medium text-white hover:bg-teal-900 disabled:opacity-50"
                      >
                        {restoringId === admin._id
                          ? "Restoring..."
                          : "Restore"}
                      </button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-xl bg-white p-6 text-center text-gray-500 shadow-sm">
                {activeTab === "active"
                  ? "No Admin accounts found."
                  : "No deleted Admin accounts found."}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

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

function StatusButton({ admin, updatingId, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(admin._id, !admin.isActive)}
      disabled={updatingId === admin._id}
      className={`rounded-lg px-3 py-2 text-xs sm:text-sm font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
        admin.isActive
          ? "bg-red-600 hover:bg-red-700"
          : "bg-green-600 hover:bg-green-700"
      }`}
    >
      {updatingId === admin._id
        ? "Updating..."
        : admin.isActive
          ? "Deactivate"
          : "Activate"}
    </button>
  );
}

export default ManageAdmins;
