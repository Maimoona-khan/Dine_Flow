
import { io } from "socket.io-client";

const SOCKET_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3000";

const socket = io(SOCKET_URL, {
  autoConnect: false,
  auth: (callback) => {
    const token = ["admin", "kitchenHead", "staff", "customer"]
      .map((role) => {
        const key = `dineflow${role[0].toUpperCase()}${role.slice(1)}Token`;
        return localStorage.getItem(key) || sessionStorage.getItem(key);
      })
      .find(Boolean);

    callback({ token });
  },
});

export default socket;
