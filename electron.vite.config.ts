import { resolve } from 'path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin({
      exclude: [] // externalize ALL deps (default behavior, but be explicit)
    })],
    build: {
      outDir: 'out/main',
      rollupOptions: {
        input: {
          index: resolve(__dirname, 'src/main/index.ts')
        },
        external: [
          'serialport',
          '@serialport/bindings-cpp',
          '@serialport/bindings-interface',
          '@serialport/parser-byte-length',
          '@serialport/parser-cctalk',
          '@serialport/parser-delimiter',
          '@serialport/parser-inter-byte-timeout',
          '@serialport/parser-packet-length',
          '@serialport/parser-readline',
          '@serialport/parser-ready',
          '@serialport/parser-regex',
          '@serialport/parser-slip-encoder',
          '@serialport/parser-spacepacket',
          '@serialport/stream',
          'node-gyp-build'
        ]
      }
    }
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      outDir: 'out/preload',
      rollupOptions: {
        input: {
          index: resolve(__dirname, 'src/preload/index.ts')
        }
      }
    }
  },
  renderer: {
    plugins: [react(), tailwindcss()],
    root: resolve(__dirname, 'src/renderer'),
    build: {
      outDir: resolve(__dirname, 'out/renderer'),
      rollupOptions: {
        input: {
          index: resolve(__dirname, 'src/renderer/index.html')
        }
      }
    },
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src/renderer'),
        '@shared': resolve(__dirname, 'src/shared')
      }
    }
  }
})
