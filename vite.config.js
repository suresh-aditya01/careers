import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const backendUrl = String(env.BACKEND_URL || '').trim().replace(/\/+$/, '');
  const recaptchaSiteKey = String(env.RECAPTCHA_SITE_KEY || '').trim();

  const allowedHosts = [
    'careers.adityauniversity.in',
    'www.careers.adityauniversity.in',
    'localhost',
    '127.0.0.1',
  ];

  return {
    envPrefix: ['BACKEND_', 'RECAPTCHA_'],
    define: {
      'import.meta.env.BACKEND_URL': JSON.stringify(backendUrl),
      'import.meta.env.RECAPTCHA_SITE_KEY': JSON.stringify(recaptchaSiteKey),
    },
    plugins: [react()],
    server: {
      host: '0.0.0.0',
      port: 2003,
      allowedHosts,
      ...(backendUrl
        ? {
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
          }
        : {}),
    },
    preview: {
      host: '0.0.0.0',
      port: 2003,
      allowedHosts,
    },
  };
});
