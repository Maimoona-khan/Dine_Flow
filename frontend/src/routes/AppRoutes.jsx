
import { lazy } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import AdminLogin from "../pages/auth/AdminLogin";
import {
  canAccessAction,
  getCurrentAccessUser,
  getFirstAllowedPath,
} from "../services/roleAccess";

// Authentication
const AdminRegister = lazy(() => import("../pages/auth/AdminRegister"));
const CreateAdmin = lazy(() => import("../pages/auth/CreateAdmin"));

// Dashboard
const AdminDashboard = lazy(() => import("../pages/dashboard/AdminDashboard"));

// Menu Management
const ManageMenu = lazy(() => import("../pages/menu/ManageMenu"));
const ManageCategories = lazy(
  () => import("../pages/menu/ManageCategories"),
);

// Floor & Table Management
const ManageTables = lazy(() => import("../pages/tables/ManageTables"));
const ManageFloors = lazy(() => import("../pages/floors/ManageFloors"));
const FloorLayout = lazy(() => import("../pages/floors/FloorLayout"));

// Orders
const ManageOrders = lazy(() => import("../pages/orders/ManageOrders"));
const ManageStaff = lazy(() => import("../pages/staff/ManageStaff"));
const WaiterNewOrder = lazy(
  () => import("../pages/waiterrs/WaiterNewOrder"),
);
const KitchenDisplay = lazy(
  () => import("../pages/kitchen/KitchenDisplay"),
);
const StaffLogin = lazy(() => import("../pages/waiterrs/StaffLogin"));
const KitchenHeadLayout = lazy(
  () => import("../layouts/KitchenHeadLayout"),
);

// Billing
const BillingDashboard = lazy(
  () => import("../pages/billing/BillingDashboard"),
);
const CashManagement = lazy(
  () => import("../pages/cash/CashManagement"),
);
const ExpenseManagement = lazy(
  () => import("../pages/expenses/ExpenseManagement"),
);
const ManageUsers = lazy(() => import("../pages/users/ManageUsers"));
const ManageRoles = lazy(() => import("../pages/users/ManageRoles"));

// Layout
const AdminLayout = lazy(() => import("../layouts/AdminLayout"));

// Admin Token
const getAuthToken = () => {
  return (
    localStorage.getItem("dineflowAdminToken") ||
    sessionStorage.getItem("dineflowAdminToken") ||
    localStorage.getItem("dineflowManagerToken") ||
    sessionStorage.getItem("dineflowManagerToken") ||
    localStorage.getItem("dineflowStaffToken") ||
    sessionStorage.getItem("dineflowStaffToken")
  );
};

// Staff Token
const getStaffToken = () => {
  return (
    localStorage.getItem("dineflowStaffToken") ||
    sessionStorage.getItem("dineflowStaffToken")
  );
};

const getKitchenHeadToken = () => {
  return (
    localStorage.getItem("dineflowKitchenHeadToken") ||
    sessionStorage.getItem("dineflowKitchenHeadToken")
  );
};

// Admin Protected Route
function ProtectedRoute({ children }) {
  return getAuthToken()
    ? children
    : <Navigate to="/login" replace />;
}

function PageAccessRoute({ page, action = "view", children }) {
  if (canAccessAction(page, action)) return children;
  return <Navigate to={getFirstAllowedPath() || "/no-access"} replace />;
}

function AdminOnlyRoute({ children }) {
  return getCurrentAccessUser()?.role === "admin"
    ? children
    : <Navigate to={getFirstAllowedPath() || "/no-access"} replace />;
}

// Order Page Access
function OrderAccessRoute({ children }) {
  return getAuthToken() || getStaffToken()
    ? children
    : <Navigate to="/login" replace />;
}

