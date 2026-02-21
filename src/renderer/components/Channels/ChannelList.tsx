import { useMeshStore } from '../../stores/meshStore'

const roleLabels: Record<number, string> = {
  0: 'Disabled',
  1: 'Primary',
  2: 'Secondary',
}

const roleColors: Record<number, string> = {
  0: 'text-ml-text-dim/40',
  1: 'text-ml-green',
  2: 'text-ml-accent',
}

export default function ChannelList() {
  const channels = useMeshStore((s) => s.channels)
  const activeChannel = useMeshStore((s) => s.activeChannel)
  const setActiveChannel = useMeshStore((s) => s.setActiveChannel)
  const setActiveView = useMeshStore((s) => s.setActiveView)
  const connectionStatus = useMeshStore((s) => s.connectionStatus)

  const isConnected = connectionStatus === 'connected'

  // Filter to only show enabled channels (role > 0) or all if none
  const enabledChannels = channels.filter((c) => c.role > 0)
  const displayChannels = enabledChannels.length > 0 ? enabledChannels : channels

  const handleChannelClick = (index: number) => {
    setActiveChannel(index)
    setActiveView('chat')
  }

  return (
    <div className="flex-1 flex flex-col h-full">
      <div className="flex items-center justify-between px-4 h-12 border-b border-ml-border">
        <h2 className="text-sm font-medium text-ml-text-primary">Channels</h2>
        <span className="text-xs text-ml-text-dim font-mono">
          {enabledChannels.length} active
        </span>
      </div>

      <div className="flex-1 overflow-y-auto">
        {displayChannels.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="text-ml-text-dim text-sm">
                {isConnected ? 'Waiting for channel data...' : 'No channels configured'}
              </div>
              <div className="text-ml-text-dim/50 text-xs mt-1">
                {isConnected
                  ? 'Channel info will appear during device configuration'
                  : 'Connect a device to manage channels'}
              </div>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-ml-border">
            {displayChannels.map((channel) => {
              const isActive = channel.index === activeChannel
              return (
                <button
                  key={channel.index}
                  onClick={() => handleChannelClick(channel.index)}
                  className={`w-full px-4 py-3 text-left hover:bg-ml-bg-hover transition-colors cursor-pointer
                    ${isActive ? 'bg-ml-bg-active border-l-2 border-ml-accent' : ''}
                  `}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-ml-text-primary font-medium">
                        {channel.name || `Channel ${channel.index}`}
                      </span>
                      <span className={`text-[10px] font-medium ${roleColors[channel.role] ?? 'text-ml-text-dim'}`}>
                        {roleLabels[channel.role] ?? `Role ${channel.role}`}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-ml-text-dim">
                      #{channel.index}
                    </span>
                  </div>
                  {channel.psk && (
                    <div className="text-[10px] text-ml-text-dim/50 mt-0.5 font-mono">
                      PSK set
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
