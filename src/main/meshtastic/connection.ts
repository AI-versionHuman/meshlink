import { MeshDevice, Types } from '@meshtastic/core'
import { TransportNodeSerial } from '@meshtastic/transport-node-serial'
import { TransportHTTP } from '@meshtastic/transport-http'
import { SerialPort } from 'serialport'
import { BrowserWindow } from 'electron'
import { IPC } from '../../shared/types'
import type { ConnectionStatus, MeshNode, MeshMessage } from '../../shared/types'
import {
  RECONNECT_INTERVAL_MS,
  MAX_RECONNECT_ATTEMPTS,
  DEFAULT_BAUD_RATE,
  NODE_TIMEOUT_MS,
  NODE_OFFLINE_MS
} from '../../shared/constants'

export interface SerialPortInfo {
  path: string
  manufacturer?: string
  serialNumber?: string
  productId?: string
  vendorId?: string
}

export class ConnectionManager {
  private device: MeshDevice | null = null
  private transport: Types.Transport | null = null
  private status: ConnectionStatus = 'disconnected'
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private reconnectAttempts = 0
  private lastConnectionType: 'serial' | 'tcp' | null = null
  private lastConnectionArgs: unknown[] = []
  private myNodeNum: number | null = null

  // ── Port scanning ──

  async scanSerialPorts(): Promise<SerialPortInfo[]> {
    const ports = await SerialPort.list()
    // Filter for likely Meshtastic devices (common USB-serial chipsets)
    return ports.map((p) => ({
      path: p.path,
      manufacturer: p.manufacturer ?? undefined,
      serialNumber: p.serialNumber ?? undefined,
      productId: p.productId ?? undefined,
      vendorId: p.vendorId ?? undefined
    }))
  }

  // ── Connect via Serial ──

  async connectSerial(port: string, baudRate = DEFAULT_BAUD_RATE): Promise<void> {
    await this.disconnect()
    this.lastConnectionType = 'serial'
    this.lastConnectionArgs = [port, baudRate]
    this.setStatus('connecting')

    try {
      const transport = await TransportNodeSerial.create(port, baudRate)
      this.transport = transport
      this.device = new MeshDevice(transport)
      this.bindEvents()
      await this.device.configure()
    } catch (err) {
      console.error('[Connection] Serial connect failed:', err)
      this.setStatus('disconnected')
      throw err
    }
  }

  // ── Connect via TCP/HTTP ──

  async connectTcp(host: string, port: number): Promise<void> {
    await this.disconnect()
    this.lastConnectionType = 'tcp'
    this.lastConnectionArgs = [host, port]
    this.setStatus('connecting')

    try {
      const address = `${host}:${port}`
      const transport = await TransportHTTP.create(address, false)
      this.transport = transport
      this.device = new MeshDevice(transport)
      this.bindEvents()
      await this.device.configure()
    } catch (err) {
      console.error('[Connection] TCP connect failed:', err)
      this.setStatus('disconnected')
      throw err
    }
  }

  // ── Disconnect ──

  async disconnect(): Promise<void> {
    this.stopReconnect()
    if (this.device) {
      try {
        await this.device.disconnect()
      } catch {
        // Ignore disconnect errors
      }
      this.device = null
    }
    this.transport = null
    this.setStatus('disconnected')
  }

  // ── Send message ──

  async sendText(
    text: string,
    destination: number | 'broadcast' = 'broadcast',
    channel = 0
  ): Promise<number> {
    if (!this.device) throw new Error('Not connected')
    return this.device.sendText(text, destination, true, channel)
  }

  // ── Device control ──

  async reboot(): Promise<number> {
    if (!this.device) throw new Error('Not connected')
    return this.device.reboot(2000)
  }

  async getChannel(index: number): Promise<number> {
    if (!this.device) throw new Error('Not connected')
    return this.device.getChannel(index)
  }

  async traceRoute(destination: number): Promise<number> {
    if (!this.device) throw new Error('Not connected')
    return this.device.traceRoute(destination)
  }

  async requestPosition(destination: number): Promise<number> {
    if (!this.device) throw new Error('Not connected')
    return this.device.requestPosition(destination)
  }

  // ── Getters ──

  getStatus(): ConnectionStatus {
    return this.status
  }

  getMyNodeNum(): number | null {
    return this.myNodeNum
  }

  getDevice(): MeshDevice | null {
    return this.device
  }

  // ── Event binding ──

