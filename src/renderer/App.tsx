import { useMeshStore } from './stores/meshStore'
import { useMeshEvents } from './hooks/useMeshEvents'
import Sidebar from './components/Sidebar/Sidebar'
import ChatView from './components/Chat/ChatView'
import NodeList from './components/Nodes/NodeList'
import MeshMap from './components/Map/MeshMap'
import ChannelList from './components/Channels/ChannelList'
import TelemetryDash from './components/Telemetry/TelemetryDash'
import SettingsView from './components/Settings/SettingsView'

function ViewRouter() {
  const activeView = useMeshStore((s) => s.activeView)

  switch (activeView) {
    case 'chat':
      return <ChatView />
    case 'nodes':
      return <NodeList />
    case 'map':
      return <MeshMap />
    case 'channels':
      return <ChannelList />
    case 'telemetry':
      return <TelemetryDash />
    case 'settings':
      return <SettingsView />
    default:
      return <ChatView />
  }
}

export default function App() {
  useMeshEvents()

  return (
    <div className="flex h-screen w-screen bg-ml-bg-primary">
      <Sidebar />
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Titlebar drag region */}
        <div className="drag-region h-9 flex items-center px-4 border-b border-ml-border shrink-0">
          <span className="no-drag text-xs text-ml-text-dim font-medium tracking-wide">
            MESHLINK
          </span>
        </div>
        <div className="flex-1 overflow-hidden">
          <ViewRouter />
        </div>
      </main>
    </div>
  )
}
