export const getMenuItemBasePrice = (
  item,
  orderType = "dine-in",
  sizeName = "",
) => {
  const isTakeaway = orderType === "takeaway";

  if (item?.sizesEnabled) {
    const size = item.sizes?.find((option) => option.name === sizeName);
    if (!size) return 0;
    return Number(
      isTakeaway
        ? size.outsidePrice ?? size.price ?? 0
        : size.price ?? 0,
    );
  }

  return Number(
    isTakeaway
      ? item?.outsidePrice ?? item?.price ?? 0
      : item?.price ?? 0,
  );
};
