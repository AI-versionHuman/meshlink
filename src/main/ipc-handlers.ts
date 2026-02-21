import { ipcMain } from 'electron'
import { IPC } from '../shared/types'
import { connectionManager } from './meshtastic/connection'

export function registerIpcHandlers(): void {
  // ── Connection ──

  ipcMain.handle(IPC.SCAN_SERIAL, async () => {
    try {
      const ports = await connectionManager.scanSerialPorts()
      return { success: true, data: ports }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle(IPC.CONNECT_SERIAL, async (_event, port: string, baudRate?: number) => {
    try {
      await connectionManager.connectSerial(port, baudRate)
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle(IPC.CONNECT_TCP, async (_event, host: string, port: number) => {
    try {
      await connectionManager.connectTcp(host, port)
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle(IPC.DISCONNECT, async () => {
    try {
      await connectionManager.disconnect()
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  ipcMain.handle(IPC.CONNECTION_STATUS, async () => {
    return connectionManager.getStatus()
  })

  // ── Messaging ──

  ipcMain.handle(
    IPC.SEND_MESSAGE,
    async (_event, text: string, destination: number | 'broadcast', channel: number) => {
      try {
        const id = await connectionManager.sendText(text, destination, channel)
        return { success: true, id }
      } catch (err) {
        return { success: false, error: String(err) }
      }
    }
  )

  // ── Device control ──

  ipcMain.handle(IPC.REBOOT_DEVICE, async () => {
    try {
      await connectionManager.reboot()
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  // ── Channels ──

  ipcMain.handle(IPC.GET_CHANNELS, async () => {
    try {
      const device = connectionManager.getDevice()
      if (!device) return { success: false, error: 'Not connected' }
      for (let i = 0; i < 8; i++) {
        await device.getChannel(i)
      }
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  // ── Node queries ──

  ipcMain.handle(IPC.GET_NODES, async () => {
    return { success: true, data: [] }
  })

  ipcMain.handle(IPC.GET_MESSAGES, async () => {
    return { success: true, data: [] }
  })

  // ── Trace route ──

  ipcMain.handle('mesh:trace-route', async (_event, destination: number) => {
    try {
      await connectionManager.traceRoute(destination)
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })

  // ── Request position ──

  ipcMain.handle('mesh:request-position', async (_event, destination: number) => {
    try {
      await connectionManager.requestPosition(destination)
      return { success: true }
    } catch (err) {
      return { success: false, error: String(err) }
    }
  })
}
