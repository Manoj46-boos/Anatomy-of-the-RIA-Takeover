/**
 * render-full.mjs — the entire film. Same pipeline as render-clip.mjs
 * with every scene group included.
 */
process.argv.push('--cut', 'full');
await import('./render-clip.mjs');
