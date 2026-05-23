export default function Preview({ code, onClose }) {
  return (
    <div className="h-64 bg-white border-t border-[#1e2433] flex flex-col shrink-0">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-[#1e2433] bg-[#0a0c12] shrink-0">
        <span className="text-xs font-sans text-gray-400">Preview</span>
        <button
          onClick={onClose}
          className="text-xs font-sans text-gray-600 hover:text-red-400 transition-colors"
        >
          ✕
        </button>
      </div>
      <iframe
        className="flex-1 w-full"
        title="preview"
        sandbox="allow-scripts"
        srcDoc={code}
      />
    </div>
  )
}