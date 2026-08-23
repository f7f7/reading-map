/**
 * 书籍数据状态管理 Hook
 *
 * 职责：
 * - 应用启动时从 localStorage 加载书籍数据
 * - 若本地为空且提供了 seed，则播种初始数据并持久化（阶段 4：把 hardcode 书籍
 *   变为真实、可编辑、可持久化的数据；阶段 5 接入 API 后移除 seed）
 * - 提供应用内部可用的书籍状态
 * - 提供 updateBook 局部更新（如修改定位），自动持久化到 localStorage
 */

import { useCallback, useEffect, useState } from 'react'
import type { Book } from '../types/book'
import { loadBooks, saveBooks } from '../storage/bookStorage'

export function useBooks(seed?: Book[]) {
  const [books, setBooksState] = useState<Book[]>([])

  // 应用启动时加载已有数据；本地为空时用 seed 播种一次
  useEffect(() => {
    const loaded = loadBooks()
    if (loaded.length === 0 && seed && seed.length > 0) {
      saveBooks(seed)
      setBooksState(seed)
    } else {
      setBooksState(loaded)
    }
    // seed 仅在首次挂载时用于播种，无需纳入依赖
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 整体替换并同步持久化
  const setBooks = useCallback((next: Book[]) => {
    setBooksState(next)
    saveBooks(next)
  }, [])

  // 局部更新单本书（如修改 userCountryCode），并同步持久化
  const updateBook = useCallback((id: string, patch: Partial<Book>) => {
    setBooksState((prev) => {
      const next = prev.map((b) => (b.id === id ? { ...b, ...patch } : b))
      saveBooks(next)
      return next
    })
  }, [])

  // 追加一本新书（阶段 5：添加书籍流程），并同步持久化
  const addBook = useCallback((book: Book) => {
    setBooksState((prev) => {
      const next = [...prev, book]
      saveBooks(next)
      return next
    })
  }, [])

  return { books, setBooks, updateBook, addBook }
}
