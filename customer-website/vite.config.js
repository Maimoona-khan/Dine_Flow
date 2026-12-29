import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

export default defineConfig(({ mode }) => {
  const root = fileURLToPath(new URL(".", import.meta.url));
  const env = loadEnv(mode, root, "");
  const apiTarget = env.VITE_API_PROXY_TARGET || "http://localhost:3000";
  const createApiProxy = (ws = false) => ({
    target: apiTarget,
    changeOrigin: true,
    ...(ws ? { ws: true } : {}),
    configure(proxy) {
      const setBackendAllowedOrigin = (proxyRequest) => {
        if (proxyRequest.getHeader("origin")) {
          proxyRequest.setHeader(
            "origin",
            env.VITE_API_PROXY_ORIGIN || "http://localhost:5173",
          );
        }
      };
      proxy.on("proxyReq", setBackendAllowedOrigin);
      proxy.on("proxyReqWs", setBackendAllowedOrigin);
    },
  });

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5174,
      proxy: {
        "/api": createApiProxy(),
        "/socket.io": createApiProxy(true),
      },
    },
  };
});
