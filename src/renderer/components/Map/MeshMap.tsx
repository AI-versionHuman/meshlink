import { useMeshStore } from '../../stores/meshStore'

export default function MeshMap() {
  const nodes = useMeshStore((s) => s.nodes)
  const myNodeNum = useMeshStore((s) => s.myNodeNum)
  const connectionStatus = useMeshStore((s) => s.connectionStatus)

  const isConnected = connectionStatus === 'connected'

  // Get nodes with position data
  const nodesWithPosition = Array.from(nodes.values()).filter(
    (n) => n.latitude !== undefined && n.longitude !== undefined
  )

  return (
    <div className="flex-1 flex flex-col h-full">
      <div className="flex items-center justify-between px-4 h-12 border-b border-ml-border">
        <h2 className="text-sm font-medium text-ml-text-primary">Map</h2>
        <span className="text-xs text-ml-text-dim font-mono">
          {nodesWithPosition.length} positioned
        </span>
      </div>

      <div className="flex-1 overflow-y-auto">
        {nodesWithPosition.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="text-ml-text-dim text-sm">
                {isConnected ? 'No nodes with position data yet' : 'Map View'}
              </div>
              <div className="text-ml-text-dim/50 text-xs mt-1">
                {isConnected
                  ? 'Nodes with GPS will appear here'
                  : 'Connect a device to see node positions'}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4">
            <div className="text-xs text-ml-text-dim mb-3 uppercase tracking-wider font-medium">
              Nodes with Position
            </div>
            <div className="divide-y divide-ml-border bg-ml-bg-tertiary border border-ml-border rounded-lg overflow-hidden">
              {nodesWithPosition.map((node) => {
                const isMe = node.id === myNodeNum
                return (
                  <div key={node.id} className="px-4 py-3 hover:bg-ml-bg-hover transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${node.isOnline ? 'bg-ml-green' : 'bg-ml-text-dim/30'}`} />
                        <span className="text-sm text-ml-text-primary font-medium">{node.longName}</span>
                        {isMe && (
                          <span className="text-[10px] text-ml-accent bg-ml-accent/10 px-1.5 py-0.5 rounded font-medium">YOU</span>
                        )}
                      </div>
                      {node.altitude !== undefined && (
                        <span className="text-[10px] text-ml-text-dim font-mono">{node.altitude}m alt</span>
                      )}
                    </div>
                    <div className="text-xs text-ml-text-secondary font-mono mt-1">
                      {node.latitude!.toFixed(6)}, {node.longitude!.toFixed(6)}
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="mt-4 px-3 py-3 rounded-lg bg-ml-bg-tertiary border border-ml-border text-center">
              <div className="text-[10px] text-ml-text-dim">
                Interactive Leaflet map coming in v1.1
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
