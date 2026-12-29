
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import {
  FiArrowLeft,
  FiPlus,
  FiUsers,
  FiSave,
  FiX,
  FiMove,
} from "react-icons/fi";
import Swal from "sweetalert2";
import { API_URL, apiRequest, authHeaders } from "../../services/api";

const API = `${API_URL}/api`;

const statusColors = {
  available: "bg-emerald-100 border-emerald-500 text-emerald-800",
  occupied: "bg-rose-100 border-rose-500 text-rose-800",
  reserved: "bg-amber-100 border-amber-500 text-amber-800",
  cleaning: "bg-sky-100 border-sky-500 text-sky-800",
};

const FloorLayout = () => {
  const { floorId } = useParams();
  const navigate = useNavigate();
  const canvasRef = useRef(null);
  const dragRef = useRef(null);

  const [savingId, setSavingId] = useState(null);
  const [draggingId, setDraggingId] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    tableNumber: "",
    capacity: 4,
    shape: "square",
  });

  const floorQuery = useQuery({
    queryKey: ["floor-layout", floorId],
    enabled: Boolean(floorId),
    queryFn: async () => {
      const [floorData, tableData] = await Promise.all([
        apiRequest(`${API}/floors/${floorId}`, { headers: authHeaders() }),
        apiRequest(`${API}/tables/floor/${floorId}`, {
          headers: authHeaders(),
        }),
      ]);
      return { floorData, tableData };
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
        queryClient.invalidateQueries({ queryKey: ["floor-layout"] }),
        queryClient.invalidateQueries({ queryKey: ["floor-tables"] }),
        queryClient.invalidateQueries({ queryKey: ["table-management"] }),
        queryClient.invalidateQueries({ queryKey: ["floors-management"] }),
      ]),
  });
  const floor = floorQuery.data?.floorData.floor || floorQuery.data?.floorData;
  const tables = floorQuery.data?.tableData.tables || [];
  const loading = floorQuery.isPending;
  const loadFloorData = () => floorQuery.refetch();

  useEffect(() => {
    if (floorQuery.error) {
      console.error("Floor loading error:", floorQuery.error);
      Swal.fire("Error", floorQuery.error.message, "error");
    }
  }, [floorQuery.error]);

  const addTable = async (e) => {
    e.preventDefault();

    try {
      await tableMutation.mutateAsync({
        endpoint: `${API}/tables`,
        options: {
          method: "POST",
          body: JSON.stringify({
            floor: floorId,
            tableNumber: form.tableNumber.trim(),
            capacity: Number(form.capacity),
            shape: form.shape,
            position: { x: 50, y: 50 },
          }),
        },
      });
      setForm({
        tableNumber: "",
        capacity: 4,
        shape: "square",
      });

      setShowModal(false);

      Swal.fire({
        icon: "success",
        title: "Table Added",
        text: "Your table has been added to the floor.",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire("Error", error.message, "error");
    }
  };

  const savePosition = async (tableId, x, y) => {
    try {
      setSavingId(tableId);

      await tableMutation.mutateAsync({
        endpoint: `${API}/tables/${tableId}/position`,
        options: {
          method: "PATCH",
          body: JSON.stringify({ x, y }),
        },
      });
    } catch (error) {
      Swal.fire("Error", error.message, "error");
      loadFloorData();
    } finally {
      setSavingId(null);
    }
  };

  const getPosition = (event) => {
    const rect = canvasRef.current.getBoundingClientRect();

    return {
      x: Math.max(0, Math.min(90, ((event.clientX - rect.left) / rect.width) * 100 - 5)),
      y: Math.max(0, Math.min(85, ((event.clientY - rect.top) / rect.height) * 100 - 5)),
    };
  };

  const handlePointerDown = (event, table) => {
    if (event.button !== 0) return;

    event.preventDefault();

    const position = getPosition(event);

    dragRef.current = {
      tableId: table._id,
      offsetX: position.x - table.position.x,
      offsetY: position.y - table.position.y,
    };

    setDraggingId(table._id);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event) => {
    if (!dragRef.current) return;

    const position = getPosition(event);
    const { tableId, offsetX, offsetY } = dragRef.current;

    const x = Math.max(0, Math.min(90, position.x - offsetX));
    const y = Math.max(0, Math.min(85, position.y - offsetY));

    queryClient.setQueryData(["floor-layout", floorId], (previous) =>
      previous
        ? {
            ...previous,
            tableData: {
              ...previous.tableData,
              tables: previous.tableData.tables.map((table) =>
                table._id === tableId
                  ? { ...table, position: { x, y } }
                  : table,
              ),
            },
          }
        : previous,
    );
  };

  const handlePointerUp = () => {
    if (!dragRef.current) return;

    const { tableId } = dragRef.current;
    const table = tables.find((item) => item._id === tableId);

    if (table) {
      savePosition(
        tableId,
        Math.round(table.position.x),
        Math.round(table.position.y)
      );
    }

    dragRef.current = null;
    setDraggingId(null);
  };

  const getShapeClass = (shape) => {
    if (shape === "round") return "rounded-full";
    if (shape === "rectangle") return "rounded-xl";
    return "rounded-lg";
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-gray-500">
        Loading floor layout...
      </div>
    );
  }

  return (
    <div className="space-y-3 p-4">
      {/* Header */}
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <button
            onClick={() => navigate("/floors")}
            className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-[#103D38]"
          >
            <FiArrowLeft /> Back to Floors
          </button>

          <h1 className="text-2xl font-bold text-gray-800">
            {floor?.name || "Floor Layout"}
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Arrange your restaurant tables by dragging them around.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#103D38] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#174F48]"
        >
          <FiPlus /> Add Table
        </button>
      </div>

      {/* Table Summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total Tables", value: tables.length },
          {
            label: "Available",
            value: tables.filter((t) => t.status === "available").length,
          },
          {
            label: "Occupied",
            value: tables.filter((t) => t.status === "occupied").length,
          },
          {
            label: "Reserved",
            value: tables.filter((t) => t.status === "reserved").length,
          },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-gray-200 bg-white p-4">
            <p className="text-sm text-gray-500">{item.label}</p>
            <p className="mt-1 text-2xl font-bold text-gray-800">{item.value}</p>
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-gray-200 bg-white p-4">
        {Object.entries(statusColors).map(([status, color]) => (
          <div key={status} className="flex items-center gap-2">
            <span className={`h-3 w-3 rounded-full border ${color}`} />
            <span className="text-xs font-medium capitalize text-gray-600">
              {status}
            </span>
          </div>
        ))}
        <span className="ml-auto flex items-center gap-1 text-xs text-gray-400">
          <FiMove /> Drag tables to arrange
        </span>
      </div>

      {/* Floor Canvas */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <div>
            <h2 className="font-semibold text-gray-800">Floor Plan</h2>
            <p className="text-xs text-gray-500">
              {tables.length} table(s) placed
            </p>
          </div>
          {savingId && (
            <span className="flex items-center gap-2 text-xs text-[#103D38]">
              <FiSave /> Saving position...
            </span>
          )}
        </div>

        <div
          ref={canvasRef}
          className="relative min-h-[600px] touch-none overflow-hidden bg-[#F8FAF9]"
          style={{
            backgroundImage:
              "linear-gradient(#e5e7eb 1px, transparent 1px), linear-gradient(90deg, #e5e7eb 1px, transparent 1px)",
            backgroundSize: "25px 25px",
          }}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          {tables.map((table) => (
            <button
              key={table._id}
              type="button"
              onPointerDown={(event) => handlePointerDown(event, table)}
              className={`absolute flex h-24 w-24 select-none flex-col items-center justify-center border-2 shadow-sm transition-shadow ${getShapeClass(
                table.shape
              )} ${statusColors[table.status] || statusColors.available} ${
                draggingId === table._id
                  ? "z-20 cursor-grabbing shadow-xl"
                  : "cursor-grab hover:shadow-md"
              }`}
              style={{
                left: `${table.position?.x ?? 5}%`,
                top: `${table.position?.y ?? 5}%`,
                touchAction: "none",
              }}
            >
              <span className="text-sm font-bold">
                {table.tableNumber}
              </span>
              <span className="mt-1 flex items-center gap-1 text-xs">
                <FiUsers size={12} /> {table.capacity}
              </span>
              <span className="mt-1 text-[10px] capitalize">
                {table.status}
              </span>
            </button>
          ))}

          {tables.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <div className="mb-3 rounded-2xl bg-white p-4 text-[#103D38] shadow-sm">
                <FiUsers size={30} />
              </div>
              <h3 className="font-semibold text-gray-700">No tables yet</h3>
              <p className="mt-1 text-sm text-gray-500">
                Add your first table to start designing this floor.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Add Table Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={addTable}
            className="w-full max-w-md space-y-5 rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-800">Add New Table</h2>
                <p className="text-sm text-gray-500">Set up a table for this floor.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <FiX size={20} />
              </button>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Table Number
              </label>
              <input
                required
                value={form.tableNumber}
                onChange={(e) =>
                  setForm({ ...form, tableNumber: e.target.value })
                }
                placeholder="e.g. T-01"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#103D38] focus:ring-2 focus:ring-[#103D38]/10"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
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
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#103D38] focus:ring-2 focus:ring-[#103D38]/10"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                Table Shape
              </label>
              <select
                value={form.shape}
                onChange={(e) =>
                  setForm({ ...form, shape: e.target.value })
                }
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-[#103D38] focus:ring-2 focus:ring-[#103D38]/10"
              >
                <option value="square">Square</option>
                <option value="round">Round</option>
                <option value="rectangle">Rectangle</option>
              </select>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="flex-1 rounded-xl border border-gray-300 px-4 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 rounded-xl bg-[#103D38] px-4 py-3 text-sm font-semibold text-white hover:bg-[#174F48]"
              >
                Add Table
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default FloorLayout;
