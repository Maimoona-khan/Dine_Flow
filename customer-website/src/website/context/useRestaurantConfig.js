import { useContext } from "react";
import { RestaurantContext } from "./RestaurantContext";

export function useRestaurantConfig() {
  return useContext(RestaurantContext);
}
