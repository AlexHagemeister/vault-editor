// Makes the two files in ../../server/codemirror/. They are two because Claude's plugin directory reads files up to 256 KB.
// view.js has the parts that everything else needs, as `CMView`, and codemirror.js takes them from there.
import { build } from 'esbuild'

const SHARED = { '@codemirror/state': 'state', '@codemirror/view': 'view' }
const fromView = {
  name: 'from-view',
  setup(b) {
    b.onResolve({ filter: /^@codemirror\/(state|view)$/ }, ({ path }) => ({ path, namespace: 'shared' }))
    b.onLoad({ filter: /./, namespace: 'shared' }, ({ path }) => ({ contents: `module.exports = CMView.${SHARED[path]}` }))
  },
}
const make = (entry, name, globalName, plugins = []) => build({
  entryPoints: [entry], outfile: `../../server/codemirror/${name}.js`, globalName, plugins,
  bundle: true, minify: true, lineLimit: 160, format: 'iife', target: ['safari16.4', 'chrome111'], legalComments: 'none', charset: 'utf8',
})
await make('view-entry.js', 'view', 'CMView')
await make('entry.js', 'codemirror', 'CM', [fromView])
