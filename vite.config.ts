import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { devvit } from '@devvit/start/vite';
import { bundleReport } from './tools/bundle-report';

export default defineConfig({
  plugins: [react(), tailwind(), devvit(), bundleReport()],
});
