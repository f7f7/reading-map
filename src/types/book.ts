/**
 * Book 数据模型
 * 根据 PRD 5.1 章节定义
 *
 * 在 v0.1 中，Book 是一个可视化对象，而非管理条目。
 */

/**
 * 阅读状态
 * v0.1 仅支持 READ（读过），但数据结构预留扩展空间
 */
export type ReadingStatus = 'READ'

export interface Book {
  /** 唯一标识 */
  id: string

  /** 书名 */
  title: string

  /** 作者 */
  author: string

  /** 封面图像 URL */
  coverUrl: string

  /** ISBN（可选） */
  isbn?: string

  /** 语言（可选） */
  language?: string

  /** 出版社（可选） */
  publisher?: string

  /**
   * 系统推导的默认国家代码（ISO 3166-1 alpha-2）
   * 来源：API 返回的作者国籍或其他自动推导机制
   * 无法推导时为 null
   * 永久保存，用于支持"恢复默认定位"功能
   */
  systemCountryCode: string | null

  /**
   * 用户手动选择或修改后的国家代码（ISO 3166-1 alpha-2）
   * 用户未修改时为 null
   * 恢复默认定位时清空为 null
   */
  userCountryCode: string | null

  /** 阅读状态（v0.1 固定为 READ） */
  status: ReadingStatus

  /** 录入时间戳（Unix timestamp，毫秒），用于书籍层级排序（新书在上层） */
  addedAt: number
}
