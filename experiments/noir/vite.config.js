import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import { readShows } from "./server/airtable.js";

// Only the public concert details enter Vite's client graph. The Airtable
// token stays in the same server environment used by the Elm site.
export default defineConfig(({ mode }) => {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const { AIRTABLE_JAZZ_TOKEN } = loadEnv(mode, root, "AIRTABLE_JAZZ_TOKEN");
  return {
    plugins: [{
      name: "noir-shows",
      resolveId(id) {
        if (id === "virtual:shows") return "\0virtual:shows";
      },
      async load(id) {
        if (id !== "\0virtual:shows") return;
        if (!AIRTABLE_JAZZ_TOKEN) this.warn("No AIRTABLE_JAZZ_TOKEN. Upcoming shows will be hidden.");
        const shows = await readShows(AIRTABLE_JAZZ_TOKEN).catch((error) => {
          this.warn(`Upcoming shows unavailable: ${error.message}`);
          return [];
        });
        return `export default ${JSON.stringify(shows)};`;
      },
    }],
  };
});
