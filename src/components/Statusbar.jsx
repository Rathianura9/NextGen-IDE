export default function Statusbar({ language = 'javascript' }) {
  const labels = {
    javascript: 'JavaScript',
    html: 'HTML',
    css: 'CSS',
    python: 'Python',
  }

  return (
    <div className="h-6 bg-[#0a0c12] border-t border-[#1e2433] flex items-center px-3 gap-4 text-xs text-gray-600 font-sans shrink-0">
      <span className="text-green-400">● {labels[language]}</span>
      <span>Ln 1, Col 1</span>
      <span className="ml-auto">UTF-8</span>
    </div>
  )
}