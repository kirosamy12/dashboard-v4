import { useRef, useState, useCallback } from 'react'

const TOOLS = [
  { cmd: 'bold',          icon: 'B',   title: 'عريض',       cls: 'font-black text-sm' },
  { cmd: 'italic',        icon: 'I',   title: 'مائل',       cls: 'italic text-sm' },
  { cmd: 'underline',     icon: 'U',   title: 'تحته خط',   cls: 'underline text-sm' },
  { type: 'sep' },
  { cmd: 'insertUnorderedList', icon: '☰', title: 'قائمة نقطية', cls: 'text-sm' },
  { cmd: 'insertOrderedList',   icon: '1.', title: 'قائمة مرقمة', cls: 'text-xs font-bold' },
  { type: 'sep' },
  { cmd: 'formatBlock', value: 'h2',   icon: 'H2', title: 'عنوان كبير',  cls: 'text-xs font-black' },
  { cmd: 'formatBlock', value: 'h3',   icon: 'H3', title: 'عنوان صغير', cls: 'text-xs font-black' },
  { cmd: 'formatBlock', value: 'p',    icon: '¶',  title: 'فقرة عادية', cls: 'text-sm' },
  { type: 'sep' },
  { cmd: 'removeFormat', icon: '✕',   title: 'إزالة التنسيق', cls: 'text-xs text-red-500' },
]

export default function RichTextEditor({ value = '', onChange, placeholder = 'اكتب وصف المنتج...', minHeight = 180 }) {
  const editorRef = useRef(null)
  const [focused,  setFocused]  = useState(false)
  const [activeFormats, setActiveFormats] = useState([])

  const exec = useCallback((cmd, val) => {
    document.execCommand(cmd, false, val || null)
    editorRef.current?.focus()
    updateActiveFormats()
  }, [])

  const updateActiveFormats = () => {
    const active = []
    if (document.queryCommandState('bold'))      active.push('bold')
    if (document.queryCommandState('italic'))    active.push('italic')
    if (document.queryCommandState('underline')) active.push('underline')
    setActiveFormats(active)
  }

  const handleInput = () => {
    if (onChange) onChange(editorRef.current?.innerHTML || '')
    updateActiveFormats()
  }

  // Set initial content once
  const handleRef = (el) => {
    if (el && editorRef.current !== el) {
      editorRef.current = el
      el.innerHTML = value || ''
    }
  }

  return (
    <div className={`border rounded-2xl overflow-hidden transition-all ${focused ? 'border-neutral-900 ring-2 ring-neutral-900/10' : 'border-gray-200'}`}>
      {/* Toolbar */}
      <div className="flex items-center gap-0.5 px-2 py-1.5 border-b border-gray-100 bg-gray-50 flex-wrap">
        {TOOLS.map((tool, i) => {
          if (tool.type === 'sep') return <div key={`sep-${i}`} className="w-px h-5 bg-gray-200 mx-1" />
          const isActive = activeFormats.includes(tool.cmd)
          return (
            <button
              key={tool.cmd + (tool.value || '')}
              type="button"
              title={tool.title}
              onMouseDown={e => { e.preventDefault(); exec(tool.cmd, tool.value) }}
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${tool.cls} ${isActive ? 'bg-neutral-900 text-white' : 'hover:bg-gray-200 text-gray-600'}`}
            >
              {tool.icon}
            </button>
          )
        })}
      </div>

      {/* Editable area */}
      <div
        ref={handleRef}
        contentEditable
        suppressContentEditableWarning
        dir="rtl"
        onInput={handleInput}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyUp={updateActiveFormats}
        onMouseUp={updateActiveFormats}
        style={{ minHeight }}
        className="px-4 py-3 text-sm text-neutral-800 leading-relaxed focus:outline-none prose prose-sm max-w-none text-right"
        data-placeholder={placeholder}
      />

      {/* Placeholder style */}
      <style>{`
        [contenteditable]:empty::before {
          content: attr(data-placeholder);
          color: #9ca3af;
          pointer-events: none;
        }
        [contenteditable] h2 { font-size: 1.25rem; font-weight: 800; margin: .5rem 0; }
        [contenteditable] h3 { font-size: 1rem; font-weight: 700; margin: .4rem 0; }
        [contenteditable] ul { list-style: disc; padding-right: 1.25rem; }
        [contenteditable] ol { list-style: decimal; padding-right: 1.25rem; }
        [contenteditable] p  { margin: .25rem 0; }
      `}</style>
    </div>
  )
}
