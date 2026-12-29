import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { API_URL, apiRequest, authHeaders } from "../../services/api";

const pageLabels = {
  dashboard: "Dashboard",
  menu: "Menu Management",
  categories: "Category Management",
  floors: "Floor & Table Management",
  staff: "Staff Management",
  orders: "Order Management",
  kitchen: "Kitchen Display",
  billing: "Billing & Payments",
  cash: "Cash Management",
  expenses: "Expense Management",
};

const pageActions = {
  dashboard: ["view"],
  menu: ["view", "add", "edit", "delete", "availability", "restore"],
  categories: ["view", "add", "edit", "delete", "status", "restore"],
  floors: ["view", "add", "edit", "delete", "status"],
  staff: ["view", "add", "edit", "delete", "status"],
  orders: ["view", "add", "edit", "cancel", "delete", "payment"],
  kitchen: ["view", "status"],
  billing: ["view", "add", "payment", "refund"],
  cash: ["view", "add", "configure"],
  expenses: ["view", "add"],
};

const actionLabels = {
  add: "Add",
  edit: "Edit",
  delete: "Delete",
  cancel: "Cancel",
  payment: "Payment",
  status: "Change status",
  restore: "Restore",
  availability: "Change availability",
  refund: "Refund",
  configure: "Configure",
};

const blankRole = { name: "", permissions: {} };

const getRolePermissions = (role) => {
  if (role.permissions && Object.keys(role.permissions).length > 0) {
    return role.permissions;
  }
  return Object.fromEntries(
    (role.pages || []).map((page) => [page, pageActions[page] || ["view"]]),
  );
};

function ManageRoles() {
  const [form, setForm] = useState(blankRole);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const rolesQuery = useQuery({
    queryKey: ["access-roles"],
    queryFn: () =>
      apiRequest(`${API_URL}/api/access-roles`, { headers: authHeaders() }),
  });
  const roles = rolesQuery.data?.roles || [];
  const availablePages = rolesQuery.data?.pages || Object.keys(pageLabels);

  const saveRole = useMutation({
    mutationFn: ({ id, payload }) =>
      apiRequest(
        `${API_URL}/api/access-roles${id ? `/${id}` : ""}`,
        {
          method: id ? "PUT" : "POST",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify(payload),
        },
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["access-roles"] });
      setForm(blankRole);
      setEditingId(null);
      setError("");
    },
    onError: (requestError) => setError(requestError.message),
  });

  const deleteRole = useMutation({
    mutationFn: (id) =>
      apiRequest(`${API_URL}/api/access-roles/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["access-roles"] }),
    onError: (requestError) => setError(requestError.message),
  });

  const toggleAction = (page, action) => {
    setForm((current) => {
      const currentActions = current.permissions[page] || [];
      const nextActions =
        action === "view"
          ? currentActions.includes("view")
            ? []
            : ["view"]
          : currentActions.includes(action)
            ? currentActions.filter((selected) => selected !== action)
            : [...new Set(["view", ...currentActions, action])];

      return {
        ...current,
        permissions: { ...current.permissions, [page]: nextActions },
      };
    });
  };

  const submit = (event) => {
    event.preventDefault();
    setError("");
    saveRole.mutate({
      id: editingId,
      payload: { name: form.name, permissions: form.permissions },
    });
  };

  const editRole = (role) => {
    setEditingId(role._id);
    setForm({ name: role.name, permissions: getRolePermissions(role) });
  };

  const removeRole = (role) => {
    if (window.confirm(`Delete the "${role.name}" role?`)) {
      deleteRole.mutate(role._id);
    }
  };

  return (
    <div className="min-h-full space-y-6 bg-gray-50 p-4 sm:p-6 lg:p-8">
      <header>
        <h1 className="text-2xl font-bold text-teal-950">Manage Roles</h1>
        <p className="mt-1 text-sm text-gray-500">
          Choose page access and the actions each role can perform. Users need
          to sign in again to load changed permissions.
        </p>
      </header>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={submit} className="space-y-5 rounded-xl bg-white p-5 shadow-sm">
        <div>
          <label htmlFor="access-role-name" className="mb-1 block text-sm font-medium text-gray-700">
            Role name
          </label>
          <input
            id="access-role-name"
            value={form.name}
            onChange={(event) =>
              setForm((current) => ({ ...current, name: event.target.value }))
            }
            required
            maxLength={50}
            className="w-full max-w-md rounded-lg border border-gray-200 px-3 py-2.5 outline-none focus:border-teal-700"
            placeholder="e.g. Floor Supervisor"
          />
        </div>

        <fieldset>
          <legend className="mb-3 text-sm font-medium text-gray-700">
            Page and action permissions
          </legend>
          <div className="grid gap-4 md:grid-cols-2">
            {availablePages.map((page) => (
              <fieldset key={page} className="rounded-lg border border-gray-100 p-3">
                <legend className="px-1 text-sm font-medium text-gray-800">
                  {pageLabels[page] || page}
                </legend>
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                  {pageActions[page]?.map((action) => (
                    <label key={action} className="flex items-center gap-2 text-sm text-gray-600">
                      <input
                        type="checkbox"
                        checked={form.permissions[page]?.includes(action) || false}
                        onChange={() => toggleAction(page, action)}
                        className="h-4 w-4 accent-teal-900"
                      />
                      {action === "view" ? "View" : actionLabels[action] || action}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={saveRole.isPending}
            className="rounded-lg bg-teal-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {saveRole.isPending ? "Saving..." : editingId ? "Update Role" : "Create Role"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setForm(blankRole);
                setEditingId(null);
              }}
              className="rounded-lg border px-4 py-2.5 text-sm"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <section className="overflow-hidden rounded-xl bg-white shadow-sm">
        <h2 className="border-b p-5 font-semibold text-gray-800">Existing roles</h2>
        {rolesQuery.isPending ? (
          <p className="p-5 text-sm text-gray-500">Loading roles...</p>
        ) : rolesQuery.error ? (
          <p className="p-5 text-sm text-red-600">{rolesQuery.error.message}</p>
        ) : roles.length === 0 ? (
          <p className="p-5 text-sm text-gray-500">No roles created yet.</p>
        ) : (
          <ul className="divide-y">
            {roles.map((role) => (
              <li key={role._id} className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center">
                <div>
                  <h3 className="font-medium text-gray-800">{role.name}</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {Object.entries(getRolePermissions(role))
                      .filter(([, actions]) => actions.length > 0)
                      .map(([page, actions]) =>
                        `${pageLabels[page] || page}: ${actions
                          .map((action) => action === "view" ? "View" : actionLabels[action] || action)
                          .join(", ")}`,
                      )
                      .join(" · ") || "No permissions assigned"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => editRole(role)} className="rounded-lg border px-3 py-2 text-sm text-gray-700 hover:bg-gray-50">
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={deleteRole.isPending}
                    onClick={() => removeRole(role)}
                    className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default ManageRoles;
