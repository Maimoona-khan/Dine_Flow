export const restaurantConfig = {
  name: import.meta.env.VITE_RESTAURANT_NAME || "DineFlow",
  slug: import.meta.env.VITE_RESTAURANT_SLUG || "",
  tagline: import.meta.env.VITE_RESTAURANT_TAGLINE || "Good food. Warm moments.",
  description:
    "Thoughtfully prepared dishes, welcoming hospitality, and flavors made for every occasion.",
  story:
    "DineFlow is built around the belief that a memorable meal should feel personal. We bring together fresh ingredients, thoughtful preparation, and warm hospitality for everyday lunches, celebrations, and everything between.",
  mission:
    "To serve food with care and create a welcoming place where every guest feels at home.",
  address: import.meta.env.VITE_RESTAURANT_ADDRESS || "",
  phone: import.meta.env.VITE_RESTAURANT_PHONE || "",
  email: import.meta.env.VITE_RESTAURANT_EMAIL || "",
  instagram: import.meta.env.VITE_RESTAURANT_INSTAGRAM_URL || "",
  facebook: import.meta.env.VITE_RESTAURANT_FACEBOOK_URL || "",
  whatsapp: import.meta.env.VITE_RESTAURANT_WHATSAPP_URL || "",
  openingHours: [
    { label: "Monday - Thursday", hours: "11:00 AM - 10:00 PM" },
    { label: "Friday - Saturday", hours: "11:00 AM - 11:00 PM" },
    { label: "Sunday", hours: "12:00 PM - 10:00 PM" },
  ],
  mapUrl: import.meta.env.VITE_RESTAURANT_MAP_URL || "",
};
