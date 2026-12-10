import { register } from 'node:module';

// Registered with `--import`, after `tsx`, so the hook compiles `.mdx` and passes everything else on to it.
register('./hooks.mjs', import.meta.url);
