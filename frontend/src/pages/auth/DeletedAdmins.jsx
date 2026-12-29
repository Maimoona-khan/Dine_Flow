
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { API_URL, apiRequest, authHeaders } from "../../services/api";

function DeletedAdmins() {
  const [error, setError] = useState("");
  const [restoringId, setRestoringId] = useState(null);

  const queryClient = useQueryClient();
  const adminsQuery = useQuery({
    queryKey: ["admins", "deleted"],
    queryFn: () =>
      apiRequest(`${API_URL}/api/admin/deleted`, {
        headers: authHeaders(),
      }),
  });
  const restoreMutation = useMutation({
    mutationFn: (id) =>
      apiRequest(`${API_URL}/api/admin/restore/${id}`, {
        method: "PATCH",
        headers: authHeaders(),
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["admins"] }),
  });
  const admins = adminsQuery.data?.admins || [];
  const displayError = error || adminsQuery.error?.message;
  const loading = adminsQuery.isPending;

  // Restore Admin
  const handleRestore = async (id, name) => {
    const confirmed = window.confirm(
      `Are you sure you want to restore ${name}?`
    );

    if (!confirmed) return;

    try {
      setRestoringId(id);
      setError("");
      await restoreMutation.mutateAsync(id);

    } catch (err) {
      setError(err.message);
    } finally {
      setRestoringId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-6 text-gray-600">
        Loading deleted admins...
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 p-4 sm:p-5 lg:p-6">

      {/* Heading */}
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-800">
          Deleted Admins
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          View and restore previously deleted administrator accounts.
        </p>
      </div>

      {/* Error */}
      {displayError && (
        <div className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {displayError}
        </div>
      )}

      {/* Total Deleted Admins */}
      <div className="mb-6 w-full rounded-xl bg-white p-5 shadow-sm sm:max-w-xs">
        <p className="text-sm text-gray-500">
          Total Deleted Admins
        </p>

        <h2 className="mt-2 text-3xl font-bold text-red-700">
          {admins.length}
        </h2>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto rounded-xl bg-white shadow-sm">
        <table className="w-full min-w-[650px] text-left">
          <thead className="bg-gray-50 text-sm text-gray-600">
            <tr>
              <th className="p-4">Name</th>
              <th className="p-4">Email</th>
              <th className="p-4">Deleted At</th>
              <th className="p-4">Action</th>
            </tr>
          </thead>

          <tbody>
            {admins.length > 0 ? (
              admins.map((admin) => (
                <tr key={admin._id} className="border-t">
                  <td className="p-4 font-medium text-gray-800">
                    {admin.name}
                  </td>

                  <td className="p-4 break-all text-gray-600">
                    {admin.email}
                  </td>

                  <td className="p-4 text-sm text-gray-500">
                    {admin.deletedAt
                      ? new Date(admin.deletedAt).toLocaleDateString()
                      : "N/A"}
                  </td>

                  <td className="p-4">
                    <RestoreButton
                      admin={admin}
                      restoringId={restoringId}
                      onRestore={handleRestore}
                    />
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="4" className="p-6 text-center text-gray-500">
                  No deleted admin accounts found.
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
              className="rounded-xl bg-white p-4 shadow-sm"
            >
              <h3 className="font-semibold text-gray-800">
                {admin.name}
              </h3>

              <p className="mt-1 break-all text-sm text-gray-500">
                {admin.email}
              </p>

              <p className="mt-3 text-xs text-gray-500">
                Deleted:{" "}
                {admin.deletedAt
                  ? new Date(admin.deletedAt).toLocaleDateString()
                  : "N/A"}
              </p>

              <div className="mt-4 border-t pt-4">
                <RestoreButton
                  admin={admin}
                  restoringId={restoringId}
                  onRestore={handleRestore}
                />
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-xl bg-white p-6 text-center text-gray-500 shadow-sm">
            No deleted admin accounts found.
          </div>
        )}
      </div>
    </div>
  );
}

function RestoreButton({ admin, restoringId, onRestore }) {
  return (
    <button
      type="button"
      onClick={() => onRestore(admin._id, admin.name)}
      disabled={restoringId === admin._id}
      className="rounded-lg bg-teal-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-teal-900 disabled:opacity-50"
    >
      {restoringId === admin._id ? "Restoring..." : "Restore"}
    </button>
  );
}

export default DeletedAdmins;