  private bindEvents(): void {
    if (!this.device) return

    // Device status changes
    this.device.events.onDeviceStatus.subscribe((status) => {
      console.log('[Connection] Device status:', Types.DeviceStatusEnum[status])

      switch (status) {
        case Types.DeviceStatusEnum.DeviceConnected:
        case Types.DeviceStatusEnum.DeviceConfiguring:
          this.setStatus('connecting')
          break
        case Types.DeviceStatusEnum.DeviceConfigured:
          this.setStatus('connected')
          this.reconnectAttempts = 0
          break
        case Types.DeviceStatusEnum.DeviceDisconnected:
          if (this.status === 'connected' || this.status === 'connecting') {
            this.attemptReconnect()
          } else {
            this.setStatus('disconnected')
          }
          break
        case Types.DeviceStatusEnum.DeviceReconnecting:
          this.setStatus('reconnecting')
          break
      }
    })

    // Own node info
    this.device.events.onMyNodeInfo.subscribe((info) => {
      console.log('[Connection] My node info:', info.myNodeNum)
      this.myNodeNum = info.myNodeNum
      this.broadcast(IPC.ON_NODE_LIST, { myNodeNum: info.myNodeNum })
    })

    // Node info updates
    this.device.events.onNodeInfoPacket.subscribe((nodeInfo) => {
      const node = this.mapNodeInfo(nodeInfo)
      this.broadcast(IPC.ON_NODE_UPDATE, node)
    })

    // Text messages
    this.device.events.onMessagePacket.subscribe((packet) => {
      const message: MeshMessage = {
        id: `${packet.id}`,
        from: packet.from,
        to: packet.to,
        channel: packet.channel,
        text: packet.data,
        timestamp: Date.now(),
        rxTime: packet.rxTime,
        ack: false
      }
      this.broadcast(IPC.ON_MESSAGE, message)
    })

    // Position updates
    this.device.events.onPositionPacket.subscribe((packet) => {
      const posUpdate = {
        nodeNum: packet.from,
        latitude: packet.data.latitudeI ? packet.data.latitudeI / 1e7 : undefined,
        longitude: packet.data.longitudeI ? packet.data.longitudeI / 1e7 : undefined,
        altitude: packet.data.altitude,
        time: packet.data.time
      }
      this.broadcast(IPC.ON_NODE_UPDATE, posUpdate)
    })

    // Telemetry
    this.device.events.onTelemetryPacket.subscribe((packet) => {
      const telemetry = {
        nodeNum: packet.from,
        telemetry: packet.data
      }
      this.broadcast('mesh:on-telemetry', telemetry)
    })

    // Channel updates
    this.device.events.onChannelPacket.subscribe((channel) => {
      this.broadcast('mesh:on-channel', channel)
    })

    // Config
    this.device.events.onConfigPacket.subscribe((config) => {
      this.broadcast('mesh:on-config', config)
    })
  }

  // ── Auto-reconnect ──

  private attemptReconnect(): void {
    if (this.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      console.log('[Connection] Max reconnect attempts reached')
      this.setStatus('disconnected')
      return
    }

    this.setStatus('reconnecting')
    this.reconnectAttempts++

    console.log(
      `[Connection] Reconnect attempt ${this.reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS}`
    )

    this.reconnectTimer = setTimeout(async () => {
      try {
        if (this.lastConnectionType === 'serial') {
          const [port, baudRate] = this.lastConnectionArgs as [string, number]
          const transport = await TransportNodeSerial.create(port, baudRate)
          this.transport = transport
          this.device = new MeshDevice(transport)
          this.bindEvents()
          await this.device.configure()
        } else if (this.lastConnectionType === 'tcp') {
          const [host, port] = this.lastConnectionArgs as [string, number]
          const transport = await TransportHTTP.create(`${host}:${port}`, false)
          this.transport = transport
          this.device = new MeshDevice(transport)
          this.bindEvents()
          await this.device.configure()
        }
      } catch (err) {
        console.error('[Connection] Reconnect failed:', err)
        this.attemptReconnect()
      }
    }, RECONNECT_INTERVAL_MS)
  }

  private stopReconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    this.reconnectAttempts = 0
  }

  // ── Helpers ──

  private setStatus(status: ConnectionStatus): void {
    this.status = status
    this.broadcast(IPC.CONNECTION_STATUS, status)
  }

  private broadcast(channel: string, data: unknown): void {
    const windows = BrowserWindow.getAllWindows()
    for (const win of windows) {
      if (!win.isDestroyed()) {
        win.webContents.send(channel, data)
      }
    }
  }

  private mapNodeInfo(nodeInfo: {
    num?: number
    user?: {
      longName?: string
      shortName?: string
      macaddr?: Uint8Array
      hwModel?: number
      role?: number
    }
    position?: {
      latitudeI?: number
      longitudeI?: number
      altitude?: number
    }
    snr?: number
    lastHeard?: number
    deviceMetrics?: {
      batteryLevel?: number
      voltage?: number
      channelUtilization?: number
      airUtilTx?: number
    }
    hopsAway?: number
  }): Partial<MeshNode> {
    const now = Date.now()
    const lastHeard = nodeInfo.lastHeard ? nodeInfo.lastHeard * 1000 : undefined
    let isOnline = true
    if (lastHeard) {
      const age = now - lastHeard
      if (age > NODE_OFFLINE_MS) isOnline = false
    }

    return {
      id: nodeInfo.num ?? 0,
      longName: nodeInfo.user?.longName ?? `!${(nodeInfo.num ?? 0).toString(16)}`,
      shortName: nodeInfo.user?.shortName ?? '??',
      hwModel: nodeInfo.user?.hwModel !== undefined ? String(nodeInfo.user.hwModel) : undefined,
      role: nodeInfo.user?.role !== undefined ? String(nodeInfo.user.role) : undefined,
      latitude: nodeInfo.position?.latitudeI
        ? nodeInfo.position.latitudeI / 1e7
        : undefined,
      longitude: nodeInfo.position?.longitudeI
        ? nodeInfo.position.longitudeI / 1e7
        : undefined,
      altitude: nodeInfo.position?.altitude,
      snr: nodeInfo.snr,
      hopsAway: nodeInfo.hopsAway,
      batteryLevel: nodeInfo.deviceMetrics?.batteryLevel,
      voltage: nodeInfo.deviceMetrics?.voltage,
      channelUtilization: nodeInfo.deviceMetrics?.channelUtilization,
      airUtilTx: nodeInfo.deviceMetrics?.airUtilTx,
      lastHeard,
      isOnline
    }
  }
}

// Singleton
export const connectionManager = new ConnectionManager()
