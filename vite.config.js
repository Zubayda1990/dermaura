import base44 from "@base44/vite-plugin"
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Manual chunk groups, expressed as a function because Vite 8 (Rolldown) only
// accepts a function for `manualChunks`; the previous object form throws at build.
const VENDOR_CHUNKS = [
  { name: 'react-vendor', deps: ['react', 'react-dom', 'react-router', 'react-router-dom'] },
  { name: 'recharts', deps: ['recharts'] },
  { name: 'framer-motion', deps: ['framer-motion'] },
  { name: 'pdf-libs', deps: ['jspdf', 'html2canvas'] },
];

function manualChunks(id) {
  if (!id.includes('node_modules')) return;
  for (const chunk of VENDOR_CHUNKS) {
    if (chunk.deps.some((dep) => id.includes(`/node_modules/${dep}/`))) {
      return chunk.name;
    }
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    base44({
      // Support for legacy code that imports the base44 SDK with @/integrations, @/entities, etc.
      // can be removed if the code has been updated to use the new SDK imports from @base44/sdk
      legacySDKImports: process.env.BASE44_LEGACY_SDK_IMPORTS === 'true',
      hmrNotifier: true,
      navigationNotifier: true,
      analyticsTracker: true,
      visualEditAgent: true
    }),
    react(),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks,
      },
    },
  },
});