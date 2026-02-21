import { useMeshStore } from '../../stores/meshStore'

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function StatCard({ label, value, unit, color }: { label: string; value: string | number; unit?: string; color?: string }) {
  return (
    <div className="bg-ml-bg-tertiary border border-ml-border rounded-lg p-3">
      <div className="text-[10px] text-ml-text-dim uppercase tracking-wider mb-1">{label}</div>
      <div className={`text-lg font-mono font-medium ${color ?? 'text-ml-text-primary'}`}>
        {value}
        {unit && <span className="text-xs text-ml-text-dim ml-0.5">{unit}</span>}
      </div>
    </div>
  )
}

export default function TelemetryDash() {
  const telemetry = useMeshStore((s) => s.telemetry)
  const nodes = useMeshStore((s) => s.nodes)
  const myNodeNum = useMeshStore((s) => s.myNodeNum)
  const connectionStatus = useMeshStore((s) => s.connectionStatus)

  const isConnected = connectionStatus === 'connected'

  // Get the latest telemetry for my node
  const myTelemetry = telemetry
    .filter((t) => t.nodeNum === myNodeNum)
    .slice(-1)[0]

  // Get latest telemetry per node
  const latestByNode = new Map<number, typeof telemetry[0]>()
  for (const t of telemetry) {
    latestByNode.set(t.nodeNum, t)
  }

  const getNodeName = (nodeNum: number): string => {
    const node = nodes.get(nodeNum)
    return node?.longName ?? `!${nodeNum.toString(16)}`
  }

  return (
    <div className="flex-1 flex flex-col h-full">
      <div className="flex items-center justify-between px-4 h-12 border-b border-ml-border">
        <h2 className="text-sm font-medium text-ml-text-primary">Telemetry</h2>
        <span className="text-xs text-ml-text-dim font-mono">{telemetry.length} readings</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {telemetry.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="text-ml-text-dim text-sm">
                {isConnected ? 'Waiting for telemetry data...' : 'No telemetry data'}
              </div>
              <div className="text-ml-text-dim/50 text-xs mt-1">
                {isConnected
                  ? 'Telemetry updates arrive periodically from nodes'
                  : 'Connect a device to view telemetry'}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* My node stats */}
            {myTelemetry && (
              <div>
                <h3 className="text-xs font-medium text-ml-accent mb-2 uppercase tracking-wider">My Device</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {myTelemetry.batteryLevel !== undefined && myTelemetry.batteryLevel > 0 && (
                    <StatCard
                      label="Battery"
                      value={myTelemetry.batteryLevel}
                      unit="%"
                      color={
                        myTelemetry.batteryLevel < 20 ? 'text-ml-red'
                          : myTelemetry.batteryLevel < 50 ? 'text-ml-amber'
                          : 'text-ml-green'
                      }
                    />
                  )}
                  {myTelemetry.voltage !== undefined && myTelemetry.voltage > 0 && (
                    <StatCard label="Voltage" value={myTelemetry.voltage.toFixed(2)} unit="V" />
                  )}
                  {myTelemetry.channelUtilization !== undefined && (
                    <StatCard label="Ch Util" value={myTelemetry.channelUtilization.toFixed(1)} unit="%" />
                  )}
                  {myTelemetry.airUtilTx !== undefined && (
                    <StatCard label="Air TX" value={myTelemetry.airUtilTx.toFixed(1)} unit="%" />
                  )}
                  {myTelemetry.temperature !== undefined && (
                    <StatCard label="Temp" value={myTelemetry.temperature.toFixed(1)} unit="\u00b0C" />
                  )}
                  {myTelemetry.relativeHumidity !== undefined && (
                    <StatCard label="Humidity" value={myTelemetry.relativeHumidity.toFixed(1)} unit="%" />
                  )}
                  {myTelemetry.barometricPressure !== undefined && (
                    <StatCard label="Pressure" value={myTelemetry.barometricPressure.toFixed(1)} unit="hPa" />
                  )}
                </div>
              </div>
            )}

            {/* All nodes telemetry table */}
            {latestByNode.size > 0 && (
              <div>
                <h3 className="text-xs font-medium text-ml-text-secondary mb-2 uppercase tracking-wider">All Nodes</h3>
                <div className="bg-ml-bg-tertiary border border-ml-border rounded-lg overflow-hidden">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-ml-border text-ml-text-dim">
                        <th className="text-left px-3 py-2 font-medium">Node</th>
                        <th className="text-right px-3 py-2 font-medium">Bat</th>
                        <th className="text-right px-3 py-2 font-medium">Volts</th>
                        <th className="text-right px-3 py-2 font-medium">ChUtil</th>
                        <th className="text-right px-3 py-2 font-medium">AirTx</th>
                        <th className="text-right px-3 py-2 font-medium">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ml-border/50">
                      {Array.from(latestByNode.entries()).map(([nodeNum, t]) => (
                        <tr key={nodeNum} className="hover:bg-ml-bg-hover transition-colors">
                          <td className="px-3 py-2 text-ml-text-primary font-medium">
                            {getNodeName(nodeNum)}
                            {nodeNum === myNodeNum && (
                              <span className="text-[9px] text-ml-accent ml-1">(me)</span>
                            )}
                          </td>
                          <td className="text-right px-3 py-2 font-mono text-ml-text-secondary">
                            {t.batteryLevel !== undefined && t.batteryLevel > 0 ? `${t.batteryLevel}%` : '\u2014'}
                          </td>
                          <td className="text-right px-3 py-2 font-mono text-ml-text-secondary">
                            {t.voltage !== undefined && t.voltage > 0 ? `${t.voltage.toFixed(2)}` : '\u2014'}
                          </td>
                          <td className="text-right px-3 py-2 font-mono text-ml-text-secondary">
                            {t.channelUtilization !== undefined ? `${t.channelUtilization.toFixed(1)}%` : '\u2014'}
                          </td>
                          <td className="text-right px-3 py-2 font-mono text-ml-text-secondary">
                            {t.airUtilTx !== undefined ? `${t.airUtilTx.toFixed(1)}%` : '\u2014'}
                          </td>
                          <td className="text-right px-3 py-2 font-mono text-ml-text-dim">
                            {formatTime(t.timestamp)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
