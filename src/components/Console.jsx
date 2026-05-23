export default function Console({ logs, onClose, onClear, onAskAI }) {
  return (
    <div className="h-48 bg-[#0a0c12] border-t border-[#1e2433] flex flex-col shrink-0">

      <div className="flex items-center justify-between px-3 py-1.5 border-b border-[#1e2433] shrink-0">
        <span className="text-xs font-sans text-gray-400">Console</span>
        <div className="flex gap-3">
          <button
            onClick={onClear}
            className="text-xs font-sans text-gray-600 hover:text-gray-300 transition-colors"
          >
            Clear
          </button>
          <button
            onClick={onClose}
            className="text-xs font-sans text-gray-600 hover:text-red-400 transition-colors"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-2 flex flex-col gap-1">
        {logs.length === 0 ? (
          <span className="text-xs text-gray-600 font-sans">No output yet. Hit ▶ Run to execute your code.</span>
        ) : (
          logs.map((log, i) => (
            <div key={i} className="flex items-start justify-between gap-2 group">
              <div className={`text-xs font-mono flex-1 ${
                log.type === 'error' ? 'text-red-400' :
                log.type === 'warn' ? 'text-yellow-400' :
                'text-green-400'
              }`}>
                {log.type === 'error' ? '✕ ' : log.type === 'warn' ? '⚠ ' : '› '}{log.text}
              </div>
              {log.type === 'error' && (
                <button
                  onClick={() => onAskAI(log.text)}
                  className="text-xs font-sans text-blue-400 border border-[#2d4f7a] rounded px-2 py-0.5 hover:bg-[#1a2332] transition-colors opacity-0 group-hover:opacity-100 shrink-0"
                >
                  Fix with AI
                </button>
              )}
            </div>
          ))
        )}
      </div>

    </div>
  )
}