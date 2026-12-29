import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { getPublicRestaurant } from "../services/publicApi";
import { restaurantConfig } from "../config/restaurant";
import { RestaurantContext } from "./RestaurantContext";

export default function RestaurantProvider({ children }) {
  const restaurantQuery = useQuery({
    queryKey: ["public-restaurant", restaurantConfig.slug],
    queryFn: getPublicRestaurant,
  });
  const restaurant = useMemo(
    () => ({
      ...restaurantConfig,
      ...(restaurantQuery.data?.restaurant || {}),
    }),
    [restaurantQuery.data],
  );

  return (
    <RestaurantContext.Provider value={restaurant}>
      {children}
    </RestaurantContext.Provider>
  );
}
