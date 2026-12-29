export const restaurantConfig = {
  name: "DineFlow",
  slug: import.meta.env.VITE_RESTAURANT_SLUG || "legacy-dineflow-restaurant",
  tagline: "Good food. Warm moments.",
  description:
    "Thoughtfully prepared dishes, welcoming hospitality, and flavors made for every occasion.",
  story:
    "DineFlow is built around the belief that a memorable meal should feel personal. We bring together fresh ingredients, thoughtful preparation, and warm hospitality for everyday lunches, celebrations, and everything between.",
  mission:
    "To serve food with care and create a welcoming place where every guest feels at home.",
  address: "",
  phone: "",
  email: "",
  openingHours: [
    { label: "Monday - Thursday", hours: "11:00 AM - 10:00 PM" },
    { label: "Friday - Saturday", hours: "11:00 AM - 11:00 PM" },
    { label: "Sunday", hours: "12:00 PM - 10:00 PM" },
  ],
  mapUrl: "",
};
