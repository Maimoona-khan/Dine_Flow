# DineFlow Customer Website

This is a standalone React/Vite customer website. It reuses the existing
backend's public API and MongoDB records; it does not include or modify the
admin frontend.

## Development

1. Start the existing backend on port `3000`.
2. Copy `.env.example` to `.env`. Set `VITE_RESTAURANT_SLUG` to the restaurant
   slug created during admin registration, or leave it blank and set
   `PUBLIC_RESTAURANT_SLUG` in the backend environment. Update the optional
   restaurant display and contact values, plus social profile URLs for
   Instagram, Facebook, and WhatsApp, to match the business.

The public menu includes all non-deleted items unless they are explicitly
marked out of stock. The category filter lists all active, non-deleted
categories; in-stock menu items remain visible even if assigned to an inactive
category.
3. Run `npm install`, then `npm run dev`.

The Vite development server listens on port `5174` and proxies `/api` requests
to the backend, avoiding local CORS changes. Set `VITE_API_PROXY_TARGET` if the
backend uses another local URL. Set `VITE_API_PROXY_ORIGIN` to an origin already
allowed by the backend if it differs from `http://localhost:5173`.

For production, set `VITE_API_URL` to the public backend origin and configure
the backend's existing `FRONTEND_URL`/CORS allowlist to include the deployed
customer-site origin.

## Available customer routes

- `/` Home
- `/about` About
- `/menu` Available menu items, category filters, search, details, sizes, add-ons
- `/cart` Cart
- `/checkout` Takeaway/delivery order submission
- `/track-order` Order tracking
- `/contact` Restaurant contact details

The public API currently has no customer-review endpoint. Add verified
testimonials when genuine review content is available; the site does not
display fabricated customer endorsements.
