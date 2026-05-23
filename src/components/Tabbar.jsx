export default function TabBar({ openFiles, activeFileId, onSelectFile, onCloseFile }) {
  return (
    <div className="flex h-8 bg-[#0a0c12] border-b border-[#1e2433] shrink-0 overflow-x-auto">
      {openFiles.map(file => (
        <div
          key={file.id}
          onClick={() => onSelectFile(file)}
          className={`flex items-center gap-2 px-4 text-xs font-sans cursor-pointer border-r border-[#1e2433] shrink-0 transition-colors ${
            activeFileId === file.id
              ? 'text-gray-200 bg-[#0f1117] border-b-2 border-b-blue-400'
              : 'text-gray-500 hover:text-gray-300 hover:bg-[#0f1117]'
          }`}
        >
          <span>{file.name}</span>
          <button
            onClick={e => { e.stopPropagation(); onCloseFile(file.id) }}
            className="text-gray-600 hover:text-red-400 transition-colors leading-none"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  )
}