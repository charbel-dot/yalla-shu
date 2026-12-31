import { readFileSync } from 'node:fs';
import preact from '@preact/preset-vite';
import { type Plugin, defineConfig } from 'vite';

/** Styles travel inside the page, so the first response alone can paint. */
const inlineCss: Plugin = {
  name: 'inline-css',
  enforce: 'post',
  apply: 'build',
  generateBundle(_, bundle) {
    const html = bundle['index.html'];
    if (html?.type !== 'asset') return;
    for (const [file, css] of Object.entries(bundle)) {
      if (css.type !== 'asset' || !file.endsWith('.css')) continue;
      const link = new RegExp(`<link rel="stylesheet"[^>]*${file.replace(/[.]/g, '\\.')}[^>]*>`);
      if (!link.test(String(html.source))) this.error(`no stylesheet link found for ${file}`);
      html.source = String(html.source).replace(link, () => `<style>${css.source}</style>`);
      delete bundle[file];
    }
  },
};

/** Keeps search engines out only while the menu still has sample restaurants. */
const indexWhenReal: Plugin = {
  name: 'index-when-real',
  transformIndexHtml(html) {
    const { restaurants } = JSON.parse(readFileSync('src/menu.json', 'utf8')) as { restaurants: Record<string, { sample: boolean }> };
    if (Object.values(restaurants).some((r) => r.sample)) return html;
    return html.replace(/\s*<!-- The build removes this line[^>]*>\s*<meta name="robots"[^>]*>/, '');
  },
};

export default defineConfig({
  plugins: [preact(), indexWhenReal, inlineCss],
  build: { target: 'es2022' },
  server: { proxy: { '/api': 'http://localhost:8787' } },
});
