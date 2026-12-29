
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { API_URL, apiRequest, authHeaders } from "../../services/api";

const API = `${API_URL}/api`;

function ManageCategories() {
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");

  const [form, setForm] = useState({
    name: "",
    description: "",
  });

  const categoriesQuery = useQuery({
    queryKey: ["categories"],
    queryFn: () =>
      apiRequest(`${API}/categories/all`, { headers: authHeaders() }),
  });
  const queryClient = useQueryClient();
  const categoryMutation = useMutation({
    mutationFn: ({ endpoint, options }) => apiRequest(endpoint, options),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["categories"] }),
        queryClient.invalidateQueries({ queryKey: ["menu-management"] }),
        queryClient.invalidateQueries({
          queryKey: ["waiter-new-order-data"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["order-creation-menu"],
        }),
      ]),
  });
  const categories = categoriesQuery.data?.categories || [];
  const filteredCategories = categories.filter((category) => {
    if (statusFilter === "active") return category.isActive !== false;
    if (statusFilter === "inactive") return category.isActive === false;
    return true;
  });
  const activeCount = categories.filter((category) => category.isActive !== false).length;
  const inactiveCount = categories.filter((category) => category.isActive === false).length;
  const loading = categoriesQuery.isPending;
  const errorMessage = error || categoriesQuery.error?.message;

  const openAddForm = () => {
    setEditingId(null);
    setForm({ name: "", description: "" });
    setShowForm(true);
  };

  const openEditForm = (category) => {
    setEditingId(category._id);
    setForm({
      name: category.name,
      description: category.description || "",
    });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      await categoryMutation.mutateAsync({
        endpoint: editingId
          ? `${API}/categories/${editingId}`
          : `${API}/categories`,
        options: {
          method: editingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            ...authHeaders(),
          },
          body: JSON.stringify(form),
        },
      });

      setShowForm(false);
      setForm({ name: "", description: "" });
      setEditingId(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const setCategoryStatus = async (category, isActive) => {
    try {
      setError("");
      await categoryMutation.mutateAsync({
        endpoint: `${API}/categories/${category._id}/status`,
        options: {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...authHeaders(),
          },
          body: JSON.stringify({
            isActive,
          }),
        },
      });
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteCategory = async (id) => {
    if (!window.confirm("Are you sure you want to delete this category?")) {
      return;
    }

    try {
      await categoryMutation.mutateAsync({
        endpoint: `${API}/categories/${id}`,
        options: {
          method: "DELETE",
          headers: authHeaders(),
        },
      });

    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-teal-950 sm:text-3xl">
            Category Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Organize your menu items into categories.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={() => setStatusFilter("inactive")}
            aria-pressed={statusFilter === "inactive"}
            className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 font-semibold transition ${
              statusFilter === "inactive"
                ? "border-amber-300 bg-amber-100 text-amber-900"
                : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
            }`}
          >
            Inactive categories
            <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs">{inactiveCount}</span>
          </button>
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-950 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-teal-800"
          >
            <span className="text-xl">+</span>
            Add Category
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {errorMessage}
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Total Categories" value={categories.length} />
        <StatCard
          title="Active Categories"
          value={activeCount}
        />
        <StatCard
          title="Inactive Categories"
          value={inactiveCount}
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-semibold text-gray-800">All Categories</h2>
          <div className="inline-flex w-fit rounded-xl bg-gray-100 p-1" role="group" aria-label="Filter categories by status">
            {[
              { value: "all", label: "All categories", count: categories.length },
              { value: "active", label: "Active list", count: activeCount },
              { value: "inactive", label: "Inactive list", count: inactiveCount },
            ].map((filter) => (
              <button
                key={filter.value}
                type="button"
                aria-pressed={statusFilter === filter.value}
                onClick={() => setStatusFilter(filter.value)}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  statusFilter === filter.value
                    ? "bg-white text-teal-950 shadow-sm"
                    : "text-gray-500 hover:text-gray-800"
                }`}
              >
                {filter.label} <span className="ml-1 text-[10px] opacity-70">{filter.count}</span>
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="p-8 text-center text-gray-500">
            Loading categories...
          </p>
        ) : categories.length === 0 ? (
          <div className="p-10 text-center">
            <div className="mb-3 text-4xl">🍽️</div>
            <h3 className="font-semibold text-gray-800">
              No categories yet
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Add your first category to organize your menu.
            </p>
            <button
              onClick={openAddForm}
              className="mt-4 rounded-lg bg-teal-900 px-4 py-2 text-sm font-semibold text-white"
            >
              Add First Category
            </button>
          </div>
        ) : filteredCategories.length === 0 ? (
          <p className="p-8 text-center text-gray-500">
            No {statusFilter} categories found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-4">Category</th>
                  <th className="px-5 py-4">Description</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredCategories.map((category) => (
                  <tr key={category._id} className="hover:bg-gray-50">
                    <td className="px-5 py-4 font-semibold text-gray-800">
                      {category.name}
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-500">
                      {category.description || "No description"}
                    </td>

                    <td className="px-5 py-4">
                      <div className="inline-flex rounded-lg bg-gray-100 p-1" role="group" aria-label={`${category.name} status`}>
                        <button
                          type="button"
                          aria-pressed={category.isActive !== false}
                          disabled={category.isActive !== false || categoryMutation.isPending}
                          onClick={() => setCategoryStatus(category, true)}
                          className={`rounded-md px-3 py-1.5 text-xs font-semibold transition disabled:cursor-default ${
                            category.isActive !== false
                              ? "bg-green-600 text-white shadow-sm"
                              : "text-gray-600 hover:bg-white"
                          }`}
                        >
                          Active
                        </button>
                        <button
                          type="button"
                          aria-pressed={category.isActive === false}
                          disabled={category.isActive === false || categoryMutation.isPending}
                          onClick={() => setCategoryStatus(category, false)}
                          className={`rounded-md px-3 py-1.5 text-xs font-semibold transition disabled:cursor-default ${
                            category.isActive === false
                              ? "bg-gray-600 text-white shadow-sm"
                              : "text-gray-600 hover:bg-white"
                          }`}
                        >
                          Inactive
                        </button>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => openEditForm(category)}
                          className="text-sm font-semibold text-teal-800 hover:underline"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => deleteCategory(category._id)}
                          className="text-sm font-semibold text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-teal-950">
                {editingId ? "Edit Category" : "Add New Category"}
              </h2>

              <button
                onClick={() => setShowForm(false)}
                className="text-2xl text-gray-400 hover:text-gray-700"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Category Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                  placeholder="e.g. Burgers"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-teal-700"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Description
                </label>
                <textarea
                  rows="3"
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Enter category description"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-teal-700"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-gray-200 px-5 py-3 font-semibold text-gray-600"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-teal-900 px-5 py-3 font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
                >
                  {saving ? "Saving..." : editingId ? "Update Category" : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-gray-500">{title}</p>
      <h3 className="mt-2 text-3xl font-bold text-teal-950">{value}</h3>
    </div>
  );
}

export default ManageCategories;
