// Bundles the *.test.ts files with esbuild and runs them with `node --test`.
import esbuild from 'esbuild';
import { spawnSync } from 'node:child_process';
import { globSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// `node --test` skips files in node_modules.
const outdir = mkdtempSync(join(tmpdir(), 'wiki-with-src-test-'));
const entryPoints = globSync('src/**/*.test.ts');
await esbuild.build({
	entryPoints,
	bundle: true,
	outdir,
	outbase: 'src',
	platform: 'node',
	format: 'esm',
	outExtension: { '.js': '.mjs' },
	external: ['obsidian'],
	logLevel: 'warning',
});
const files = entryPoints.map((file) =>
	file.replace(/^src/, outdir).replace(/\.ts$/, '.mjs'),
);
const { status } = spawnSync(process.execPath, ['--test', ...files], {
	stdio: 'inherit',
});
rmSync(outdir, { recursive: true, force: true });
process.exit(status ?? 1);
