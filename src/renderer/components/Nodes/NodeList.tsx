import { useMeshStore } from '../../stores/meshStore'

function timeAgo(timestamp?: number): string {
  if (!timestamp) return 'never'
  const seconds = Math.floor((Date.now() - timestamp) / 1000)
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

export default function NodeList() {
  const nodes = useMeshStore((s) => s.nodes)
  const myNodeNum = useMeshStore((s) => s.myNodeNum)
  const connectionStatus = useMeshStore((s) => s.connectionStatus)

  const nodeArray = Array.from(nodes.values()).sort((a, b) => {
    // My node first, then by last heard
    if (a.id === myNodeNum) return -1
    if (b.id === myNodeNum) return 1
    return (b.lastHeard ?? 0) - (a.lastHeard ?? 0)
  })

  return (
    <div className="flex-1 flex flex-col h-full">
      <div className="flex items-center justify-between px-4 h-12 border-b border-ml-border">
        <h2 className="text-sm font-medium text-ml-text-primary">Nodes</h2>
        <span className="text-xs text-ml-text-dim font-mono">{nodeArray.length} node{nodeArray.length !== 1 ? 's' : ''}</span>
      </div>

      <div className="flex-1 overflow-y-auto">
        {nodeArray.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="text-ml-text-dim text-sm">
                {connectionStatus === 'connected' ? 'Waiting for node data...' : 'No nodes discovered'}
              </div>
              <div className="text-ml-text-dim/50 text-xs mt-1">
                {connectionStatus === 'connected'
                  ? 'Nodes will appear as the device reports them'
                  : 'Connect a device to see mesh nodes'}
              </div>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-ml-border">
            {nodeArray.map((node) => {
              const isMe = node.id === myNodeNum
              return (
                <div
                  key={node.id}
                  className="px-4 py-3 hover:bg-ml-bg-hover transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {/* Online indicator */}
                      <div className={`w-2 h-2 rounded-full shrink-0 ${node.isOnline ? 'bg-ml-green' : 'bg-ml-text-dim/30'}`} />
                      {/* Name */}
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-medium text-ml-text-primary">
                            {node.longName}
                          </span>
                          <span className="text-[10px] font-mono text-ml-text-dim bg-ml-bg-tertiary px-1.5 py-0.5 rounded">
                            {node.shortName}
                          </span>
                          {isMe && (
                            <span className="text-[10px] font-medium text-ml-accent bg-ml-accent/10 px-1.5 py-0.5 rounded">
                              YOU
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-ml-text-dim font-mono mt-0.5">
                          !{node.id.toString(16)}
                          {node.hwModel ? ` \u00b7 ${node.hwModel}` : ''}
                          {node.role ? ` \u00b7 ${node.role}` : ''}
                        </div>
                      </div>
                    </div>

                    {/* Right side info */}
                    <div className="text-right text-[10px] text-ml-text-dim space-y-0.5">
                      <div>{timeAgo(node.lastHeard)}</div>
                      {node.hopsAway !== undefined && (
                        <div>{node.hopsAway === 0 ? 'Direct' : `${node.hopsAway} hop${node.hopsAway > 1 ? 's' : ''}`}</div>
                      )}
                    </div>
                  </div>

                  {/* Metrics row */}
                  <div className="flex gap-3 mt-1.5 flex-wrap">
                    {node.snr !== undefined && (
                      <span className="text-[10px] text-ml-text-dim">
                        SNR <span className="text-ml-text-secondary font-mono">{node.snr.toFixed(1)}</span>
                      </span>
                    )}
                    {node.batteryLevel !== undefined && node.batteryLevel > 0 && (
                      <span className="text-[10px] text-ml-text-dim">
                        Bat <span className={`font-mono ${node.batteryLevel < 20 ? 'text-ml-red' : node.batteryLevel < 50 ? 'text-ml-amber' : 'text-ml-green'}`}>
                          {node.batteryLevel}%
                        </span>
                      </span>
                    )}
                    {node.voltage !== undefined && node.voltage > 0 && (
                      <span className="text-[10px] text-ml-text-dim">
                        <span className="text-ml-text-secondary font-mono">{node.voltage.toFixed(2)}V</span>
                      </span>
                    )}
                    {node.channelUtilization !== undefined && node.channelUtilization > 0 && (
                      <span className="text-[10px] text-ml-text-dim">
                        ChUtil <span className="text-ml-text-secondary font-mono">{node.channelUtilization.toFixed(1)}%</span>
                      </span>
                    )}
                    {node.airUtilTx !== undefined && node.airUtilTx > 0 && (
                      <span className="text-[10px] text-ml-text-dim">
                        AirTx <span className="text-ml-text-secondary font-mono">{node.airUtilTx.toFixed(1)}%</span>
                      </span>
                    )}
                    {node.latitude !== undefined && node.longitude !== undefined && (
                      <span className="text-[10px] text-ml-text-dim">
                        <span className="text-ml-text-secondary font-mono">
                          {node.latitude.toFixed(4)}, {node.longitude.toFixed(4)}
                        </span>
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
