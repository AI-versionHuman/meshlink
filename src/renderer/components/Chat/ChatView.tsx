import { useState, useRef, useEffect } from 'react'
import { useMeshStore } from '../../stores/meshStore'

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export default function ChatView() {
  const messages = useMeshStore((s) => s.messages)
  const nodes = useMeshStore((s) => s.nodes)
  const myNodeNum = useMeshStore((s) => s.myNodeNum)
  const activeChannel = useMeshStore((s) => s.activeChannel)
  const channels = useMeshStore((s) => s.channels)
  const connectionStatus = useMeshStore((s) => s.connectionStatus)

  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const isConnected = connectionStatus === 'connected'

  // Filter messages by active channel
  const channelMessages = messages.filter((m) => m.channel === activeChannel)

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [channelMessages.length])

  const getNodeName = (nodeNum: number): string => {
    const node = nodes.get(nodeNum)
    return node?.longName ?? `!${nodeNum.toString(16)}`
  }

  const getShortName = (nodeNum: number): string => {
    const node = nodes.get(nodeNum)
    return node?.shortName ?? '??'
  }

  const handleSend = async () => {
    if (!input.trim() || !isConnected || sending) return
    setSending(true)
    try {
      await window.meshlink.sendMessage(input.trim(), 'broadcast', activeChannel)
      setInput('')
    } catch (err) {
      console.error('Failed to send message:', err)
    } finally {
      setSending(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const channelName = channels.find((c) => c.index === activeChannel)?.name ?? 'Primary'

  return (
    <div className="flex-1 flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-12 border-b border-ml-border">
        <h2 className="text-sm font-medium text-ml-text-primary">Channel: {channelName}</h2>
        <span className="text-xs text-ml-text-dim font-mono">{channelMessages.length} message{channelMessages.length !== 1 ? 's' : ''}</span>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {channelMessages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="text-ml-text-dim text-sm">
                {isConnected ? 'No messages yet on this channel' : 'No messages yet'}
              </div>
              <div className="text-ml-text-dim/50 text-xs mt-1">
                {isConnected
                  ? 'Messages will appear here as they arrive'
                  : 'Connect a device to start chatting'}
              </div>
            </div>
          </div>
        ) : (
          <>
            {channelMessages.map((msg) => {
              const isMe = msg.from === myNodeNum
              return (
                <div
                  key={msg.id}
                  className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[75%] ${isMe ? 'order-1' : ''}`}>
                    {/* Sender name */}
                    <div className={`flex items-center gap-1.5 mb-0.5 ${isMe ? 'justify-end' : ''}`}>
                      <span className="text-[10px] font-mono text-ml-text-dim bg-ml-bg-tertiary px-1 py-0.5 rounded">
                        {getShortName(msg.from)}
                      </span>
                      <span className="text-[10px] text-ml-text-dim">
                        {getNodeName(msg.from)}
                      </span>
                    </div>
                    {/* Bubble */}
                    <div
                      className={`px-3 py-2 rounded-lg text-sm break-words ${
                        isMe
                          ? 'bg-ml-accent/15 text-ml-text-primary rounded-br-sm'
                          : 'bg-ml-bg-tertiary text-ml-text-primary rounded-bl-sm'
                      }`}
                    >
                      {msg.text}
                    </div>
                    {/* Timestamp */}
                    <div className={`text-[10px] text-ml-text-dim/50 mt-0.5 ${isMe ? 'text-right' : ''}`}>
                      {formatTime(msg.timestamp)}
                      {msg.hopStart !== undefined && msg.hopLimit !== undefined && (
                        <span className="ml-2">{msg.hopStart - msg.hopLimit} hops</span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Message input */}
      <div className="p-3 border-t border-ml-border">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isConnected ? 'Type a message...' : 'Connect to send messages'}
            className="flex-1 bg-ml-bg-tertiary border border-ml-border rounded-lg px-3 py-2 text-sm text-ml-text-primary placeholder:text-ml-text-dim focus:outline-none focus:border-ml-accent/50 transition-colors"
            disabled={!isConnected}
          />
          <button
            onClick={handleSend}
            disabled={!isConnected || !input.trim() || sending}
            className="px-4 py-2 bg-ml-accent/10 text-ml-accent rounded-lg text-sm font-medium hover:bg-ml-accent/20 transition-colors disabled:opacity-40 cursor-pointer"
          >
            {sending ? '...' : 'Send'}
          </button>
        </div>
      </div>
    </div>
  )
}
