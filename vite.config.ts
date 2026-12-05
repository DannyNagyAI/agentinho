import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Statisk sajt: relativa sökvägar gör att bygget fungerar på valfri host/undermapp.
export default defineConfig({
  base: './',
  plugins: [react()],
  // Blockly är stort men laddas bara på spelsidan (lazy).
  build: { chunkSizeWarningLimit: 800 },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
