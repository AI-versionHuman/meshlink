import { useEffect } from 'react'
import { useMeshStore } from '../stores/meshStore'
import type { ConnectionStatus, MeshMessage, MeshNode, MeshChannel } from '../../shared/types'
import type { TelemetryEntry } from '../stores/meshStore'

export function useMeshEvents() {
  const setConnectionStatus = useMeshStore((s) => s.setConnectionStatus)
  const addMessage = useMeshStore((s) => s.addMessage)
  const updateNode = useMeshStore((s) => s.updateNode)
  const setMyNodeNum = useMeshStore((s) => s.setMyNodeNum)
  const addOrUpdateChannel = useMeshStore((s) => s.addOrUpdateChannel)
  const addTelemetry = useMeshStore((s) => s.addTelemetry)

  useEffect(() => {
    const unsubStatus = window.meshlink.onConnectionStatus((status: string) => {
      console.log('[MeshEvents] Connection status:', status)
      setConnectionStatus(status as ConnectionStatus)
    })

    const unsubMessage = window.meshlink.onMessage((message: unknown) => {
      console.log('[MeshEvents] Message received:', message)
      const msg = message as MeshMessage
      addMessage(msg)
    })

    const unsubNode = window.meshlink.onNodeUpdate((node: unknown) => {
      console.log('[MeshEvents] Node update:', node)
      const n = node as Partial<MeshNode> & { nodeNum?: number }
      const id = n.id ?? n.nodeNum
      if (id !== undefined) {
        updateNode({ ...n, id } as Partial<MeshNode> & { id: number })
      }
    })

    const unsubNodeList = window.meshlink.onNodeList((data: unknown) => {
      console.log('[MeshEvents] Node list:', data)
      const d = data as { myNodeNum?: number }
      if (d.myNodeNum) {
        setMyNodeNum(d.myNodeNum)
      }
    })

    const unsubTelemetry = window.meshlink.onTelemetry((data: unknown) => {
      console.log('[MeshEvents] Telemetry:', data)
      const t = data as { nodeNum: number; telemetry?: Record<string, unknown> }
      if (t.nodeNum && t.telemetry) {
        const deviceMetrics = (t.telemetry.deviceMetrics ?? t.telemetry) as Record<string, unknown>
        const envMetrics = (t.telemetry.environmentMetrics ?? {}) as Record<string, unknown>

        const entry: TelemetryEntry = {
          nodeNum: t.nodeNum,
          timestamp: Date.now(),
          batteryLevel: deviceMetrics.batteryLevel as number | undefined,
          voltage: deviceMetrics.voltage as number | undefined,
          channelUtilization: deviceMetrics.channelUtilization as number | undefined,
          airUtilTx: deviceMetrics.airUtilTx as number | undefined,
          temperature: envMetrics.temperature as number | undefined,
          relativeHumidity: envMetrics.relativeHumidity as number | undefined,
          barometricPressure: envMetrics.barometricPressure as number | undefined,
        }
        addTelemetry(entry)

        // Also update the node with latest telemetry values
        updateNode({
          id: t.nodeNum,
          batteryLevel: entry.batteryLevel,
          voltage: entry.voltage,
          channelUtilization: entry.channelUtilization,
          airUtilTx: entry.airUtilTx,
          temperature: entry.temperature,
          relativeHumidity: entry.relativeHumidity,
          barometricPressure: entry.barometricPressure,
        })
      }
    })

    const unsubChannel = window.meshlink.onChannel((data: unknown) => {
      console.log('[MeshEvents] Channel:', data)
      const ch = data as {
        index?: number
        settings?: { name?: string; psk?: Uint8Array | string }
        role?: number
      }
      if (ch.index !== undefined) {
        const channel: MeshChannel = {
          index: ch.index,
          name: ch.settings?.name || (ch.index === 0 ? 'Primary' : `Channel ${ch.index}`),
          role: ch.role ?? 0,
          psk: ch.settings?.psk ?? '',
          uplinkEnabled: false,
          downlinkEnabled: false,
        }
        addOrUpdateChannel(channel)
      }
    })

    return () => {
      unsubStatus()
      unsubMessage()
      unsubNode()
      unsubNodeList()
      unsubTelemetry()
      unsubChannel()
    }
  }, [setConnectionStatus, addMessage, updateNode, setMyNodeNum, addOrUpdateChannel, addTelemetry])
}
