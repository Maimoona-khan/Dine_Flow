import { Link, useLocation } from "react-router-dom";
import { FiCheckCircle } from "react-icons/fi";

export default function OrderConfirmation() {
  const location = useLocation();
  const order = location.state?.order;
  const trackingToken = location.state?.trackingToken;

  if (!order) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 text-center sm:px-6 lg:px-8">
        <h1 className="font-serif text-4xl font-bold text-[#18312d]">No confirmation found</h1>
        <Link to="/menu" className="mt-7 inline-flex rounded-full bg-[#18312d] px-6 py-3.5 text-sm font-bold text-white">Browse Menu</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6 lg:px-8">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-green-700">
        <FiCheckCircle size={38} />
      </div>
      <p className="mt-6 text-xs font-bold uppercase tracking-[0.24em] text-[#ad7d43]">Order received</p>
      <h1 className="mt-3 font-serif text-4xl font-bold text-[#18312d]">Thank you, {order.customerName}!</h1>
      <div className="mt-8 rounded-[2rem] border border-[#18312d]/8 bg-white p-6 text-left">
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm text-[#60706d]">Order number</span>
          <strong className="break-all text-right text-[#18312d]">{order.orderNumber}</strong>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-[#18312d]/8 pt-4">
          <span className="text-sm text-[#60706d]">Total</span>
          <strong className="text-[#18312d]">PKR {Number(order.totalAmount).toLocaleString()}</strong>
        </div>
      </div>
      {trackingToken && (
        <p className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-800">
          Keep this page open or save the tracking token: <strong className="break-all">{trackingToken}</strong>
        </p>
      )}
      <Link
        to="/track-order"
        state={{ orderNumber: order.orderNumber, trackingToken }}
        className="mt-7 inline-flex rounded-full bg-[#18312d] px-6 py-3.5 text-sm font-bold text-white"
      >
        Track Order
      </Link>
    </div>
  );
}
