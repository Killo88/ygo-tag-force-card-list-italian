import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// GitHub Pages serves the site from /<repo>/, so the base path is set at build
// time via BASE_PATH (see .github/workflows/deploy.yml). The relative default
// lets the built index.html open directly from disk.
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  base: process.env.BASE_PATH ?? './',
});