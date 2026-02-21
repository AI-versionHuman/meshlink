import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../shared/types'

const api = {
  // ── Connection ──
  scanSerial: () => ipcRenderer.invoke(IPC.SCAN_SERIAL),
  connectSerial: (port: string, baudRate?: number) =>
    ipcRenderer.invoke(IPC.CONNECT_SERIAL, port, baudRate),
  connectTcp: (host: string, port: number) =>
    ipcRenderer.invoke(IPC.CONNECT_TCP, host, port),
  disconnect: () => ipcRenderer.invoke(IPC.DISCONNECT),
  getConnectionStatus: () => ipcRenderer.invoke(IPC.CONNECTION_STATUS),

  // ── Messaging ──
  sendMessage: (text: string, destination: number | 'broadcast', channel: number) =>
    ipcRenderer.invoke(IPC.SEND_MESSAGE, text, destination, channel),
  getMessages: (channel: number, limit: number) =>
    ipcRenderer.invoke(IPC.GET_MESSAGES, channel, limit),

  // ── Nodes ──
  getNodes: () => ipcRenderer.invoke(IPC.GET_NODES),

  // ── Channels ──
  getChannels: () => ipcRenderer.invoke(IPC.GET_CHANNELS),

  // ── Device control ──
  rebootDevice: () => ipcRenderer.invoke(IPC.REBOOT_DEVICE),
  traceRoute: (destination: number) => ipcRenderer.invoke('mesh:trace-route', destination),
  requestPosition: (destination: number) =>
    ipcRenderer.invoke('mesh:request-position', destination),

  // ── Event listeners ──
  onConnectionStatus: (callback: (status: string) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, status: string) => callback(status)
    ipcRenderer.on(IPC.CONNECTION_STATUS, handler)
    return () => ipcRenderer.removeListener(IPC.CONNECTION_STATUS, handler)
  },
  onMessage: (callback: (message: unknown) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, message: unknown) => callback(message)
    ipcRenderer.on(IPC.ON_MESSAGE, handler)
    return () => ipcRenderer.removeListener(IPC.ON_MESSAGE, handler)
  },
  onNodeUpdate: (callback: (node: unknown) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, node: unknown) => callback(node)
    ipcRenderer.on(IPC.ON_NODE_UPDATE, handler)
    return () => ipcRenderer.removeListener(IPC.ON_NODE_UPDATE, handler)
  },
  onNodeList: (callback: (data: unknown) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, data: unknown) => callback(data)
    ipcRenderer.on(IPC.ON_NODE_LIST, handler)
    return () => ipcRenderer.removeListener(IPC.ON_NODE_LIST, handler)
  },
  onTelemetry: (callback: (data: unknown) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, data: unknown) => callback(data)
    ipcRenderer.on('mesh:on-telemetry', handler)
    return () => ipcRenderer.removeListener('mesh:on-telemetry', handler)
  },
  onChannel: (callback: (data: unknown) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, data: unknown) => callback(data)
    ipcRenderer.on('mesh:on-channel', handler)
    return () => ipcRenderer.removeListener('mesh:on-channel', handler)
  }
}

export type MeshLinkAPI = typeof api

contextBridge.exposeInMainWorld('meshlink', api)
