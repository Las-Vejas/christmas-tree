// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  output: 'server',
  // No Cloudflare KV sessions or Images: logins use better-auth, and there are no
  // Astro-processed images. Keeps the Worker free of extra bindings.
  adapter: cloudflare({ imageService: 'passthrough' }),
  session: false,
  vite: {
    plugins: [tailwindcss()],
  },
});
