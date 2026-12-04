import { useState, useRef, useEffect, useMemo } from 'react'
import { EMOJI_CATEGORIES, PRESET_EMOJIS } from '../data/emojiPalette'

interface EmojiLauncherProps {
  targetPlayerName: string
  recentEmoji?: string | null
  onThrow: (emoji: string) => void
  palettePlacement?: 'above' | 'below'
  paletteAlign?: 'center' | 'left' | 'right'
  onPaletteOpenChange?: (open: boolean) => void
}

const EmojiLauncher = ({
  targetPlayerName,
  recentEmoji = null,
  onThrow,
  palettePlacement = 'below',
  paletteAlign = 'center',
  onPaletteOpenChange,
}: EmojiLauncherProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState<string>('all')
  const containerRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  const showRecentChip = Boolean(recentEmoji && !PRESET_EMOJIS.includes(recentEmoji))

  const setPaletteOpen = (next: boolean) => {
    setIsOpen(next)
    onPaletteOpenChange?.(next)
  }

  useEffect(() => {
    if (!isOpen) return
    searchInputRef.current?.focus()

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
        onPaletteOpenChange?.(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        setIsOpen(false)
        onPaletteOpenChange?.(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onPaletteOpenChange])

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (query) {
      return EMOJI_CATEGORIES.map((category) => ({
        ...category,
        emojis: category.emojis.filter(
          (item) => item.emoji.includes(query) || item.keywords.toLowerCase().includes(query),
        ),
      })).filter((category) => category.emojis.length > 0)
    }
    if (activeCategory === 'all') return EMOJI_CATEGORIES
    return EMOJI_CATEGORIES.filter((category) => category.id === activeCategory)
  }, [search, activeCategory])

  const handleQuickThrow = (emoji: string) => {
    onThrow(emoji)
  }

  const handlePickFromPalette = (emoji: string) => {
    onThrow(emoji)
    setPaletteOpen(false)
    setSearch('')
  }

  const verticalPositionClass =
    palettePlacement === 'above' ? 'bottom-full pb-1.5' : 'top-full pt-1.5'

  const horizontalPositionClass =
    paletteAlign === 'left'
      ? 'left-0'
      : paletteAlign === 'right'
        ? 'right-0'
        : 'left-1/2 -translate-x-1/2'

  return (
    <div
      ref={containerRef}
      className="relative inline-block"
      data-testid="emoji-launcher"
    >
      <div
        role="toolbar"
        aria-label={`Throw emoji at ${targetPlayerName}`}
        className="flex items-center gap-1 rounded-full border border-gray-700 bg-gray-800/95 px-2 py-1 shadow-xl backdrop-blur-xs"
      >
        {PRESET_EMOJIS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => handleQuickThrow(emoji)}
            aria-label={`Throw ${emoji} at ${targetPlayerName}`}
            title={`Throw ${emoji} at ${targetPlayerName}`}
            className="flex h-8 w-8 items-center justify-center rounded-full text-lg transition-transform hover:scale-125 hover:bg-gray-700 active:scale-95"
          >
            <span aria-hidden="true">{emoji}</span>
          </button>
        ))}

        {showRecentChip && recentEmoji && (
          <button
            type="button"
            onClick={() => handleQuickThrow(recentEmoji)}
            aria-label={`Throw ${recentEmoji} at ${targetPlayerName}`}
            title={`Throw ${recentEmoji} at ${targetPlayerName}`}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500/20 text-lg ring-1 ring-blue-400/60 transition-transform hover:scale-125 hover:bg-blue-500/30 active:scale-95"
          >
            <span aria-hidden="true">{recentEmoji}</span>
          </button>
        )}

        <div className="mx-0.5 h-5 w-px bg-gray-700" aria-hidden="true" />

        <button
          type="button"
          onClick={() => setPaletteOpen(!isOpen)}
          aria-label="More emojis"
          aria-expanded={isOpen}
          title="More emojis"
          className={`flex h-8 w-8 items-center justify-center rounded-full text-lg font-bold transition-colors ${
            isOpen
              ? 'bg-blue-500 text-white'
              : 'bg-gray-700 text-gray-200 hover:bg-gray-600 hover:text-white'
          }`}
        >
          +
        </button>
      </div>

      {isOpen && (
        <div className={`absolute z-40 ${verticalPositionClass} ${horizontalPositionClass}`}>
          <div
            role="dialog"
            aria-label="Emoji palette"
            className="w-80 overflow-hidden rounded-xl border border-gray-700 bg-gray-800 shadow-2xl sm:w-96"
          >
            {/* Search bar */}
            <div className="border-b border-gray-700 p-2.5">
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search emojis..."
                aria-label="Search emojis"
                className="w-full rounded-lg border border-gray-600 bg-gray-900 px-3 py-1.5 text-sm text-white placeholder-gray-400 focus:border-blue-400 focus:outline-hidden"
              />
            </div>

            {/* Category tabs */}
            <div className="flex items-center gap-1 overflow-x-auto border-b border-gray-700 px-2 py-1.5">
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('all')
                  setSearch('')
                }}
                className={`shrink-0 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                  activeCategory === 'all' && !search
                    ? 'bg-blue-500/25 text-blue-300 ring-1 ring-blue-400/60'
                    : 'text-gray-400 hover:bg-gray-700 hover:text-white'
                }`}
              >
                All
              </button>
              {EMOJI_CATEGORIES.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => {
                    setActiveCategory(category.id)
                    setSearch('')
                  }}
                  title={category.label}
                  aria-label={category.label}
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-base transition-colors ${
                    activeCategory === category.id && !search
                      ? 'bg-blue-500/25 ring-1 ring-blue-400/60'
                      : 'hover:bg-gray-700'
                  }`}
                >
                  <span aria-hidden="true">{category.icon}</span>
                </button>
              ))}
            </div>

            {/* Scrollable emoji grid */}
            <div className="max-h-60 overflow-y-auto p-2.5">
              {filteredCategories.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-400">No emojis found</p>
              ) : (
                filteredCategories.map((category) => (
                  <div key={category.id} className="mb-3 last:mb-0">
                    <div className="mb-1.5 px-1 text-[11px] font-semibold tracking-wider text-gray-400 uppercase">
                      {category.label}
                    </div>
                    <div className="grid grid-cols-8 gap-1">
                      {category.emojis.map((item) => (
                        <button
                          key={`${category.id}-${item.emoji}`}
                          type="button"
                          onClick={() => handlePickFromPalette(item.emoji)}
                          aria-label={`Emoji ${item.emoji}`}
                          title={item.keywords.split(' ').slice(0, 3).join(' ')}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-xl transition-transform hover:scale-125 hover:bg-gray-700 active:scale-95"
                        >
                          <span aria-hidden="true">{item.emoji}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default EmojiLauncher
