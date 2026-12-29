import { basename, relative } from "node:path";
import { describeMarkdown } from "./src/catalogMetadata.ts";
import type { CategoryId } from "./src/content.ts";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const repositoryRoot = fileURLToPath(new URL("..", import.meta.url));

export default defineConfig({
  base: "/emiStack/",
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "catalog-summary",
      enforce: "pre",
      transform(content, id) {
        const [file, query] = id.split("?");
        if (!file.endsWith(".md") || !new URLSearchParams(query).has("summary"))
          return;
        const path = relative(repositoryRoot, file).replaceAll("\\", "/");
        const category = path.split("/")[0] as CategoryId;
        const summary = describeMarkdown(content, { category, path });
        const source = JSON.stringify(`./${basename(file)}?raw`);
        return `export default {
          ...${JSON.stringify(summary)},
          load: () => import(${source}).then(module => module.default)
        }`;
      },
    },
  ],
  server: {
    fs: { allow: [repositoryRoot] },
  },
});
