import { Suspense } from "react";
import AppRoutes from "./routes/AppRoutes";
import PageLoader from "./components/common/PageLoader";
// import SocketTest from "./components/common/SocketTest";

const App = () => {
  return (
    <Suspense fallback={<PageLoader />}>
      <AppRoutes />
    </Suspense>
  );
};

export default App;
