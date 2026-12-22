// Sculpts fighters into client/public/assets/sculpt-<college>-<m|f>.{bin,webp}: npm run sculpt [ccs-m ...]
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { mesh, write, type Chunk } from './mesh.ts';
const ALL = [
  'ccs-m', 'coe-m', 'csm-m', 'ceba-m', 'ced-m', 'cass-m', 'chs-m',
  'ccs-f', 'coe-f', 'csm-f', 'ceba-f', 'ced-f', 'cass-f', 'chs-f',
], args = process.argv.slice(2), model = async (n: string) => (await import(`./${n}.ts`)).default;

if (process.send) { // worker: take the next free part until none are left
  const [name] = args, m = await model(name);
  process.on('message', async (i: number) => { if (i < 0) process.exit(0); process.send!({ i, chunk: await mesh(m, (k) => k === i) }); });
  process.send({ i: -1 });
} else for (const name of args.length ? args : ALL) {
  const m = await model(name), chunks: Chunk[] = [], size = (i: number) => { const b = m.parts[i].s.b; return ((b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2])) / (m.parts[i].step ?? 1.6) ** 3; };
  const queue = m.parts.map((_: unknown, i: number) => i).sort((a: number, b: number) => size(b) - size(a)); // big ones first
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, () => new Promise<void>((done, fail) => {
    const w = fork(fileURLToPath(import.meta.url), [name], { serialization: 'advanced' });
    w.on('message', ({ i, chunk }: { i: number; chunk?: Chunk }) => { if (chunk) chunks[i] = chunk; w.send(queue.shift() ?? -1); });
    w.on('exit', (code) => (code ? fail(new Error(`worker stopped (${code})`)) : done()));
  })));
  await write(m, chunks, `client/public/assets/sculpt-${name}`);
}
