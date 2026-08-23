/**
 * localStorage 持久化封装
 * 根据 PRD 15.3 章节定义
 *
 * - 使用浏览器 localStorage 保存阅读地图数据
 * - 数据以 JSON 格式序列化
 * - v0.1 不创建独立 JSON 数据库文件
 */

import type { Book } from '../types/book'

/** localStorage 存储键 */
const STORAGE_KEY = 'reading-map:books'

/**
 * 基础校验：判断一个值是否为形态合法的 Book
 * 用于过滤 localStorage 中损坏或格式异常的数据
 */
function isValidBook(value: unknown): value is Book {
  if (typeof value !== 'object' || value === null) return false
  const b = value as Record<string, unknown>

  return (
    typeof b.id === 'string' &&
    typeof b.title === 'string' &&
    typeof b.author === 'string' &&
    typeof b.coverUrl === 'string' &&
    (b.systemCountryCode === null || typeof b.systemCountryCode === 'string') &&
    (b.userCountryCode === null || typeof b.userCountryCode === 'string') &&
    b.status === 'READ' &&
    typeof b.addedAt === 'number'
  )
}

/**
 * 从 localStorage 加载所有书籍
 *
 * 处理以下异常情况：
 * - localStorage 中无数据 → 返回空数组
 * - JSON 解析失败 → 返回空数组
 * - 数据不是数组 → 返回空数组
 * - 数组中的非法条目 → 过滤掉
 *
 * @returns 书籍数组（始终返回有效数组，不会抛出异常）
 */
export function loadBooks(): Book[] {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (raw === null) return []

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    console.warn('[storage] Failed to parse books from localStorage, returning empty list.')
    return []
  }

  if (!Array.isArray(parsed)) {
    console.warn('[storage] Stored books data is not an array, returning empty list.')
    return []
  }

  return parsed.filter(isValidBook)
}

/**
 * 将所有书籍保存到 localStorage
 *
 * @param books 书籍数组
 */
export function saveBooks(books: Book[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(books))
  } catch (error) {
    console.error('[storage] Failed to save books to localStorage:', error)
  }
}
