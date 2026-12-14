// Module hooks so tests can import app code the way Next bundles it: `@/x` means src/x, and
// extensionless relative imports inside src/ get `.js`,
// and `next/server` resolves as it does in the bundler. Loaded by register.mjs.
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SRC = new URL('../../src/', import.meta.url);

function withExtension(url) {
    const path = fileURLToPath(url);
    if (existsSync(path) && !existsSync(`${path}/`)) return url;
    for (const ext of ['.js', '.jsx', '/index.js']) {
        if (existsSync(path + ext)) return pathToFileURL(path + ext).href;
    }
    return url;
}

export async function resolve(specifier, context, next) {
    // next has no exports map, so Node needs the file name; Next's own bundler doesn't.
    if (specifier === 'next/server' || specifier === 'next/headers') {
        return next(`${specifier}.js`, context);
    }
    if (specifier.startsWith('@/')) {
        return next(withExtension(new URL(specifier.slice(2), SRC).href), context);
    }
    if (specifier.startsWith('.') && context.parentURL?.startsWith(SRC.href)) {
        return next(withExtension(new URL(specifier, context.parentURL).href), context);
    }
    return next(specifier, context);
}
