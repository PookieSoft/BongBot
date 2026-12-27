import esbuild from 'esbuild';

const isWatch = process.argv.includes('--watch');
const minify = process.argv.includes('--minify');

const buildOptions = {
    entryPoints: ['src/index.ts'],
    bundle: true,
    platform: 'node',
    target: 'esnext',
    format: 'esm',
    outdir: 'dist',
    // bun:sqlite is only loaded by @pookiesoft/bongbot-quote under Bun; BongBot runs on Node (node:sqlite)
    external: ['node:*', 'bun:sqlite'],
    banner: {
        js: 'import { createRequire } from "module"; import { fileURLToPath } from "url"; import { dirname } from "path"; const require = createRequire(import.meta.url); const __filename = fileURLToPath(import.meta.url); const __dirname = dirname(__filename);',
    },
    minify: true,
    sourcemap: true,
    keepNames: true,
    sourcesContent: true,
};

if (isWatch) {
    const ctx = await esbuild.context(buildOptions);
    await ctx.watch();
    console.log('Watching for changes...');
} else {
    await esbuild.build(buildOptions);
    console.log('Build complete!');
}
