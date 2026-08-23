/**
 * 书籍信息卡片（极简 floating card）—— 阶段 4
 *
 * PRD 9.2：点击封面弹出，显示封面 / 书名 / 作者 / 当前定位国家 / 阅读状态，
 * 并提供「编辑定位」与条件显示的「恢复默认定位」。
 *
 * 视觉：轻量浮层，封面为主要视觉元素；与 CountrySelector 共用 --ui-* token。
 * 定位由父组件（Map）通过屏幕坐标 x/y 传入，卡片锚定在书籍上方。
 */

import { useState } from 'react'
import type { Book } from '../types/book'
import { getActiveCountryCode } from '../utils/bookLocation'
import { getCountryName } from '../data/countries'
import CountrySelector from './CountrySelector'
import './BookCard.css'

interface BookCardProps {
  book: Book
  onClose: () => void
  onUpdate: (patch: Partial<Book>) => void
}

function BookCard({ book, onUpdate }: BookCardProps) {
  const [editing, setEditing] = useState(false)

  const activeCode = getActiveCountryCode(book)
  const countryName = activeCode ? getCountryName(activeCode) : '未定位'

  // 恢复默认定位：仅当有系统默认且用户已覆盖时显示
  const canReset = book.systemCountryCode !== null && book.userCountryCode !== null

  const handleSelectCountry = (code: string) => {
    onUpdate({ userCountryCode: code })
    setEditing(false)
  }

  const handleReset = () => {
    const defaultName = getCountryName(book.systemCountryCode)
    if (window.confirm(`恢复默认定位到「${defaultName}」？`)) {
      onUpdate({ userCountryCode: null })
    }
  }

  return (
    <div className="book-card" onClick={(e) => e.stopPropagation()}>
      <div className="book-card__body">
        {book.coverUrl ? (
          <img className="book-card__cover" src={book.coverUrl} alt={book.title} draggable={false} />
        ) : (
          <div className="book-card__cover book-card__cover--empty">
            <span>{book.title}</span>
          </div>
        )}
        <div className="book-card__info">
          <h3 className="book-card__title">{book.title}</h3>
          <p className="book-card__author">{book.author}</p>
          <div className="book-card__meta">
            <span className="book-card__country">{countryName}</span>
            <span className="book-card__dot">·</span>
            <span className="book-card__status">读过</span>
          </div>
        </div>
      </div>

      <div className="book-card__actions">
        <button className="book-card__btn" onClick={() => setEditing((v) => !v)}>
          编辑定位
        </button>
        {canReset && (
          <button className="book-card__btn book-card__btn--subtle" onClick={handleReset}>
            恢复默认定位
          </button>
        )}
      </div>

      {editing && (
        <div className="book-card__selector">
          <CountrySelector
            currentCode={activeCode}
            onSelect={handleSelectCountry}
            onClose={() => setEditing(false)}
          />
        </div>
      )}
    </div>
  )
}

export default BookCard
