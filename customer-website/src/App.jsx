import { Route, Routes } from "react-router-dom";
import PublicLayout from "./website/layouts/PublicLayout";
import Home from "./website/pages/Home";
import About from "./website/pages/About";
import Menu from "./website/pages/Menu";
import Contact from "./website/pages/Contact";
import Cart from "./website/pages/Cart";
import Checkout from "./website/pages/Checkout";
import OrderTracking from "./website/pages/OrderTracking";
import OrderConfirmation from "./website/pages/OrderConfirmation";

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="menu" element={<Menu />} />
        <Route path="contact" element={<Contact />} />
        <Route path="cart" element={<Cart />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="track-order" element={<OrderTracking />} />
        <Route path="order-confirmation" element={<OrderConfirmation />} />
        <Route path="*" element={<Home />} />
      </Route>
    </Routes>
  );
}
