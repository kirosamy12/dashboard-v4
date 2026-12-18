import { useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export default function ImageUpload({
  value = [], onChange, maxFiles = 10, maxSizeMB = 5,
  onMainChange, mainImage,
}) {
  const inputRef  = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [dragIdx,  setDragIdx]  = useState(null)

  const toDataUrl = (file) => new Promise((res) => {
    const reader = new FileReader()
    reader.onload = e => res(e.target.result)
    reader.readAsDataURL(file)
  })

  const addFiles = useCallback(async (files) => {
    const valid = [...files].filter(f => {
      if (!f.type.startsWith('image/')) return false
      if (f.size > maxSizeMB * 1024 * 1024) return false
      return true
    })
    const remaining = maxFiles - value.length
    const toAdd = valid.slice(0, remaining)
    const newImages = await Promise.all(toAdd.map(async (f, i) => ({
      id:     `local-${Date.now()}-${i}`,
      url:    await toDataUrl(f),
      order:  value.length + i,
      isMain: value.length === 0 && i === 0,
      file:   f,
      name:   f.name,
    })))
    const updated = [...value, ...newImages]
    onChange(updated)
    if (newImages.some(img => img.isMain) && onMainChange) {
      onMainChange(newImages.find(img => img.isMain)?.url || '')
    }
  }, [value, maxFiles, maxSizeMB, onChange, onMainChange])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setDragOver(false)
    addFiles(e.dataTransfer.files)
  }, [addFiles])

  const handleRemove = (id) => {
    const updated = value.filter(img => img.id !== id)
    if (updated.length > 0 && value.find(img => img.id === id)?.isMain) {
      updated[0] = { ...updated[0], isMain: true }
      if (onMainChange) onMainChange(updated[0].url)
    }
    onChange(updated)
  }

  const handleSetMain = (id) => {
    const updated = value.map(img => ({ ...img, isMain: img.id === id }))
    onChange(updated)
    if (onMainChange) onMainChange(value.find(img => img.id === id)?.url || '')
  }

  // Drag reorder
  const handleDragStart = (idx) => setDragIdx(idx)
  const handleDragDropOn = (idx) => {
    if (dragIdx === null || dragIdx === idx) return
    const arr = [...value]
    const [moved] = arr.splice(dragIdx, 1)
    arr.splice(idx, 0, moved)
    onChange(arr.map((img, i) => ({ ...img, order: i })))
    setDragIdx(null)
  }

  return (
    <div className="space-y-3">
      {/* Dropzone */}
      <motion.div
        onDragOver={e => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        animate={{ borderColor: dragOver ? '#18191d' : '#e5e7eb', backgroundColor: dragOver ? '#f9fafb' : '#ffffff' }}
        transition={{ duration: 0.15 }}
        className="border-2 border-dashed rounded-2xl p-8 flex flex-col items-center gap-3 cursor-pointer transition-colors"
      >
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors ${dragOver ? 'bg-neutral-900 text-white' : 'bg-gray-100 text-gray-400'}`}>
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
          </svg>
        </div>
        <div className="text-center">
          <p className="text-sm font-bold text-neutral-700">اسحب الصور هنا أو <span className="text-blue-500">اختر من جهازك</span></p>
          <p className="text-xs text-gray-400 mt-1">PNG, JPG, WEBP · حد أقصى {maxSizeMB}MB لكل صورة · {maxFiles} صور</p>
        </div>
        <input ref={inputRef} type="file" multiple accept="image/*" className="hidden"
          onChange={e => addFiles(e.target.files)} />
      </motion.div>

      {/* Preview grid */}
      {value.length > 0 && (
        <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2">
          <AnimatePresence>
            {value.map((img, idx) => (
              <motion.div
                key={img.id}
                layout
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                transition={{ duration: 0.2 }}
                draggable
                onDragStart={() => handleDragStart(idx)}
                onDragOver={e => e.preventDefault()}
                onDrop={() => handleDragDropOn(idx)}
                className={`relative group aspect-square rounded-xl overflow-hidden border-2 cursor-grab transition-all ${img.isMain ? 'border-neutral-900 ring-2 ring-neutral-900 ring-offset-1' : 'border-gray-200 hover:border-gray-400'}`}
              >
                <img src={img.url} alt="" className="w-full h-full object-cover" />

                {/* Main badge */}
                {img.isMain && (
                  <span className="absolute top-1 right-1 bg-neutral-900 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-md">
                    رئيسية
                  </span>
                )}

                {/* Hover overlay */}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1">
                  {!img.isMain && (
                    <button onClick={() => handleSetMain(img.id)}
                      className="text-[9px] font-bold bg-white text-neutral-900 px-2 py-0.5 rounded-full hover:bg-gray-100 transition-colors">
                      رئيسية
                    </button>
                  )}
                  <button onClick={() => handleRemove(img.id)}
                    className="text-[9px] font-bold bg-red-500 text-white px-2 py-0.5 rounded-full hover:bg-red-600 transition-colors">
                    حذف
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Add more */}
          {value.length < maxFiles && (
            <motion.button
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              onClick={() => inputRef.current?.click()}
              className="aspect-square rounded-xl border-2 border-dashed border-gray-200 hover:border-neutral-400 flex items-center justify-center text-gray-400 hover:text-neutral-600 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M12 4v16m8-8H4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
              </svg>
            </motion.button>
          )}
        </div>
      )}

      {value.length > 0 && (
        <p className="text-[11px] text-gray-400">
          {value.length} / {maxFiles} صورة · اسحب لإعادة الترتيب · اضغط "رئيسية" لتحديد الصورة الرئيسية
        </p>
      )}
    </div>
  )
}
