
import { Suspense, useState } from "react";
import { Outlet } from "react-router-dom";

import Sidebar from "../components/common/Sidebar";
import Header from "../components/common/Header";
import PageLoader from "../components/common/PageLoader";

function AdminLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleMenuClick = () => {
    setIsSidebarOpen(true);
  };

  const handleCloseSidebar = () => {
    setIsSidebarOpen(false);
  };

  return (
    <div className="h-screen overflow-hidden bg-gray-50">

      {/* Sidebar */}
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={handleCloseSidebar}
      />

      {/* Main Content */}
      <div className="flex h-screen min-w-0 flex-col overflow-hidden lg:ml-64">

        {/* Header */}
        <div className="sticky top-0 z-30 shrink-0">
          <Header onMenuClick={handleMenuClick} />
        </div>

        {/* Page Content */}
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </main>

      </div>
    </div>
  );
}

export default AdminLayout;
