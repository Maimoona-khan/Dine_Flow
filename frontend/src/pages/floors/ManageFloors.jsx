
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiLayers,
  FiSearch,
  FiX,
  FiCheckCircle,
  FiPower,
  FiGrid,
} from "react-icons/fi";
import Swal from "sweetalert2";
import { API_URL, apiRequest, authHeaders } from "../../services/api";

const API = `${API_URL}/api`;
const emptyList = [];

const initialForm = {
  name: "",
  description: "",
};

const ManageFloors = () => {
  const [search, setSearch] = useState("");

  // Floor modal
  const [showModal, setShowModal] = useState(false);
  const [editingFloor, setEditingFloor] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  const navigate = useNavigate();

  const queryClient = useQueryClient();
  const floorsQuery = useQuery({
    queryKey: ["floors-management"],
    queryFn: async () => {
      const [floorData, tableData] = await Promise.all([
        apiRequest(`${API}/floors`, { headers: authHeaders() }),
        apiRequest(`${API}/tables`, { headers: authHeaders() }),
      ]);
      return { floorData, tableData };
    },
  });
  const requestMutation = useMutation({
    mutationFn: ({ endpoint, options }) =>
      apiRequest(endpoint, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
          ...options.headers,
        },
      }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["floors-management"] }),
        queryClient.invalidateQueries({ queryKey: ["table-management"] }),
        queryClient.invalidateQueries({ queryKey: ["floor-tables"] }),
        queryClient.invalidateQueries({ queryKey: ["floor-layout"] }),
      ]),
  });
  const loading = floorsQuery.isPending;
  const floors = Array.isArray(floorsQuery.data?.floorData)
    ? floorsQuery.data.floorData
    : floorsQuery.data?.floorData?.floors || emptyList;
  const allTables = floorsQuery.data?.tableData?.tables || emptyList;
  const tableCounts = useMemo(() => {
    const counts = {};
    allTables.forEach((table) => {
      const floorId =
        typeof table.floor === "object" ? table.floor?._id : table.floor;
      if (floorId) counts[floorId] = (counts[floorId] || 0) + 1;
    });
    return counts;
  }, [allTables]);

  useEffect(() => {
    if (floorsQuery.error) {
      console.error(floorsQuery.error);
      Swal.fire("Error", floorsQuery.error.message, "error");
    }
  }, [floorsQuery.error]);

  // Search Floors
  const filteredFloors = useMemo(() => {
    return floors.filter((floor) =>
      `${floor.name} ${floor.description || ""}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [floors, search]);

  const handleManageTables = (floor) => {
    navigate(`/floors/${floor._id}/tables`, {
      state: { floorName: floor.name },
    });
  };

  // Open Add Floor Modal
  const handleAddFloor = () => {
    setEditingFloor(null);
    setForm(initialForm);
    setShowModal(true);
  };

  // Open Edit Floor Modal
  const handleEditFloor = (floor) => {
    setEditingFloor(floor);

    setForm({
      name: floor.name || "",
      description: floor.description || "",
    });

    setShowModal(true);
  };

  // Close Floor Modal
  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingFloor(null);
    setForm(initialForm);
  };

  // Floor Input Changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Create / Update Floor
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Floor Name Required",
        text: "Please enter a floor name.",
      });
      return;
    }

    try {
      setSaving(true);

      const isEditing = Boolean(editingFloor);

      await requestMutation.mutateAsync({
        endpoint: `${API}${isEditing ? `/floors/${editingFloor._id}` : "/floors"}`,
        options: {
          method: isEditing ? "PUT" : "POST",
          body: JSON.stringify({
            name: form.name.trim(),
            description: form.description.trim(),
          }),
        },
      });

      setShowModal(false);
      setEditingFloor(null);
      setForm(initialForm);

      Swal.fire({
        icon: "success",
        title: isEditing ? "Floor Updated!" : "Floor Created!",
        text: isEditing
          ? "Floor details updated successfully."
          : "New floor added successfully.",
        timer: 1600,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Operation Failed",
        text: error.message,
      });
    } finally {
      setSaving(false);
    }
  };

  // Activate / Deactivate Floor
  const handleToggleStatus = async (floor) => {
    const action = floor.isActive ? "deactivate" : "activate";

    const result = await Swal.fire({
      title: `${action === "activate" ? "Activate" : "Deactivate"} Floor?`,
      text: `Are you sure you want to ${action} ${floor.name}?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: `Yes, ${action}`,
      cancelButtonText: "Cancel",
      confirmButtonColor: "#103D38",
    });

    if (!result.isConfirmed) return;

    try {
      await requestMutation.mutateAsync({
        endpoint: `${API}/floors/${floor._id}/status`,
        options: { method: "PATCH" },
      });

      Swal.fire({
        icon: "success",
        title: "Status Updated",
        text: `${floor.name} has been ${action}d successfully.`,
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Update Failed",
        text: error.message,
      });
    }
  };

  // Delete Floor
  const handleDeleteFloor = async (floor) => {
    const result = await Swal.fire({
      title: "Delete Floor?",
      text: `Are you sure you want to delete ${floor.name}? This action cannot be undone.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      await requestMutation.mutateAsync({
        endpoint: `${API}/floors/${floor._id}`,
        options: { method: "DELETE" },
      });

      Swal.fire({
        icon: "success",
        title: "Floor Deleted",
        text: "Floor deleted successfully.",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Cannot Delete Floor",
        text: error.message,
      });
    }
  };

  return (
    <div className="min-h-screen space-y-4 p-4">

      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <FiLayers className="text-[#103D38]" size={25} />

            <h1 className="text-2xl font-bold text-gray-800">
              Floor Management
            </h1>
          </div>

          <p className="mt-1 text-sm text-gray-500">
            Manage your restaurant floors and their tables.
          </p>
        </div>

        <button
          onClick={handleAddFloor}
          className="flex items-center justify-center gap-2 rounded-lg bg-[#103D38] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#174e46]"
        >
          <FiPlus size={19} />
          Add New Floor
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Floors</p>
              <h2 className="mt-2 text-2xl font-bold text-gray-800">
                {floors.length}
              </h2>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3 text-[#103D38]">
              <FiLayers size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Active Floors</p>
              <h2 className="mt-2 text-2xl font-bold text-green-600">
                {floors.filter((f) => f.isActive).length}
              </h2>
            </div>
            <div className="rounded-xl bg-green-50 p-3 text-green-600">
              <FiCheckCircle size={23} />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Inactive Floors</p>
              <h2 className="mt-2 text-2xl font-bold text-red-500">
                {floors.filter((f) => !f.isActive).length}
              </h2>
            </div>
            <div className="rounded-xl bg-red-50 p-3 text-red-500">
              <FiPower size={23} />
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold text-gray-800">
          Restaurant Floors
        </h2>

        <div className="relative w-full sm:w-72">
          <FiSearch
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            size={18}
          />

          <input
            type="text"
            placeholder="Search floors..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[#103D38] focus:ring-2 focus:ring-[#103D38]/10"
          />
        </div>
      </div>

      {/* Floor Cards */}
      {loading ? (
        <div className="rounded-xl border bg-white py-16 text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-gray-200 border-t-[#103D38]" />
          <p className="mt-4 text-sm text-gray-500">Loading floors...</p>
        </div>
      ) : filteredFloors.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-5 py-16 text-center">
          <FiLayers size={42} className="mx-auto text-gray-300" />

          <h3 className="mt-4 font-semibold text-gray-700">
            {search ? "No Floors Found" : "No Floors Added Yet"}
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            {search
              ? "Try searching with another floor name."
              : "Start by adding your first restaurant floor."}
          </p>

          {!search && (
            <button
              onClick={handleAddFloor}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#103D38] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#174e46]"
            >
              <FiPlus size={17} />
              Create First Floor
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredFloors.map((floor) => {
            return (
              <div
                key={floor._id}
                className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm transition hover:shadow-md"
              >
                {/* Card Header */}
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-[#103D38]/10 p-3 text-[#103D38]">
                      <FiLayers size={22} />
                    </div>

                    <div>
                      <h3 className="font-bold text-gray-800">
                        {floor.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-gray-400">
                        Restaurant Floor
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      floor.isActive
                        ? "bg-green-50 text-green-700"
                        : "bg-red-50 text-red-600"
                    }`}
                  >
                    {floor.isActive ? "Active" : "Inactive"}
                  </span>
                </div>

                <div className="space-y-4 p-5">
                  <div className="min-h-[54px]">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                      Description
                    </p>
                    <p className="mt-2 text-sm leading-6 text-gray-600">
                      {floor.description || "No description added."}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleManageTables(floor)}
                    disabled={!floor.isActive}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#103D38] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#164F48] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <FiGrid size={17} />
                    Manage Tables
                  </button>

                  <div className="flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-[#103D38]/10 p-2.5 text-[#103D38]">
                        <FiGrid size={19} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-700">
                          Total Tables
                        </p>
                        <p className="text-xs text-gray-400">
                          Tables on this floor
                        </p>
                      </div>
                    </div>
                    <span className="text-xl font-bold text-[#103D38]">
                      {tableCounts[floor._id] || 0}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 border-t border-gray-100 pt-3">
                    <button
                      type="button"
                      onClick={() => handleEditFloor(floor)}
                      className="flex items-center justify-center gap-1 rounded-lg border border-indigo-100 bg-indigo-50 px-2 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                    >
                      <FiEdit2 size={14} />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(floor)}
                      className="flex items-center justify-center gap-1 rounded-lg border border-amber-100 bg-amber-50 px-2 py-2 text-xs font-semibold text-amber-700 transition hover:bg-amber-100"
                    >
                      <FiPower size={14} />
                      {floor.isActive ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteFloor(floor)}
                      className="flex items-center justify-center gap-1 rounded-lg border border-red-100 bg-red-50 px-2 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100"
                    >
                      <FiTrash2 size={14} />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Floor Modal */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#103D38] px-6 py-5 text-white">
              <div>
                <h2 className="text-lg font-bold">
                  {editingFloor ? "Edit Floor" : "Add New Floor"}
                </h2>
                <p className="mt-1 text-xs text-gray-300">
                  Enter your restaurant floor details.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 transition hover:bg-white/10"
              >
                <FiX size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Floor Name <span className="text-red-500">*</span>
                </label>

                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. Ground Floor"
                  required
                  maxLength={50}
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#103D38] focus:ring-2 focus:ring-[#103D38]/10"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Description
                </label>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Enter floor description..."
                  rows={4}
                  maxLength={250}
                  className="w-full resize-none rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#103D38] focus:ring-2 focus:ring-[#103D38]/10"
                />

                <p className="mt-1 text-right text-xs text-gray-400">
                  {form.description.length}/250
                </p>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center justify-center gap-2 rounded-lg bg-[#103D38] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#174e46] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingFloor
                    ? "Update Floor"
                    : "Create Floor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default ManageFloors;
