import { FiRefreshCw } from "react-icons/fi";

function PageLoader() {
  return (
    <div
      className="flex min-h-[60vh] items-center justify-center text-sm text-gray-500"
      role="status"
      aria-live="polite"
    >
      <FiRefreshCw className="mr-2 animate-spin text-xl text-[#103D38]" />
      Loading page...
    </div>
  );
}

export default PageLoader;