function KitchenHeadProtectedRoute({ children }) {
  return getKitchenHeadToken() && canAccessAction("kitchen", "view")
    ? children
    : <Navigate to={getKitchenHeadToken() ? "/no-access" : "/kitchen-head/login"} replace />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          getAuthToken()
            ? <Navigate to={getFirstAllowedPath() || "/no-access"} replace />
            : <Navigate to="/login" replace />
        }
      />

      <Route path="/login" element={<AdminLogin />} />

      <Route path="/register" element={<AdminRegister />} />

      <Route
        path="/kitchen-head/login"
        element={
          getKitchenHeadToken()
            ? <Navigate to="/kitchen-head/dashboard" replace />
            : <StaffLogin role="kitchen_head" />
        }
      />

      <Route
        path="/manager/login"
        element={
          getAuthToken()
            ? <Navigate to="/admin/dashboard" replace />
            : <StaffLogin role="manager" />
        }
      />

      <Route
        path="/waiter/login"
        element={
          getStaffToken()
            ? <Navigate to="/waiter/dashboard" replace />
            : <StaffLogin role="staff" />
        }
      />

      <Route
        path="/kitchen-head"
        element={
          <KitchenHeadProtectedRoute>
            <KitchenHeadLayout />
          </KitchenHeadProtectedRoute>
        }
      >

        <Route
          path="dashboard"
          element={<KitchenDisplay authRole="kitchenHead" />}
        />
      </Route>

      <Route
        path="/staff/login"
        element={<Navigate to="/waiter/login" replace />}
      />

      <Route
        path="/customer/login"
        element={<Navigate to="/login" replace />}
      />

      <Route
        path="/customer/register"
        element={<Navigate to="/login" replace />}
      />

      {/* Order Page - Inside Admin Layout */}
      <Route
        element={
          <OrderAccessRoute>
            <AdminLayout />
          </OrderAccessRoute>
        }
      >
        <Route path="/kitchen" element={
          <PageAccessRoute page="kitchen"><KitchenDisplay /></PageAccessRoute>
        } />

        <Route
          path="/waiter/new-order"
          element={
            <PageAccessRoute page="orders" action="add"><WaiterNewOrder /></PageAccessRoute>
          }
        />

        <Route
          path="/new-order"
          element={
            <PageAccessRoute page="orders" action="add"><WaiterNewOrder /></PageAccessRoute>
          }
        />
      </Route>

      {/* Admin Protected Pages */}
      <Route
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route
          path="/admin/dashboard"
          element={
            <PageAccessRoute page="dashboard">
              <AdminDashboard />
            </PageAccessRoute>
          }
        />

        <Route
          path="/admin/create"
          element={
            <AdminOnlyRoute>
              <CreateAdmin />
            </AdminOnlyRoute>
          }
        />

        <Route
          path="/dashboard"
          element={<Navigate to="/admin/dashboard" replace />}
        />

        <Route path="/orders" element={
          <PageAccessRoute page="orders"><ManageOrders /></PageAccessRoute>
        } />

        <Route path="/staff" element={
          <PageAccessRoute page="staff"><ManageStaff /></PageAccessRoute>
        } />

        <Route path="/menu" element={
          <PageAccessRoute page="menu"><ManageMenu /></PageAccessRoute>
        } />

        <Route path="/categories" element={
          <PageAccessRoute page="categories"><ManageCategories /></PageAccessRoute>
        } />

        <Route path="/floors" element={
          <PageAccessRoute page="floors"><ManageFloors /></PageAccessRoute>
        } />

        <Route
          path="/floors/:floorId/tables"
          element={
            <PageAccessRoute page="floors"><ManageTables /></PageAccessRoute>
          }
        />

        <Route
          path="/floors/:floorId"
          element={
            <PageAccessRoute page="floors"><FloorLayout /></PageAccessRoute>
          }
        />

        <Route path="/billing" element={
          <PageAccessRoute page="billing"><BillingDashboard /></PageAccessRoute>
        } />

        <Route path="/cash" element={
          <PageAccessRoute page="cash"><CashManagement /></PageAccessRoute>
        } />

        <Route path="/expenses" element={
          <PageAccessRoute page="expenses"><ExpenseManagement /></PageAccessRoute>
        } />

        <Route path="/users" element={
          <AdminOnlyRoute><ManageUsers /></AdminOnlyRoute>
        } />

        <Route path="/roles" element={
          <AdminOnlyRoute><ManageRoles /></AdminOnlyRoute>
        } />

        <Route
          path="/waiter/dashboard"
          element={<Navigate to="/admin/dashboard" replace />}
        />

        <Route
          path="/waiter/orders"
          element={<Navigate to="/orders" replace />}
        />
      </Route>

      {/* Unknown Routes */}
      <Route
        path="/no-access"
        element={
          <main className="p-8 text-center">
            <h1 className="text-xl font-semibold text-gray-800">No pages assigned</h1>
            <p className="mt-2 text-sm text-gray-500">
              Ask your administrator to assign page access to your role.
            </p>
          </main>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />

    </Routes>
  );
}

export default AppRoutes;
