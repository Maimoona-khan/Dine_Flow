import Restaurant from "../models/Restaurant.js";

export default async function resolvePublicRestaurant(req, res, next) {
  try {
    const slug =
      req.params.slug ||
      req.query.restaurant ||
      req.headers["x-restaurant-slug"] ||
      process.env.PUBLIC_RESTAURANT_SLUG ||
      "legacy-dineflow-restaurant";

    const restaurant = await Restaurant.findOne({
      slug,
      isActive: true,
    }).select("_id name slug");

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found or inactive.",
      });
    }

    req.publicRestaurant = restaurant;
    req.restaurantId = restaurant._id;
    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to resolve restaurant.",
    });
  }
}
