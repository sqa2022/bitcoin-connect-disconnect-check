const path = require('node:path');
const esbuild = require('esbuild');
const label = process.argv[2];
if (!['before', 'after'].includes(label)) throw new Error('Use before or after');
esbuild.buildSync({
  entryPoints: [path.join(__dirname, 'fixture.ts')],
  outfile: path.join(__dirname, `${label}.js`),
  bundle: true,
  platform: 'browser',
  target: 'chrome120',
  // The component test never opens a connector or invokes Node-only SDK methods.
  external: ['crypto'],
  logLevel: 'error',
  tsconfig: path.join(__dirname, 'bitcoin-connect', 'tsconfig.json'),
  define: {'process.env.NODE_ENV': '"test"'},
});
