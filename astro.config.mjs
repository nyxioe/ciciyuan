import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import satteriCallouts from './src/lib/satteri-callouts.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://nyxora.me',
  output: 'static',
  markdown: {
    processor: satteri({
      hastPlugins: [satteriCallouts()],
    }),
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
      defaultColor: false,
      wrap: true,
    },
  },
});
