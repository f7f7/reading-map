/**
 * 书籍定位工具函数
 * 根据 PRD 5.1.3 和 6.1 章节定义
 */

import type { Book } from '../types/book'

/**
 * 获取书籍当前用于地图展示的国家代码
 *
 * PRD 优先级规则：
 *   userCountryCode ?? systemCountryCode ?? null
 *
 * 1. 有 userCountryCode → 使用它（用户手动选择/修改）
 * 2. 否则有 systemCountryCode → 使用它（系统推导的默认值）
 * 3. 两者都没有 → null（需要用户选择）
 *
 * @param book 书籍
 * @returns 当前生效的国家代码，或 null
 */
export function getActiveCountryCode(book: Book): string | null {
  return book.userCountryCode ?? book.systemCountryCode ?? null
}
