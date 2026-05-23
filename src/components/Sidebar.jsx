import { useState } from 'react'
import {
  SiJavascript,
  SiPython,
  SiHtml5,
  SiCss,
} from 'react-icons/si'
import { AiOutlineFile } from 'react-icons/ai'

function getFileIcon(name) {
  if (name.endsWith('.js') || name.endsWith('.jsx'))
    return <SiJavascript color="#f6ad55" size={13} />
  if (name.endsWith('.py'))
    return <SiPython color="#68d391" size={13} />
  if (name.endsWith('.html'))
    return <SiHtml5 color="#fc8181" size={13} />
  if (name.endsWith('.css'))
    return <SiCss color="#63b3ed" size={13} />
  return <AiOutlineFile color="#a0aec0" size={13} />
}

export default function Sidebar({ files, activeFileId, onOpenFile, onNewFile, onDeleteFile, onRenameFile }) {
  const [renamingId, setRenamingId] = useState(null)
  const [renameValue, setRenameValue] = useState('')

  function startRename(e, file) {
    e.stopPropagation()
    setRenamingId(file.id)
    setRenameValue(file.name)
  }

  function commitRename(file) {
    if (renameValue.trim() && renameValue !== file.name) {
      const newName = renameValue.includes('.') ? renameValue : renameValue + '.js'
      onRenameFile(file.id, newName)
    }
    setRenamingId(null)
    setRenameValue('')
  }

  function handleRenameKey(e, file) {
    if (e.key === 'Enter') commitRename(file)
    if (e.key === 'Escape') { setRenamingId(null); setRenameValue('') }
  }

  return (
    <div className="w-52 bg-[#0a0c12] border-r border-[#1e2433] flex flex-col shrink-0">

      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-[#1e2433]">
        <span className="text-xs text-gray-500 font-sans uppercase tracking-wider">Files</span>
        <button
          onClick={onNewFile}
          className="text-gray-400 hover:text-blue-400 text-lg leading-none font-sans transition-colors"
          title="New file"
        >
          +
        </button>
      </div>

      {/* File list */}
      <div className="flex-1 overflow-y-auto py-1">
        {files.map(file => (
          <div
            key={file.id}
            onClick={() => renamingId !== file.id && onOpenFile(file)}
            onDoubleClick={e => startRename(e, file)}
            className={`flex items-center justify-between px-3 py-1.5 cursor-pointer group text-xs font-sans transition-colors ${
              activeFileId === file.id
                ? 'bg-[#1e2433] text-blue-400'
                : 'text-gray-400 hover:bg-[#1a1f2e] hover:text-gray-200'
            }`}
            title="Double-click to rename"
          >
            <div className="flex items-center gap-2 flex-1 min-w-0">
              {/* Language icon */}
              <span className="shrink-0">{getFileIcon(file.name)}</span>

              {/* Rename input or filename */}
              {renamingId === file.id ? (
                <input
                  autoFocus
                  value={renameValue}
                  onChange={e => setRenameValue(e.target.value)}
                  onBlur={() => commitRename(file)}
                  onKeyDown={e => handleRenameKey(e, file)}
                  onClick={e => e.stopPropagation()}
                  className="bg-[#0f1117] border border-blue-500 rounded px-1 text-gray-200 outline-none w-full text-xs"
                  style={{ fontFamily: 'inherit' }}
                />
              ) : (
                <span className="truncate">{file.name}</span>
              )}
            </div>

            {/* Delete button */}
            {renamingId !== file.id && (
              <button
                onClick={e => { e.stopPropagation(); onDeleteFile(file.id) }}
                className="opacity-0 group-hover:opacity-100 text-gray-600 hover:text-red-400 transition-all ml-2 shrink-0"
                title="Delete file"
              >
                ×
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Hint */}
      <div className="px-3 py-2 border-t border-[#1e2433]">
        <p className="text-xs text-gray-700 font-sans">Double-click to rename</p>
      </div>

    </div>
  )
}