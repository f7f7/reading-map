/**
 * 国家选择器（基础版）—— 阶段 4
 *
 * 苹果风格的轻量 popover：搜索框 + 可滚动列表。
 * - 显示所有可选国家（COUNTRY_LIST）
 * - 搜索：按中文名或国家代码过滤
 * - 当前国家高亮
 * - 键盘：↑/↓ 移动，Enter 确认，Esc 关闭
 *
 * 与 BookCard 共用 index.css 中的 --ui-* 设计 token，保持统一视觉语言。
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import { COUNTRY_LIST } from '../data/countries'
import './CountrySelector.css'

interface CountrySelectorProps {
  /** 当前生效的国家代码（高亮显示） */
  currentCode: string | null
  onSelect: (code: string) => void
  onClose: () => void
}

function CountrySelector({ currentCode, onSelect, onClose }: CountrySelectorProps) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const listRef = useRef<HTMLUListElement>(null)

  // 按中文名 / 代码过滤
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return COUNTRY_LIST
    return COUNTRY_LIST.filter(
      (c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q),
    )
  }, [query])

  // 搜索变化时把高亮重置到第一项；优先定位到当前国家
  useEffect(() => {
    if (!query) {
      const idx = filtered.findIndex((c) => c.code === currentCode)
      setActiveIndex(idx >= 0 ? idx : 0)
    } else {
      setActiveIndex(0)
    }
  }, [query, currentCode, filtered])

  // 高亮项滚动进可视区域
  useEffect(() => {
    const list = listRef.current
    if (!list) return
    const active = list.children[activeIndex] as HTMLElement | undefined
    active?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => Math.min(i + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const picked = filtered[activeIndex]
      if (picked) onSelect(picked.code)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    }
  }

  return (
    <div className="country-selector" onClick={(e) => e.stopPropagation()}>
      <input
        className="country-selector__search"
        type="text"
        placeholder="搜索国家"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={handleKeyDown}
        autoFocus
      />
      <ul className="country-selector__list" ref={listRef}>
        {filtered.length === 0 ? (
          <li className="country-selector__empty">无匹配国家</li>
        ) : (
          filtered.map((c, i) => (
            <li
              key={c.code}
              className={
                'country-selector__item' +
                (c.code === currentCode ? ' is-current' : '') +
                (i === activeIndex ? ' is-active' : '')
              }
              onMouseEnter={() => setActiveIndex(i)}
              onClick={() => onSelect(c.code)}
            >
              <span className="country-selector__name">{c.name}</span>
              {c.code === currentCode && (
                <span className="country-selector__check" aria-hidden>
                  ✓
                </span>
              )}
            </li>
          ))
        )}
      </ul>
    </div>
  )
}

export default CountrySelector
