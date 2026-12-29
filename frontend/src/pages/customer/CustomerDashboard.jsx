
import { useNavigate } from "react-router-dom";

const CustomerDashboard = () => {
  const navigate = useNavigate();

  const customer = JSON.parse(
    localStorage.getItem("dineflowCustomer") || "{}"
  );

  const handleLogout = () => {
    localStorage.removeItem("dineflowCustomerToken");
    localStorage.removeItem("dineflowCustomer");
    navigate("/customer/login");
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-teal-900 text-white px-6 py-5 flex justify-between items-center">
        <h1 className="text-xl font-bold">DineFlow</h1>

        <button
          onClick={handleLogout}
          className="bg-white text-teal-900 px-4 py-2 rounded-lg hover:bg-gray-100"
        >
          Logout
        </button>
      </header>

      <main className="max-w-6xl mx-auto p-6">
        <div className="bg-white rounded-xl shadow-sm p-8">
          <h2 className="text-2xl font-bold text-gray-800">
            Welcome, {customer.name || "Customer"}!
          </h2>

          <p className="text-gray-500 mt-2">
            Welcome to your DineFlow customer dashboard.
          </p>
        </div>
      </main>
    </div>
  );
};

export default CustomerDashboard;
