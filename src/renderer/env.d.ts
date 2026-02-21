/// <reference types="vite/client" />

import type { MeshLinkAPI } from '../preload/index'

declare global {
  interface Window {
    meshlink: MeshLinkAPI
  }
}
