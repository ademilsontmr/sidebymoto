import { defineConfig } from 'astro/config';
export default defineConfig({
  site: 'https://sidebymoto.com',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
});
