import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// Changes whenever any art file does, so browsers can keep art forever and still get updates.
const art = 'client/public/assets', version = createHash('sha1');
for (const f of readdirSync(art).sort()) version.update(f).update(readFileSync(`${art}/${f}`));

export default defineConfig({
  root: 'client',
  define: {
    __ART__: JSON.stringify(version.digest('hex').slice(0, 10)),
    __CARDS__: JSON.stringify(readdirSync(art).flatMap((f) => /^card-(\w+-[mf])\.webp$/.exec(f)?.[1] ?? [])),
  },
  build: { outDir: '../dist/client', emptyOutDir: true, chunkSizeWarningLimit: 900 },
  server: {
    host: true,
    proxy: { '/socket.io': { target: 'http://localhost:3000', ws: true } },
  },
});
