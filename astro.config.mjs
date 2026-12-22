import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import resumePreview from './scripts/resume-preview.mjs';

export default defineConfig({
  integrations: [react(), resumePreview()],
  output: 'static',
});
