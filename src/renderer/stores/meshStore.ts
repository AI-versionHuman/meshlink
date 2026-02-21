import { create } from 'zustand'
import type { AppView, ConnectionStatus, MeshNode, MeshMessage, MeshChannel } from '../../shared/types'

export interface TelemetryEntry {
  nodeNum: number
  timestamp: number
  batteryLevel?: number
  voltage?: number
  channelUtilization?: number
  airUtilTx?: number
  temperature?: number
  relativeHumidity?: number
  barometricPressure?: number
}

interface MeshState {
  // UI
  activeView: AppView
  setActiveView: (view: AppView) => void

  // Connection
  connectionStatus: ConnectionStatus
  setConnectionStatus: (status: ConnectionStatus) => void

  // Nodes
  nodes: Map<number, MeshNode>
  updateNode: (partial: Partial<MeshNode> & { id: number }) => void
  setNodes: (nodes: MeshNode[]) => void

  // Messages
  messages: MeshMessage[]
  addMessage: (message: MeshMessage) => void
  setMessages: (messages: MeshMessage[]) => void

  // Channels
  channels: MeshChannel[]
  activeChannel: number
  setChannels: (channels: MeshChannel[]) => void
  addOrUpdateChannel: (channel: MeshChannel) => void
  setActiveChannel: (index: number) => void

  // Telemetry
  telemetry: TelemetryEntry[]
  addTelemetry: (entry: TelemetryEntry) => void

  // My node
  myNodeNum: number | null
  setMyNodeNum: (num: number) => void
}

export const useMeshStore = create<MeshState>((set) => ({
  // UI
  activeView: 'chat',
  setActiveView: (view) => set({ activeView: view }),

  // Connection
  connectionStatus: 'disconnected',
  setConnectionStatus: (connectionStatus) => set({ connectionStatus }),

  // Nodes — merge partial updates instead of replacing
  nodes: new Map(),
  updateNode: (partial) =>
    set((state) => {
      const next = new Map(state.nodes)
      const existing = next.get(partial.id)
      if (existing) {
        const merged = { ...existing }
        for (const [key, value] of Object.entries(partial)) {
          if (value !== undefined) {
            ;(merged as Record<string, unknown>)[key] = value
          }
        }
        next.set(partial.id, merged)
      } else {
        const newNode: MeshNode = {
          id: partial.id,
          longName: partial.longName ?? `!${partial.id.toString(16)}`,
          shortName: partial.shortName ?? '??',
          isOnline: partial.isOnline ?? true,
          ...partial
        }
        next.set(partial.id, newNode)
      }
      return { nodes: next }
    }),
  setNodes: (nodes) =>
    set({
      nodes: new Map(nodes.map((n) => [n.id, n]))
    }),

  // Messages
  messages: [],
  addMessage: (message) =>
    set((state) => ({ messages: [...state.messages, message] })),
  setMessages: (messages) => set({ messages }),

  // Channels
  channels: [],
  activeChannel: 0,
  setChannels: (channels) => set({ channels }),
  addOrUpdateChannel: (channel) =>
    set((state) => {
      const next = [...state.channels]
      const idx = next.findIndex((c) => c.index === channel.index)
      if (idx >= 0) {
        next[idx] = channel
      } else {
        next.push(channel)
        next.sort((a, b) => a.index - b.index)
      }
      return { channels: next }
    }),
  setActiveChannel: (activeChannel) => set({ activeChannel }),

  // Telemetry — keep last 200 entries
  telemetry: [],
  addTelemetry: (entry) =>
    set((state) => {
      const next = [...state.telemetry, entry]
      return { telemetry: next.slice(-200) }
    }),

  // My node
  myNodeNum: null,
  setMyNodeNum: (myNodeNum) => set({ myNodeNum })
}))
