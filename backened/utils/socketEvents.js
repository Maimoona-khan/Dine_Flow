export const emitKitchenOrderUpdate = (req, order) => {
  const eventOrder = {
    _id: order._id,
    orderNumber: order.orderNumber,
    orderStatus: order.orderStatus,
    createdAt: order.createdAt,
  };

  req.app
    .get("io")
    ?.to(`kitchen:${req.restaurantId}`)
    .emit("kitchen:order-updated", { order: eventOrder });

  req.app
    .get("io")
    ?.to(`order:${order._id}`)
    .emit("order:status-updated", { order: eventOrder });
};
