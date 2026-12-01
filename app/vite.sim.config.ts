/* Demo mode (the Studio Simulator): the real app in a plain browser tab, talking to the demo backend
   (server/src/demo/main.ts) through this dev server. Everything the app asks goes to /api on the same
   origin and is passed on to the backend; scripts/sim.mjs starts both. */
import { defineConfig, mergeConfig } from 'vite';
import base from './vite.config.ts';

const port = Number(process.env.PORT) || 3568;
const apiPort = Number(process.env.SIM_API_PORT) || port + 1;

/* Vite reads VITE_* from the environment after loading this file: the app's client uses the same-origin
   /api, and VITE_SIM_SESSION (new each start) makes the tab drop what it saved last session. */
process.env.VITE_API_URL = '/api';
process.env.VITE_SIM_SESSION = String(Date.now());

export default mergeConfig(
  base,
  defineConfig({
    server: {
      port,
      strictPort: true,
      host: '127.0.0.1',
      proxy: {
        '/api': {
          target: `http://127.0.0.1:${apiPort}`,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
          /* the backend only lets the desktop app's origin in; this proxy is the only caller, so it
             forwards requests without one (as a same-machine tool would) */
          configure: (proxy) => {
            proxy.on('proxyReq', (req) => req.removeHeader('origin'));
          },
        },
      },
    },
  }),
);
