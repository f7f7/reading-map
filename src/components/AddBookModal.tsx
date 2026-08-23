/**
 * 添加书籍弹窗 —— 阶段 5
 *
 * 完整流程：搜索书籍 → 查看结果 → 选择版本 → 确认/修改定位国家 → 添加。
 *
 * 设计：
 * - Apple Maps / Photos 风格轻量浮层，复用 index.css 的 --ui-* token
 * - 两步：'search'（搜索 + 结果列表）与 'confirm'（版本确认 + 国家定位）
 * - 搜索：idle / loading / error / empty / results 五种状态
 * - 国家定位：复用阶段 4 的 CountrySelector（不重造第二套）
 * - 作者国籍推导异步进行，失败/超时不阻塞：降级为「请手动选择」
 *
 * 定位规则（PRD 6.1 / 阶段 5 prompt 第 6 节）：
 * - systemCountryCode = 推导结果（可能为 null）
 * - 用户接受默认国家：userCountryCode = null
 * - 用户改选其他国家：userCountryCode = 用户选择
 * - 系统无法推导：systemCountryCode = null，userCountryCode = 用户手动选择
 */

import { useEffect, useRef, useState } from 'react'
import type { Book } from '../types/book'
import { searchBooks, type BookSearchResult } from '../services/googleBooks'
import { deriveAuthorCountry } from '../services/wikidata'
import { getCountryName } from '../data/countries'
import CountrySelector from './CountrySelector'
import './AddBookModal.css'

interface AddBookModalProps {
  onClose: () => void
  onAdd: (book: Book) => void
}

type SearchStatus = 'idle' | 'loading' | 'error' | 'empty' | 'results'

/** 组合版本信息展示串（出版社 · 年份 · 语言），无则返回空串 */
function editionLine(r: BookSearchResult): string {
  const parts = [r.publisher, r.publishedDate, r.language?.toUpperCase()].filter(
    (x): x is string => Boolean(x),
  )
  return parts.join(' · ')
}

