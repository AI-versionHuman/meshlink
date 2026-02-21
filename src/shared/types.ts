// ── MeshLink Shared Types ──

export interface MeshNode {
  id: number
  longName: string
  shortName: string
  macAddr?: string
  hwModel?: string
  role?: string
  latitude?: number
  longitude?: number
  altitude?: number
  snr?: number
  rssi?: number
  hopsAway?: number
  batteryLevel?: number
  voltage?: number
  channelUtilization?: number
  airUtilTx?: number
  temperature?: number
  relativeHumidity?: number
  barometricPressure?: number
  lastHeard?: number
  isOnline: boolean
}

export interface MeshMessage {
  id: string
  from: number
  to: number
  channel: number
  text: string
  timestamp: number
  rxTime?: number
  hopStart?: number
  hopLimit?: number
  ack: boolean
  rxSnr?: number
  rxRssi?: number
}

export interface MeshChannel {
  index: number
  name: string
  role: number // 0=disabled, 1=primary, 2=secondary
  psk: Uint8Array | string
  uplinkEnabled: boolean
  downlinkEnabled: boolean
}

export interface DeviceConfig {
  region?: number
  modemPreset?: number
  hopLimit?: number
  txPower?: number
  positionBroadcastSecs?: number
  gpsEnabled?: boolean
  fixedPosition?: boolean
}

export type ConnectionType = 'serial' | 'tcp' | 'ble'

export interface ConnectionInfo {
  type: ConnectionType
  address: string // COM port, IP:port, or BLE address
  isConnected: boolean
  deviceName?: string
  myNodeNum?: number
}

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting'

export type AppView = 'chat' | 'nodes' | 'map' | 'channels' | 'settings' | 'telemetry'

// IPC channel names
export const IPC = {
  // Connection
  CONNECT_SERIAL: 'mesh:connect-serial',
  CONNECT_TCP: 'mesh:connect-tcp',
  CONNECT_BLE: 'mesh:connect-ble',
  DISCONNECT: 'mesh:disconnect',
  SCAN_SERIAL: 'mesh:scan-serial',
  SCAN_BLE: 'mesh:scan-ble',
  CONNECTION_STATUS: 'mesh:connection-status',

  // Messaging
  SEND_MESSAGE: 'mesh:send-message',
  ON_MESSAGE: 'mesh:on-message',

  // Node updates
  ON_NODE_UPDATE: 'mesh:on-node-update',
  ON_NODE_LIST: 'mesh:on-node-list',

  // Channels
  GET_CHANNELS: 'mesh:get-channels',
  SET_CHANNEL: 'mesh:set-channel',

  // Config
  GET_CONFIG: 'mesh:get-config',
  SET_CONFIG: 'mesh:set-config',
  EXPORT_CONFIG: 'mesh:export-config',
  IMPORT_CONFIG: 'mesh:import-config',
  REBOOT_DEVICE: 'mesh:reboot-device',

  // Database
  GET_MESSAGES: 'db:get-messages',
  GET_NODES: 'db:get-nodes',
} as const
