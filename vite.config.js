import { defineConfig } from "vite";

export default defineConfig({
  server: {
    watch: {
      // 编辑器和各种工具会临时写 .tmp / .tmpdir / 点文件，Windows 上
      // chokidar 去 watch 这些文件会 EBUSY 抛错，把 dev server 直接搞崩（进程退出）。
      ignored: [
        "**/.*", // 点文件（临时脚本等）不参与热更新，也避免被 watch 到 EBUSY
        "**/.*.tmpdir/**",
        "**/*.tmpdir/**",
        "**/*.tmp",
        "**/node_modules/**",
        "**/dist/**",
      ],
    },
  },
});
