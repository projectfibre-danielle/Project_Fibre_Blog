import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildDynamicSitemapXml(postsJsonPath: string): string | null {
  if (!fs.existsSync(postsJsonPath)) return null;
  try {
    const raw = JSON.parse(fs.readFileSync(postsJsonPath, 'utf8'));
    const postsList: Record<string, unknown>[] = Array.isArray(raw)
      ? raw
      : raw && typeof raw === 'object' && Array.isArray(raw.posts)
      ? raw.posts
      : [];

    const origin = 'https://blog.projectfibre.com';
    const entries: string[] = [
      `  <url>\n    <loc>${origin}/</loc>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>`,
      `  <url>\n    <loc>${origin}/#/resources</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
    ];

    for (const post of postsList) {
      const slug = typeof post?.slug === 'string' ? post.slug.trim() : '';
      if (!slug) continue;
      const rawDate =
        (typeof post.updatedDate === 'string' && post.updatedDate.trim()) ||
        (typeof post.updatedAt === 'string' && post.updatedAt.trim()) ||
        (typeof post.publishedDate === 'string' && post.publishedDate.trim()) ||
        (typeof post.createdAt === 'string' && post.createdAt.trim()) ||
        (typeof post.date === 'string' && post.date.trim()) ||
        '';
      const lastmodTag = rawDate
        ? `\n    <lastmod>${escapeXml(rawDate)}</lastmod>`
        : '';
      const loc = `${origin}/#/post/${encodeURIComponent(slug)}`;
      entries.push(
        `  <url>\n    <loc>${escapeXml(loc)}</loc>${lastmodTag}\n    <changefreq>monthly</changefreq>\n    <priority>0.9</priority>\n  </url>`
      );
    }

    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`;
  } catch {
    return null;
  }
}

export default defineConfig(() => {
  return {
    base: '/',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/, generates dist/404.html for SPA routes,
      // and writes a fresh dist/sitemap.xml from src/data/posts.json.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
          const indexHtml = path.resolve(distDir, 'index.html');
          const notFoundHtml = path.resolve(distDir, '404.html');
          if (fs.existsSync(indexHtml)) {
            fs.copyFileSync(indexHtml, notFoundHtml);
          }
          const postsJsonPath = path.resolve(__dirname, 'src/data/posts.json');
          const dynamicSitemap = buildDynamicSitemapXml(postsJsonPath);
          if (dynamicSitemap && fs.existsSync(distDir)) {
            fs.writeFileSync(
              path.resolve(distDir, 'sitemap.xml'),
              dynamicSitemap,
              'utf8'
            );
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
