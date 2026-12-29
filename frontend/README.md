# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Data access

The frontend uses TanStack Query for server state. `src/main.jsx` provides the shared `QueryClient`, page data is loaded with `useQuery`, and API writes use `useMutation`. Requests go through `src/services/api.js`; the backend continues to expose the same REST API.

## Public customer website

Copy `.env.example` to `.env` and set `VITE_API_URL` and `VITE_RESTAURANT_SLUG`. Configure restaurant-specific public details in `src/website/config/restaurant.js`. The public website uses the existing DineFlow database and is isolated by the restaurant slug.

Public routes:

- `/` — homepage
- `/menu` — public menu
- `/cart` — persistent shopping cart
- `/checkout` — takeaway/delivery checkout
- `/order-confirmation` — confirmed order details
- `/track-order` — secure order tracking
- `/about` and `/contact` — restaurant information

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
