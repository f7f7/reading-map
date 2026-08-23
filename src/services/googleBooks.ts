/**
 * Google Books API 集成 —— 阶段 5
 *
 * 职责：
 * - 调用 Google Books Volumes 搜索接口
 * - 将 API 原始 response 转换为应用内部使用的 BookSearchResult（转换层）
 *
 * 设计原则（见阶段 5 prompt）：
 * - API 原始字段不直接散落到 UI，统一在此转换
 * - 缺失的可选字段使用安全 fallback（不存在则省略 / null）
 * - 不修改 Book 数据模型来适应 API
 *
 * API 说明：
 * - 端点：https://www.googleapis.com/books/v1/volumes?q=<query>
 * - 公共搜索无需 API Key（有匿名调用频率限制）
 * - 返回 volumeInfo 中包含 title / authors / publisher / publishedDate /
 *   industryIdentifiers(ISBN) / imageLinks(封面) / language
 */

/**
 * 搜索结果（转换层输出）—— 供添加书籍 UI 使用。
 * 这是「经过明确转换」的中间形态，不是 Book，也不是 API 原始 response。
 */
export interface BookSearchResult {
  /** Google Books volume id（仅用于 React key 与去重，不写入 Book） */
  id: string
  title: string
  /** 作者展示字符串（多作者以「, 」连接）；缺失时为空串 */
  author: string
  /** 首位作者，用于作者国籍推导；缺失时为 null */
  primaryAuthor: string | null
  /** 封面 URL（https）；无封面时为 null */
  coverUrl: string | null
  /** ISBN（优先 ISBN-13）；缺失时为 undefined */
  isbn?: string
  /** 语言代码（如 "en" / "ja"）；缺失时为 undefined */
  language?: string
  /** 出版社；缺失时为 undefined */
  publisher?: string
  /** 出版年份/日期（用于版本信息展示）；缺失时为 undefined */
  publishedDate?: string
}

/** Google Books API 原始类型（仅声明我们读取的字段） */
interface GoogleVolume {
  id: string
  volumeInfo?: {
    title?: string
    subtitle?: string
    authors?: string[]
    publisher?: string
    publishedDate?: string
    language?: string
    industryIdentifiers?: { type?: string; identifier?: string }[]
    imageLinks?: { smallThumbnail?: string; thumbnail?: string }
  }
}

interface GoogleVolumesResponse {
  totalItems?: number
  items?: GoogleVolume[]
}

const ENDPOINT = 'https://www.googleapis.com/books/v1/volumes'

/**
 * 可选的 Google Books API Key（.env: VITE_GOOGLE_BOOKS_API_KEY）。
 * 匿名调用共享按 IP 的很小配额，容易触发 429 限流；配置 Key 后配额显著提高。
 * 未配置时仍可匿名调用（够个人轻量使用）。
 */
const API_KEY = import.meta.env.VITE_GOOGLE_BOOKS_API_KEY as string | undefined

/**
 * 从 industryIdentifiers 中提取 ISBN，优先 ISBN-13。
 */
function pickIsbn(ids?: { type?: string; identifier?: string }[]): string | undefined {
  if (!ids || ids.length === 0) return undefined
  const isbn13 = ids.find((i) => i.type === 'ISBN_13')?.identifier
  const isbn10 = ids.find((i) => i.type === 'ISBN_10')?.identifier
  return isbn13 ?? isbn10 ?? ids[0]?.identifier ?? undefined
}

/**
 * 提取封面 URL：优先 thumbnail，其次 smallThumbnail。
 * Google 返回的是 http，统一升级为 https，避免混合内容被拦截。
 * 无封面时返回 null（不因为缺封面而阻止添加）。
 */
function pickCover(imageLinks?: { smallThumbnail?: string; thumbnail?: string }): string | null {
  const raw = imageLinks?.thumbnail ?? imageLinks?.smallThumbnail
  if (!raw) return null
  return raw.replace(/^http:\/\//i, 'https://')
}

/**
 * 将单个 API volume 转换为 BookSearchResult。
 * 对缺失字段做安全处理。
 */
function transformVolume(volume: GoogleVolume): BookSearchResult {
  const info = volume.volumeInfo ?? {}
  const authors = info.authors ?? []
  return {
    id: volume.id,
    title: info.title ?? '未知书名',
    author: authors.join(', '),
    primaryAuthor: authors[0] ?? null,
    coverUrl: pickCover(info.imageLinks),
    isbn: pickIsbn(info.industryIdentifiers),
    language: info.language,
    publisher: info.publisher,
    publishedDate: info.publishedDate,
  }
}

/**
 * 搜索书籍。
 *
 * @param query 搜索关键词（书名 / 作者等）
 * @param signal 可选 AbortSignal，用于取消过期请求
 * @returns 转换后的搜索结果数组（可能为空）
 * @throws 网络错误或 API 返回非 2xx 时抛出，调用方据此展示错误态
 */
export async function searchBooks(
  query: string,
  signal?: AbortSignal,
): Promise<BookSearchResult[]> {
  const q = query.trim()
  if (!q) return []

  let url = `${ENDPOINT}?q=${encodeURIComponent(q)}&maxResults=20&printType=books`
  if (API_KEY) url += `&key=${API_KEY}`

  const res = await fetch(url, { signal })
  if (!res.ok) {
    // 针对常见状态给出可读提示；429/403 多为匿名调用被限流
    if (res.status === 429 || res.status === 403) {
      throw new Error('搜索过于频繁，已被 Google Books 限流，请稍候几秒再试')
    }
    throw new Error(`Google Books API 请求失败（${res.status}）`)
  }

  const data = (await res.json()) as GoogleVolumesResponse
  const items = data.items ?? []
  return items.map(transformVolume)
}
