import { apiRequest } from "../../services/api";
import { restaurantConfig } from "../config/restaurant";

const publicHeaders = restaurantConfig.slug
  ? { "X-Restaurant-Slug": restaurantConfig.slug }
  : {};

export const getPublicMenu = () =>
  apiRequest("/api/public/menu", { headers: publicHeaders });

export const getPublicRestaurant = () =>
  apiRequest("/api/public/restaurant", { headers: publicHeaders });

export const getPublicCategories = () =>
  apiRequest("/api/public/categories", { headers: publicHeaders });

export const createPublicOrder = (body) =>
  apiRequest("/api/public/orders", {
    method: "POST",
    headers: {
      ...publicHeaders,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

export const trackPublicOrder = (body) =>
  apiRequest("/api/public/orders/track", {
    method: "POST",
    headers: {
      ...publicHeaders,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
