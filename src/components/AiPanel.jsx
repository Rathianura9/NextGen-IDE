import { useState, useRef, useEffect } from 'react'

export default function AIPanel({ code, externalPrompt }) {
  const [messages, setMessages] = useState([
    {
      role: 'ai',
      text: "Hi! I'm NextGen AI. I can see your code and help you understand it, find bugs, or improve it. Ask me anything!"
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)
  const hasHandledPrompt = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Handle external prompt (from Fix with AI button)
  useEffect(() => {
    if (externalPrompt && externalPrompt !== hasHandledPrompt.current) {
      hasHandledPrompt.current = externalPrompt
      sendMessage(externalPrompt)
    }
  }, [externalPrompt])

  async function sendMessage(overrideMsg) {
    const userMsg = (overrideMsg || input).trim()
    if (!userMsg || loading) return

    setInput('')
    setMessages(prev => [...prev, { role: 'user', text: userMsg }])
    setLoading(true)

    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          max_tokens: 1000,
          messages: [
            {
              role: 'system',
              content: `You are NextGen AI, an expert coding assistant embedded in an IDE. The user is currently working on this code:\n\n${code}\n\nGive concise, helpful answers. Use plain text only, no markdown formatting.`
            },
            { role: 'user', content: userMsg }
          ]
        })
      })

      const data = await response.json()
      const reply = data.choices?.[0]?.message?.content || 'Something went wrong.'
      setMessages(prev => [...prev, { role: 'ai', text: reply }])
    } catch (err) {
      setMessages(prev => [...prev, { role: 'ai', text: 'Error connecting to AI.' }])
    }

    setLoading(false)
  }

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="w-80 bg-[#0c0e16] border-l border-[#1e2433] flex flex-col shrink-0">

      <div className="p-3 border-b border-[#1e2433] flex items-center gap-2 shrink-0">
        <span className="text-sm font-sans font-medium text-gray-200">NextGen AI</span>
        <span className="text-xs bg-[#1a365d] text-blue-400 px-2 py-0.5 rounded-full">llama3</span>
      </div>

      <div className="flex flex-wrap gap-1.5 px-3 pt-2 shrink-0">
        {['Explain this code', 'Find bugs', 'Improve it', 'Write tests'].map(chip => (
          <button
            key={chip}
            onClick={() => sendMessage(chip)}
            className="text-xs font-sans bg-[#1a2332] text-blue-400 border border-[#2d4f7a] rounded-full px-2 py-1 hover:bg-[#2c4a6e] transition-colors"
          >
            {chip}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3 mt-1">
        {messages.map((msg, i) => (
          <div key={i} className={`text-xs font-sans leading-relaxed ${
            msg.role === 'user'
              ? 'bg-[#1a2332] text-gray-300 rounded-lg px-3 py-2'
              : 'text-gray-300'
          }`}>
            {msg.role === 'ai' && (
              <span className="text-blue-400 font-medium block mb-1">NextGen AI</span>
            )}
            <span style={{ whiteSpace: 'pre-wrap' }}>{msg.text}</span>
          </div>
        ))}
        {loading && (
          <div className="text-xs font-sans text-blue-400 animate-pulse">
            Thinking...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="p-3 border-t border-[#1e2433] shrink-0">
        <div className="flex gap-2">
          <textarea
            className="flex-1 bg-[#0f1117] border border-[#2d3748] rounded-md px-3 py-2 text-xs font-sans text-gray-200 resize-none outline-none focus:border-blue-500 h-9 focus:h-16 transition-all"
            placeholder="Ask about your code..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            rows={1}
          />
          <button
            onClick={() => sendMessage()}
            disabled={loading}
            className="bg-[#1a365d] hover:bg-[#2c5282] disabled:opacity-50 text-blue-400 rounded-md px-3 text-sm transition-colors"
          >
            ↑
          </button>
        </div>
      </div>

    </div>
  )
}