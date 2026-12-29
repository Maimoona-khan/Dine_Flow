
import { useEffect, useState } from "react";
import socket from "../../socket/socket";

function SocketTest() {
  const [status, setStatus] = useState("Disconnected");

  useEffect(() => {
    socket.connect();

    const handleConnect = () => {
      setStatus("Connected");
      console.log("Socket connected:", socket.id);
    };

    const handleDisconnect = () => {
      setStatus("Disconnected");
    };

    const handleError = (error) => {
      setStatus("Connection Error");
      console.error("Socket error:", error.message);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleError);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleError);
      socket.disconnect();
    };
  }, []);

  return (
    <div style={{ padding: "20px" }}>
      <h2>Socket.IO Connection Test</h2>
      <p>Status: {status}</p>
    </div>
  );
}

export default SocketTest;
