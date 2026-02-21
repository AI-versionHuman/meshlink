import ConnectionPanel from './ConnectionPanel'

export default function SettingsView() {
  return (
    <div className="flex-1 flex flex-col h-full">
      <div className="flex items-center justify-between px-4 h-12 border-b border-ml-border">
        <h2 className="text-sm font-medium text-ml-text-primary">Settings</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="max-w-lg space-y-6">
          <ConnectionPanel />

          {/* App info */}
          <div className="pt-4 border-t border-ml-border">
            <div className="text-xs text-ml-text-dim space-y-1">
              <div>MeshLink v1.0.0-beta.1</div>
              <div>A MeshLink brand product by AIvHuman</div>
              <div className="text-ml-text-dim/50">GPL-3.0 License</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
