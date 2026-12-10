import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const backendUrl = String(env.BACKEND_URL || '').trim().replace(/\/+$/, '');
  const recaptchaSiteKey = String(env.RECAPTCHA_SITE_KEY || '').trim();

  return {
    envPrefix: ['BACKEND_', 'RECAPTCHA_'],
    define: {
      'import.meta.env.BACKEND_URL': JSON.stringify(backendUrl),
      'import.meta.env.RECAPTCHA_SITE_KEY': JSON.stringify(recaptchaSiteKey),
    },
    plugins: [react()],
    ...(backendUrl
      ? {
          server: {
            proxy: {
              '/api': {
                target: backendUrl,
                changeOrigin: true,
              },
              '/uploads': {
                target: backendUrl,
                changeOrigin: true,
              },
            },
          },
        }
      : {}),
  };
});
