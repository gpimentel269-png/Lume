import type { NextConfig } from "next";

/**
 * O LUME é publicado como site 100% estático no GitHub Pages.
 *
 * - `output: "export"` gera o HTML/JS/CSS prontos em `out/` (sem servidor Node).
 * - `NEXT_PUBLIC_BASE_PATH` é definido no CI (ex.: "/Lume") para que os assets
 *   funcionem em https://<usuario>.github.io/<repositorio>/.
 * - Em desenvolvimento local (npm run dev) sem a variável, o basePath fica vazio.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  ...(basePath ? { basePath } : {}),
};

export default nextConfig;
