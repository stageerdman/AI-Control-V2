/* The embeddable prototype (media/prototype/ai-studio-prototype.html): the real app built with the
   recorded replay in front of it (embed/main.ts), as one script and one stylesheet with every asset
   inlined; scripts/embed/inline.mjs then folds both into the html. */
import { defineConfig, mergeConfig } from 'vite';
import base from './vite.config.ts';

/* Same client settings as the simulator: the app calls the same-origin /api (the replay answers it),
   and a fixed session id (the replay's storage starts empty on every load anyway). */
process.env.VITE_API_URL = '/api';
process.env.VITE_SIM_SESSION = 'embed';

export default mergeConfig(
  base,
  defineConfig({
    base: './',
    build: {
      outDir: 'embed/dist',
      emptyOutDir: true,
      assetsInlineLimit: Number.MAX_SAFE_INTEGER,
      cssCodeSplit: false,
      modulePreload: false,
      chunkSizeWarningLimit: 4096, // one file is the point
      rolldownOptions: {
        input: 'embed/index.html',
        output: { codeSplitting: false },
      },
    },
  }),
);
