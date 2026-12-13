import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(() => ({
  server: {
    host: "::",
    port: 8080,
    // 앱 백엔드는 localhost 에서의 브라우저 호출(CORS)을 허용하지 않아 개발 서버가 대신 전달한다.
    proxy: {
      "/api": {
        target: "https://api.10to10.ai.kr",
        changeOrigin: true,
      },
      // 학원 채팅의 실시간 연결(Socket.IO)
      "/socket.io": {
        target: "https://api.10to10.ai.kr",
        changeOrigin: true,
        ws: true,
      },
    },
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
