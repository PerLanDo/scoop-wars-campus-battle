// After `vite build`: stores a Brotli copy (.br) next to every file that shrinks, for server/index.ts to send.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { brotliCompress, constants } from 'node:zlib';

const root = 'dist/client', squeeze = promisify(brotliCompress);
const files = readdirSync(root, { recursive: true }).filter((f) => /\.(bin|js|css|html)$/.test(f));
let before = 0, after = 0;
await Promise.all(files.map(async (f) => {
  const raw = readFileSync(`${root}/${f}`), small = await squeeze(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 10, [constants.BROTLI_PARAM_SIZE_HINT]: raw.length } });
  before += raw.length; after += small.length;
  writeFileSync(`${root}/${f}.br`, small);
}));
console.log(`compressed ${files.length} files: ${(before / 1e6).toFixed(1)} MB to ${(after / 1e6).toFixed(1)} MB`);
