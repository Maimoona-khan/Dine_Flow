
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiUsers,
  FiSearch,
  FiX,
  FiGrid,
  FiCheckCircle,
  FiClock,
  FiRefreshCw,
} from "react-icons/fi";
import Swal from "sweetalert2";
import { API_URL, apiRequest, authHeaders } from "../../services/api";

const API = `${API_URL}/api`;
const emptyList = [];

const initialForm = {
  floor: "",
  tableNumber: "",
  capacity: 4,
  shape: "square",
};

const statuses = [
  "available",
  "occupied",
  "reserved",
  "cleaning",
];

const statusStyles = {
  available: "bg-emerald-50 text-emerald-700 border-emerald-200",
  occupied: "bg-rose-50 text-rose-700 border-rose-200",
  reserved: "bg-amber-50 text-amber-700 border-amber-200",
  cleaning: "bg-sky-50 text-sky-700 border-sky-200",
};

const ManageTables = () => {
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterFloor, setFilterFloor] = useState("all");

  const [showModal, setShowModal] = useState(false);
  const [editingTable, setEditingTable] = useState(null);

  const [form, setForm] = useState(initialForm);

  const tablesQuery = useQuery({
    queryKey: ["table-management"],
    queryFn: async () => {
      const [tableData, floorData] = await Promise.all([
        apiRequest(`${API}/tables`, { headers: authHeaders() }),
        apiRequest(`${API}/floors`, { headers: authHeaders() }),
      ]);
      return { tableData, floorData };
    },
  });
  const queryClient = useQueryClient();
  const tableMutation = useMutation({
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
        queryClient.invalidateQueries({ queryKey: ["table-management"] }),
        queryClient.invalidateQueries({ queryKey: ["floors-management"] }),
        queryClient.invalidateQueries({ queryKey: ["floor-tables"] }),
        queryClient.invalidateQueries({ queryKey: ["floor-layout"] }),
      ]),
  });
  const tableData = tablesQuery.data?.tableData;
  const floorData = tablesQuery.data?.floorData;
  const tables = Array.isArray(tableData)
    ? tableData
    : tableData?.tables || emptyList;
  const floors = Array.isArray(floorData)
    ? floorData
    : floorData?.floors || emptyList;
  const loading = tablesQuery.isPending;

  useEffect(() => {
    if (tablesQuery.error) {
      Swal.fire("Error", tablesQuery.error.message, "error");
    }
  }, [tablesQuery.error]);

  // FILTER TABLES
  const filteredTables = useMemo(() => {
    return tables.filter((table) => {
      const floorId =
        table.floor?._id || table.floor;

      const matchesSearch =
        table.tableNumber
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesStatus =
        filterStatus === "all" ||
        table.status === filterStatus;

      const matchesFloor =
        filterFloor === "all" ||
        floorId === filterFloor;

      return matchesSearch && matchesStatus && matchesFloor;
    });
  }, [tables, search, filterStatus, filterFloor]);

  // SUMMARY
  const summary = [
    {
      label: "Total Tables",
      value: tables.length,
      icon: <FiGrid size={22} />,
      color: "text-[#103D38]",
      bg: "bg-emerald-50",
    },
    {
      label: "Available",
      value: tables.filter(
        (t) => t.status === "available"
      ).length,
      icon: <FiCheckCircle size={22} />,
      color: "text-green-600",
      bg: "bg-green-50",
    },
    {
      label: "Occupied",
      value: tables.filter(
        (t) => t.status === "occupied"
      ).length,
      icon: <FiUsers size={22} />,
      color: "text-rose-600",
      bg: "bg-rose-50",
    },
    {
      label: "Reserved",
      value: tables.filter(
        (t) => t.status === "reserved"
      ).length,
      icon: <FiClock size={22} />,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
  ];

  // OPEN ADD MODAL
  const handleAdd = () => {
    setEditingTable(null);

    setForm({
      ...initialForm,
      floor: floors[0]?._id || "",
    });

    setShowModal(true);
  };

  // OPEN EDIT MODAL
  const handleEdit = (table) => {
    setEditingTable(table);

    setForm({
      floor: table.floor?._id || table.floor || "",
      tableNumber: table.tableNumber || "",
      capacity: table.capacity || 4,
      shape: table.shape || "square",
    });

    setShowModal(true);
  };

  // CLOSE MODAL
  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingTable(null);
    setForm(initialForm);
  };

  // CREATE / UPDATE TABLE
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.floor) {
      Swal.fire("Required", "Please select a floor.", "warning");
      return;
    }

    try {
      setSaving(true);

      const isEditing = Boolean(editingTable);

      await tableMutation.mutateAsync({
        endpoint: `${API}${isEditing ? `/tables/${editingTable._id}` : "/tables"}`,
        options: {
          method: isEditing ? "PUT" : "POST",
          body: JSON.stringify({
            floor: form.floor,
            tableNumber: form.tableNumber.trim(),
            capacity: Number(form.capacity),
            shape: form.shape,
          }),
        },
      });

      closeModal();

      Swal.fire({
        icon: "success",
        title: isEditing ? "Table Updated" : "Table Created",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  // CHANGE STATUS
  const handleStatusChange = async (tableId, status) => {
    try {
      const data = await tableMutation.mutateAsync({
        endpoint: `${API}/tables/${tableId}/status`,
        options: {
          method: "PATCH",
          body: JSON.stringify({ status }),
        },
      });

      queryClient.setQueryData(["table-management"], (previous) =>
        previous
          ? {
              ...previous,
              tableData: {
                ...previous.tableData,
                tables: previous.tableData.tables.map((table) =>
                  table._id === tableId ? data.table : table,
                ),
              },
            }
          : previous,
      );

      Swal.fire({
        icon: "success",
        title: "Status Updated",
        timer: 1000,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    }
  };

  // DELETE TABLE
  const handleDelete = async (table) => {
    const result = await Swal.fire({
      title: "Delete Table?",
      text: `Are you sure you want to delete ${table.tableNumber}?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      await tableMutation.mutateAsync({
        endpoint: `${API}/tables/${table._id}`,
        options: { method: "DELETE" },
      });

      queryClient.setQueryData(["table-management"], (previous) =>
        previous
          ? {
              ...previous,
              tableData: {
                ...previous.tableData,
                tables: previous.tableData.tables.filter(
                  (item) => item._id !== table._id,
                ),
              },
            }
          : previous,
      );

      Swal.fire({
        icon: "success",
        title: "Table Deleted",
        timer: 1200,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    }
  };

  return (
    <div className="min-h-screen space-y-5 p-4">

      {/* HEADER */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Table Management
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage restaurant tables, seating capacity and availability.
          </p>
        </div>

        <button
          onClick={handleAdd}
          disabled={floors.length === 0}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#103D38] px-5 py-3 text-sm font-semibold text-white hover:bg-[#174F48] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <FiPlus size={18} />
          Add New Table
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {summary.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500">
                  {item.label}
                </p>

                <h2 className="mt-2 text-2xl font-bold text-gray-800">
                  {item.value}
                </h2>
              </div>

              <div className={`rounded-xl p-3 ${item.bg} ${item.color}`}>
                {item.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* FILTERS */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-sm lg:flex-row">

        <div className="relative flex-1">
          <FiSearch
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            size={18}
          />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search table number..."
            className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#103D38]"
          />
        </div>

        <select
          value={filterFloor}
          onChange={(e) => setFilterFloor(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#103D38]"
        >
          <option value="all">All Floors</option>

          {floors.map((floor) => (
            <option key={floor._id} value={floor._id}>
              {floor.name}
            </option>
          ))}
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#103D38]"
        >
          <option value="all">All Statuses</option>

          {statuses.map((status) => (
            <option key={status} value={status}>
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </option>
          ))}
        </select>

        <button
          onClick={() => tablesQuery.refetch()}
          className="flex items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50"
        >
          <FiRefreshCw size={15} />
          Refresh
        </button>
      </div>

      {/* TABLE CARDS */}
      {loading ? (
        <div className="rounded-xl border bg-white py-16 text-center text-sm text-gray-500">
          Loading tables...
        </div>
      ) : filteredTables.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white py-16 text-center">
          <FiGrid size={38} className="mx-auto text-gray-300" />

          <h3 className="mt-3 font-semibold text-gray-700">
            No Tables Found
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            Add a table or change your search filters.
          </p>

          {tables.length === 0 && floors.length > 0 && (
            <button
              onClick={handleAdd}
              className="mt-4 rounded-lg bg-[#103D38] px-5 py-2.5 text-sm font-semibold text-white"
            >
              <FiPlus className="mr-2 inline" />
              Add First Table
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredTables.map((table) => (
            <div
              key={table._id}
              className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition hover:shadow-md"
            >
              {/* CARD HEADER */}
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                    Table Number
                  </p>

                  <h3 className="mt-1 text-xl font-bold text-gray-800">
                    {table.tableNumber}
                  </h3>
                </div>

                <span className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${statusStyles[table.status] || ""}`}>
                  {table.status}
                </span>
              </div>

              {/* TABLE INFORMATION */}
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-gray-50 p-3">
                  <p className="text-xs text-gray-400">Floor</p>
                  <p className="mt-1 truncate text-sm font-semibold text-gray-700">
                    {table.floor?.name || "Unknown"}
                  </p>
                </div>

                <div className="rounded-lg bg-gray-50 p-3">
                  <p className="text-xs text-gray-400">Capacity</p>
                  <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-gray-700">
                    <FiUsers size={14} />
                    {table.capacity} Seats
                  </p>
                </div>

                <div className="col-span-2 rounded-lg bg-gray-50 p-3">
                  <p className="text-xs text-gray-400">Shape</p>
                  <p className="mt-1 text-sm font-semibold capitalize text-gray-700">
                    {table.shape}
                  </p>
                </div>
              </div>

              {/* CHANGE STATUS */}
              <div className="mt-4">
                <label className="mb-1.5 block text-xs font-semibold text-gray-500">
                  Change Table Status
                </label>

                <select
                  value={table.status}
                  onChange={(e) =>
                    handleStatusChange(table._id, e.target.value)
                  }
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm font-medium capitalize text-gray-700 outline-none focus:border-[#103D38]"
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              {/* ACTION BUTTONS */}
              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-gray-100 pt-4">
                <button
                  onClick={() => handleEdit(table)}
                  className="flex items-center justify-center gap-2 rounded-lg border border-gray-200 py-2.5 text-sm font-semibold text-gray-600 transition hover:border-[#103D38] hover:bg-[#103D38]/5 hover:text-[#103D38]"
                >
                  <FiEdit2 size={15} />
                  Edit
                </button>

                <button
                  onClick={() => handleDelete(table)}
                  className="flex items-center justify-center gap-2 rounded-lg border border-red-200 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                >
                  <FiTrash2 size={15} />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ADD / EDIT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg space-y-5 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-gray-800">
                  {editingTable ? "Edit Table" : "Add New Table"}
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  Enter your restaurant table details.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
              >
                <FiX size={20} />
              </button>
            </div>

            {/* FLOOR */}
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                Select Floor
              </label>

              <select
                required
                value={form.floor}
                onChange={(e) =>
                  setForm({ ...form, floor: e.target.value })
                }
                className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#103D38]"
              >
                <option value="">Choose Floor</option>

                {floors.map((floor) => (
                  <option key={floor._id} value={floor._id}>
                    {floor.name}
                  </option>
                ))}
              </select>
            </div>

            {/* TABLE NUMBER */}
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                Table Number
              </label>

              <input
                required
                maxLength={20}
                value={form.tableNumber}
                onChange={(e) =>
                  setForm({ ...form, tableNumber: e.target.value })
                }
                placeholder="e.g. T-01"
                className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#103D38]"
              />
            </div>

            {/* CAPACITY */}
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                Seating Capacity
              </label>

              <input
                required
                type="number"
                min="1"
                max="30"
                value={form.capacity}
                onChange={(e) =>
                  setForm({ ...form, capacity: e.target.value })
                }
                className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#103D38]"
              />
            </div>

            {/* SHAPE */}
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                Table Shape
              </label>

              <select
                value={form.shape}
                onChange={(e) =>
                  setForm({ ...form, shape: e.target.value })
                }
                className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#103D38]"
              >
                <option value="square">Square</option>
                <option value="round">Round</option>
                <option value="rectangle">Rectangle</option>
              </select>
            </div>

            {/* BUTTONS */}
            <div className="flex gap-3 border-t border-gray-100 pt-4">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="flex-1 rounded-lg border border-gray-200 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="flex-1 rounded-lg bg-[#103D38] py-3 text-sm font-semibold text-white hover:bg-[#174F48] disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editingTable
                  ? "Update Table"
                  : "Create Table"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default ManageTables;
