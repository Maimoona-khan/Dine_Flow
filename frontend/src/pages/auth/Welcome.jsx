
import { Link } from "react-router-dom";

function Welcome() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8 text-center">

        <h1 className="text-3xl font-bold text-teal-900 mb-2">
          Welcome to DineFlow
        </h1>

        <p className="text-gray-500 mb-8">
          Restaurant Management System
        </p>

        <div className="space-y-4">

          <Link
            to="/login"
            className="block w-full bg-teal-900 text-white py-3 rounded-lg font-semibold hover:bg-teal-800 transition"
          >
            Login
          </Link>

          <Link
            to="/register"
            className="block w-full border border-teal-900 text-teal-900 py-3 rounded-lg font-semibold hover:bg-teal-50 transition"
          >
            Create New Account
          </Link>

        </div>

      </div>
    </div>
  );
}

export default Welcome;
