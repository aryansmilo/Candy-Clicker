import { build } from "vite";
export default async function setup() {
  await build({
    configFile: false,
    publicDir: false,
    logLevel: "error",
    build: {
      lib: {
        entry: "e2e/fixtures.ts",
        formats: ["es"],
        fileName: () => "fixture.js",
      },
      outDir: "node_modules/.candy-test",
    },
  });
}
