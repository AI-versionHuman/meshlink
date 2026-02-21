import { useState, useEffect, useCallback } from 'react'
import { useMeshStore } from '../../stores/meshStore'

interface SerialPortInfo {
  path: string
  manufacturer?: string
  serialNumber?: string
  productId?: string
  vendorId?: string
}

export default function ConnectionPanel() {
  const connectionStatus = useMeshStore((s) => s.connectionStatus)
  const [connectionTab, setConnectionTab] = useState<'serial' | 'tcp' | 'ble'>('serial')
  const [serialPorts, setSerialPorts] = useState<SerialPortInfo[]>([])
  const [selectedPort, setSelectedPort] = useState('')
  const [scanning, setScanning] = useState(false)
  const [tcpHost, setTcpHost] = useState('')
  const [tcpPort, setTcpPort] = useState('4403')
  const [error, setError] = useState<string | null>(null)
  const [connecting, setConnecting] = useState(false)

  const isConnected = connectionStatus === 'connected'
  const isBusy = connectionStatus === 'connecting' || connectionStatus === 'reconnecting'

  const scanPorts = useCallback(async () => {
    setScanning(true)
    setError(null)
    try {
      const result = await window.meshlink.scanSerial()
      if (result.success) {
        setSerialPorts(result.data)
        if (result.data.length > 0 && !selectedPort) {
          setSelectedPort(result.data[0].path)
        }
        if (result.data.length === 0) {
          setError('No serial ports found')
        }
      } else {
        setError(result.error)
      }
    } catch (err) {
      setError(String(err))
    } finally {
      setScanning(false)
    }
  }, [selectedPort])

  // Auto-scan on mount
  useEffect(() => {
    scanPorts()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleConnectSerial = async () => {
    if (isConnected || isBusy) {
      await window.meshlink.disconnect()
      return
    }
    if (!selectedPort) {
      setError('Select a COM port first')
      return
    }
    setError(null)
    setConnecting(true)
    try {
      const result = await window.meshlink.connectSerial(selectedPort)
      if (!result.success) {
        setError(result.error)
      }
    } catch (err) {
      setError(String(err))
    } finally {
      setConnecting(false)
    }
  }

  const handleConnectTcp = async () => {
    if (isConnected || isBusy) {
      await window.meshlink.disconnect()
      return
    }
    if (!tcpHost) {
      setError('Enter a host/IP address')
      return
    }
    setError(null)
    setConnecting(true)
    try {
      const result = await window.meshlink.connectTcp(tcpHost, parseInt(tcpPort) || 4403)
      if (!result.success) {
        setError(result.error)
      }
    } catch (err) {
      setError(String(err))
    } finally {
      setConnecting(false)
    }
  }

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-ml-text-primary">Device Connection</h3>

      {/* Connection type tabs */}
      <div className="flex gap-1 bg-ml-bg-primary rounded-lg p-1">
        {(['serial', 'tcp', 'ble'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => { setConnectionTab(tab); setError(null) }}
            className={`flex-1 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer
              ${connectionTab === tab
                ? 'bg-ml-bg-active text-ml-accent'
                : 'text-ml-text-dim hover:text-ml-text-secondary'
              }`}
          >
            {tab.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Error display */}
      {error && (
        <div className="px-3 py-2 rounded-lg bg-ml-red/10 border border-ml-red/20 text-xs text-ml-red">
          {error}
        </div>
      )}

      {/* Serial */}
      {connectionTab === 'serial' && (
        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-ml-text-dim">COM Port</label>
              <button
                onClick={scanPorts}
                disabled={scanning}
                className="text-[10px] text-ml-accent hover:text-ml-accent/80 transition-colors cursor-pointer disabled:opacity-40"
              >
                {scanning ? 'Scanning...' : 'Rescan'}
              </button>
            </div>
            <select
              value={selectedPort}
              onChange={(e) => setSelectedPort(e.target.value)}
              className="w-full bg-ml-bg-tertiary border border-ml-border rounded-lg px-3 py-2 text-sm text-ml-text-primary focus:outline-none focus:border-ml-accent/50"
              disabled={isConnected || isBusy}
            >
              {serialPorts.length === 0 ? (
                <option value="">No ports found</option>
              ) : (
                serialPorts.map((port) => (
                  <option key={port.path} value={port.path}>
                    {port.path}
                    {port.manufacturer ? ` — ${port.manufacturer}` : ''}
                  </option>
                ))
              )}
            </select>
          </div>
          <button
            onClick={handleConnectSerial}
            disabled={connecting || (!selectedPort && !isConnected)}
            className={`w-full px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer disabled:opacity-40
              ${isConnected || isBusy
                ? 'bg-ml-red/10 text-ml-red hover:bg-ml-red/20'
                : 'bg-ml-accent/10 text-ml-accent hover:bg-ml-accent/20'
              }`}
          >
            {isBusy ? 'Connecting...' : isConnected ? 'Disconnect' : 'Connect via Serial'}
          </button>
        </div>
      )}

      {/* TCP */}
      {connectionTab === 'tcp' && (
        <div className="space-y-3">
          <div>
            <label className="block text-xs text-ml-text-dim mb-1">Host / IP Address</label>
            <input
              type="text"
              value={tcpHost}
              onChange={(e) => setTcpHost(e.target.value)}
              placeholder="192.168.1.100"
              className="w-full bg-ml-bg-tertiary border border-ml-border rounded-lg px-3 py-2 text-sm text-ml-text-primary placeholder:text-ml-text-dim focus:outline-none focus:border-ml-accent/50 font-mono"
              disabled={isConnected || isBusy}
            />
          </div>
          <div>
            <label className="block text-xs text-ml-text-dim mb-1">Port</label>
            <input
              type="text"
              value={tcpPort}
              onChange={(e) => setTcpPort(e.target.value)}
              placeholder="4403"
              className="w-full bg-ml-bg-tertiary border border-ml-border rounded-lg px-3 py-2 text-sm text-ml-text-primary placeholder:text-ml-text-dim focus:outline-none focus:border-ml-accent/50 font-mono"
              disabled={isConnected || isBusy}
            />
          </div>
          <button
            onClick={handleConnectTcp}
            disabled={connecting || (!tcpHost && !isConnected)}
            className={`w-full px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer disabled:opacity-40
              ${isConnected || isBusy
                ? 'bg-ml-red/10 text-ml-red hover:bg-ml-red/20'
                : 'bg-ml-accent/10 text-ml-accent hover:bg-ml-accent/20'
              }`}
          >
            {isBusy ? 'Connecting...' : isConnected ? 'Disconnect' : 'Connect via TCP'}
          </button>
        </div>
      )}

      {/* BLE */}
      {connectionTab === 'ble' && (
        <div className="space-y-3">
          <div className="px-3 py-4 rounded-lg bg-ml-bg-tertiary border border-ml-border text-center">
            <div className="text-xs text-ml-text-dim">BLE support coming in v1.1</div>
            <div className="text-[10px] text-ml-text-dim/50 mt-1">
              Evaluating Windows BLE options for Electron
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