function AddBookModal({ onClose, onAdd }: AddBookModalProps) {
  const [step, setStep] = useState<'search' | 'confirm'>('search')

  // —— 搜索态 ——
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<SearchStatus>('idle')
  const [results, setResults] = useState<BookSearchResult[]>([])
  const [errorMsg, setErrorMsg] = useState('')
  const searchAbortRef = useRef<AbortController | null>(null)

  // —— 确认态 ——
  const [selected, setSelected] = useState<BookSearchResult | null>(null)
  const [deriving, setDeriving] = useState(false)
  const [systemCode, setSystemCode] = useState<string | null>(null)
  // 用户当前选中的国家（初始为推导结果；推导失败时为 null 需手动选）
  const [chosenCode, setChosenCode] = useState<string | null>(null)

  // Esc 关闭
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // 组件卸载时中止进行中的搜索
  useEffect(() => () => searchAbortRef.current?.abort(), [])

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault()
    const q = query.trim()
    if (!q) return

    // 取消上一次未完成的搜索，避免结果错乱
    searchAbortRef.current?.abort()
    const controller = new AbortController()
    searchAbortRef.current = controller

    setStatus('loading')
    setErrorMsg('')
    try {
      const list = await searchBooks(q, controller.signal)
      if (controller.signal.aborted) return
      setResults(list)
      setStatus(list.length === 0 ? 'empty' : 'results')
    } catch (err) {
      if (controller.signal.aborted) return
      setErrorMsg(err instanceof Error ? err.message : '搜索失败，请重试')
      setStatus('error')
    }
  }

  const handleSelectResult = (r: BookSearchResult) => {
    setSelected(r)
    setStep('confirm')
    // 启动异步国籍推导（不阻塞 UI）
    setSystemCode(null)
    setChosenCode(null)
    if (r.primaryAuthor) {
      setDeriving(true)
      deriveAuthorCountry(r.primaryAuthor)
        .then((code) => {
          setSystemCode(code)
          // 仅在用户尚未手动改动时，用推导结果作为默认选中
          setChosenCode((prev) => prev ?? code)
        })
        .finally(() => setDeriving(false))
    }
  }

  const handleBack = () => {
    setStep('search')
    setSelected(null)
    setSystemCode(null)
    setChosenCode(null)
    setDeriving(false)
  }

  const handleConfirm = () => {
    if (!selected || !chosenCode) return
    // 定位规则：接受默认 → userCountryCode=null；否则保存用户选择
    const userCountryCode = systemCode !== null && chosenCode === systemCode ? null : chosenCode
    const book: Book = {
      id: crypto.randomUUID(),
      title: selected.title,
      author: selected.author,
      coverUrl: selected.coverUrl ?? '',
      isbn: selected.isbn,
      language: selected.language,
      publisher: selected.publisher,
      systemCountryCode: systemCode,
      userCountryCode,
      status: 'READ',
      addedAt: Date.now(),
    }
    onAdd(book)
    onClose()
  }

  return (
    <div className="add-book-overlay" onClick={onClose}>
      <div className="add-book" onClick={(e) => e.stopPropagation()}>
        <header className="add-book__header">
          {step === 'confirm' && (
            <button className="add-book__back" onClick={handleBack} aria-label="返回">
              ‹
            </button>
          )}
          <h2 className="add-book__title">{step === 'search' ? '添加书籍' : '确认书籍'}</h2>
          <button className="add-book__close" onClick={onClose} aria-label="关闭">
            ✕
          </button>
        </header>

        {step === 'search' ? (
          <div className="add-book__search">
            <form onSubmit={handleSearch}>
              <input
                className="add-book__input"
                type="text"
                placeholder="输入书名或作者搜索"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus
              />
            </form>

            <div className="add-book__results">
              {status === 'idle' && (
                <p className="add-book__hint">输入书名开始搜索</p>
              )}
              {status === 'loading' && (
                <p className="add-book__hint">搜索中…</p>
              )}
              {status === 'error' && (
                <div className="add-book__state">
                  <p className="add-book__hint">{errorMsg}</p>
                  <button className="add-book__retry" onClick={() => handleSearch()}>
                    重试
                  </button>
                </div>
              )}
              {status === 'empty' && (
                <p className="add-book__hint">未找到相关书籍</p>
              )}
              {status === 'results' &&
                results.map((r) => (
                  <button
                    key={r.id}
                    className="add-book__result"
                    onClick={() => handleSelectResult(r)}
                  >
                    <Cover url={r.coverUrl} title={r.title} className="add-book__result-cover" />
                    <div className="add-book__result-info">
                      <span className="add-book__result-title">{r.title}</span>
                      {r.author && (
                        <span className="add-book__result-author">{r.author}</span>
                      )}
                      {editionLine(r) && (
                        <span className="add-book__result-edition">{editionLine(r)}</span>
                      )}
                    </div>
                  </button>
                ))}
            </div>
          </div>
        ) : (
          selected && (
            <div className="add-book__confirm">
              <div className="add-book__detail">
                <Cover
                  url={selected.coverUrl}
                  title={selected.title}
                  className="add-book__detail-cover"
                />
                <div className="add-book__detail-info">
                  <h3 className="add-book__detail-title">{selected.title}</h3>
                  {selected.author && (
                    <p className="add-book__detail-author">{selected.author}</p>
                  )}
                  {editionLine(selected) && (
                    <p className="add-book__detail-edition">{editionLine(selected)}</p>
                  )}
                </div>
              </div>

              <div className="add-book__location">
                <div className="add-book__location-head">
                  <span className="add-book__location-label">定位国家</span>
                  <span className="add-book__location-value">
                    {chosenCode ? getCountryName(chosenCode) : '未选择'}
                  </span>
                </div>
                {deriving && (
                  <p className="add-book__hint add-book__hint--sm">正在推导作者国家…</p>
                )}
                {!deriving && systemCode === null && (
                  <p className="add-book__hint add-book__hint--sm">
                    无法自动确定作者国家，请手动选择。
                  </p>
                )}
                <div className="add-book__selector">
                  <CountrySelector
                    currentCode={chosenCode}
                    onSelect={(code) => setChosenCode(code)}
                    onClose={() => {}}
                  />
                </div>
              </div>

              <div className="add-book__actions">
                <button className="add-book__btn add-book__btn--subtle" onClick={handleBack}>
                  返回
                </button>
                <button
                  className="add-book__btn"
                  onClick={handleConfirm}
                  disabled={!chosenCode}
                >
                  添加
                </button>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  )
}

/** 封面展示：无封面时以占位块 + 书名兜底（不因缺封面而中断流程） */
function Cover({
  url,
  title,
  className,
}: {
  url: string | null
  title: string
  className: string
}) {
  if (!url) {
    return (
      <div className={`${className} add-book__cover--empty`}>
        <span>{title}</span>
      </div>
    )
  }
  return <img className={className} src={url} alt={title} draggable={false} />
}

export default AddBookModal
