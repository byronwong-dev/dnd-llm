import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: './',
  plugins: [
    tailwindcss(),
    react(),
  ],
  build: {
    chunkSizeWarningLimit: 1000,
    rolldownOptions: {
      output: {
        manualChunks: (id: string) => {
          if (id.includes('@mlc-ai/web-llm')) return 'webllm'
          if (id.includes('recharts') || id.includes('d3-') || id.includes('victory-')) return 'recharts'
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) return 'react'
        },
      },
    },
  },
})
