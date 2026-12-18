import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const publicImagesDir = path.join(rootDir, 'public', 'assets', 'images');
const outDir = path.join(rootDir, 'dist-portable');
const outFile = path.join(outDir, 'NMF-DKII-ETO-Simulator.html');

const MIME_TYPES = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
};

function collectImages(dir, baseDir = dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const map = {};
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      Object.assign(map, collectImages(fullPath, baseDir));
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      const mime = MIME_TYPES[ext];
      if (!mime) continue;
      const rel = path.relative(baseDir, fullPath).split(path.sep).join('/');
      const key = `assets/images/${rel}`;
      const b64 = fs.readFileSync(fullPath).toString('base64');
      map[key] = `data:${mime};base64,${b64}`;
    }
  }
  return map;
}

async function main() {
  console.log('Building portable IIFE bundle with Vite...');

  const result = await build({
    root: rootDir,
    configFile: false,
    publicDir: false,
    logLevel: 'warn',
    define: {
      'process.env.NODE_ENV': JSON.stringify('production'),
    },
    build: {
      write: false,
      sourcemap: false,
      minify: 'esbuild',
      cssCodeSplit: false,
      lib: {
        entry: path.join(rootDir, 'src', 'main.ts'),
        name: 'NmfSimulator',
        formats: ['iife'],
        fileName: () => 'bundle.js',
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
  });

  const outputs = Array.isArray(result) ? result : [result];
  let jsCode = '';
  let cssCode = '';

  for (const out of outputs) {
    if (!('output' in out)) continue;
    for (const chunk of out.output) {
      if (chunk.type === 'chunk') {
        jsCode += chunk.code;
      } else if (chunk.type === 'asset' && chunk.fileName.endsWith('.css')) {
        cssCode += typeof chunk.source === 'string' ? chunk.source : Buffer.from(chunk.source).toString('utf8');
      }
    }
  }

  if (!jsCode) {
    throw new Error('Failed to produce JS bundle from Vite build.');
  }

  console.log('Embedding local image assets...');
  const assetMap = collectImages(publicImagesDir);
  const assetCount = Object.keys(assetMap).length;

  let html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');

  // Replace static asset URLs in index.html directly
  html = html.replace(/(src|href)="(\.?\/?assets\/images\/[^"]+)"/g, (match, attr, rawPath) => {
    const normalized = rawPath.replace(/^\.?\//, '');
    const dataUri = assetMap[normalized];
    return dataUri ? `${attr}="${dataUri}"` : match;
  });

  // Remove Vite module entry script
  html = html.replace(/<script\s+type="module"\s+src="\/src\/main\.ts"><\/script>/, '');

  // Inline CSS into <head>
  const safeCss = cssCode.replace(/<\/style/gi, '<\\/style');
  html = html.replace('</head>', () => `  <style>\n${safeCss}\n  </style>\n</head>`);

  // Build runtime asset resolver shim for dynamic JS image assignments & innerHTML templates
  const safeAssetJson = JSON.stringify(assetMap).replace(/<\/script/gi, '<\\/script');
  const assetShim = `
(function(){
  var A = ${safeAssetJson};
  function resolve(v) {
    if (typeof v !== 'string') return v;
    var k = v.replace(/^\\.?\\//, '');
    return Object.prototype.hasOwnProperty.call(A, k) ? A[k] : v;
  }
  var srcDesc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  if (srcDesc && srcDesc.set) {
    Object.defineProperty(HTMLImageElement.prototype, 'src', {
      configurable: true,
      enumerable: true,
      get: function() { return srcDesc.get.call(this); },
      set: function(v) { return srcDesc.set.call(this, resolve(v)); }
    });
  }
  var origSetAttr = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function(name, value) {
    if (this.tagName === 'IMG' && String(name).toLowerCase() === 'src') {
      return origSetAttr.call(this, name, resolve(value));
    }
    return origSetAttr.call(this, name, value);
  };
  function fixImgs(root) {
    if (!root || !root.querySelectorAll) return;
    var imgs = root.tagName === 'IMG' ? [root] : root.querySelectorAll('img[src]');
    for (var i = 0; i < imgs.length; i++) {
      var raw = imgs[i].getAttribute('src');
      var r = resolve(raw);
      if (r !== raw) origSetAttr.call(imgs[i], 'src', r);
    }
  }
  var mo = new MutationObserver(function(muts) {
    for (var i = 0; i < muts.length; i++) {
      var m = muts[i];
      if (m.type === 'attributes' && m.target && m.target.tagName === 'IMG') {
        fixImgs(m.target);
      } else if (m.addedNodes) {
        for (var j = 0; j < m.addedNodes.length; j++) {
          fixImgs(m.addedNodes[j]);
        }
      }
    }
  });
  mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
})();
`;

  const safeJs = jsCode.replace(/<\/script/gi, '<\\/script');
  html = html.replace(
    '</body>',
    () => `  <script>\n${assetShim}\n  </script>\n  <script>\n${safeJs}\n  </script>\n</body>`
  );

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outFile, html, 'utf8');

  const sizeMb = (fs.statSync(outFile).size / (1024 * 1024)).toFixed(2);
  console.log(`Created ${path.relative(rootDir, outFile)} (${sizeMb} MB, ${assetCount} embedded images).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
