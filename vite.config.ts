import { defineConfig, splitVendorChunkPlugin } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

// https://vitejs.dev/config/
export default defineConfig({
  server: {
    host: "0.0.0.0",
    port: 3100,
    proxy: {
      // 地图数据：需放在 /api 之前，优先匹配
      "/api/aliyun": {
        target: "https://geo.datav.aliyun.com",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api\/aliyun/, "")
      },
      // 业务接口 + 图片/视频文件统一走这里：后端 controller 不带 /api 前缀，
      // 故剥离 /api（/api/file/... -> /file/...）。端口保持 8090。
      "/api": {
        target: "http://127.0.0.1:8090",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api/, ""),
      },
    }
  },
  resolve: {
    alias: {
      "@": resolve(__dirname, "./src")
    }
  },
  plugins: [ react(), splitVendorChunkPlugin() ]
});