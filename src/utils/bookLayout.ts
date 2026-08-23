/**
 * Layered Scatter 排布算法 —— 阶段 3 PoC
 *
 * 目标（PRD 第 8 章）：
 * - 同一国家的多本书围绕国家锚点错位散布
 * - 允许部分重叠，但不完全重叠
 * - 新书在上层，旧书在下层（按 addedAt）
 *
 * PoC 实现：黄金角螺旋（向日葵排布）
 * - 天然产生均匀、错位、不完全重叠的分布
 * - 确定性（相同输入 → 相同布局），无需随机数
 * - 简单，无需复杂碰撞检测
 */

import type { Book } from '../types/book'
import { getActiveCountryCode } from './bookLocation'
import { getCountryCoordinate, type Coordinate } from '../data/countryCoordinates'
import { SPREAD_RADIUS_DEG, MARKER_Z_BASE } from '../config/bookLayout'

/** 黄金角（弧度）≈ 137.5°，向日葵种子排布的核心 */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

export interface PositionedBook {
  book: Book
  /** 书籍在地图上的视觉锚点坐标 [lng, lat] */
  coordinate: Coordinate
  /** 堆叠层级：越大越靠上（新书更高） */
  zIndex: number
}

/**
 * 计算所有书籍在地图上的排布位置
 *
 * @param books 书籍列表
 * @returns 带坐标与层级的书籍列表；无有效定位的书籍会被跳过
 */
export function layoutBooks(books: Book[]): PositionedBook[] {
  // 1. 按当前生效国家分组
  const groups = new Map<string, Book[]>()
  for (const book of books) {
    const countryCode = getActiveCountryCode(book)
    if (!countryCode) {
      console.warn(`[layout] Book "${book.title}" has no active country, skipped.`)
      continue
    }
    if (!getCountryCoordinate(countryCode)) {
      console.warn(`[layout] Country "${countryCode}" has no coordinate, skipped "${book.title}".`)
      continue
    }
    const list = groups.get(countryCode)
    if (list) {
      list.push(book)
    } else {
      groups.set(countryCode, [book])
    }
  }

  // 2. 每个国家内做螺旋散布
  const result: PositionedBook[] = []
  for (const [countryCode, groupBooks] of groups) {
    const anchor = getCountryCoordinate(countryCode)!
    result.push(...layoutSingleCountry(groupBooks, anchor))
  }

  return result
}

/**
 * 对单个国家内的书籍做螺旋散布
 */
function layoutSingleCountry(books: Book[], anchor: Coordinate): PositionedBook[] {
  // 按 addedAt 升序：旧书在前（下层），新书在后（上层）
  const sorted = [...books].sort((a, b) => a.addedAt - b.addedAt)
  const n = sorted.length

  // 经度方向按纬度做视觉校正，避免高纬度国家横向被压扁
  const latRad = (anchor[1] * Math.PI) / 180
  const lngCorrection = Math.max(Math.cos(latRad), 0.2) // 下限防止极地除零

  return sorted.map((book, i) => {
    let coordinate: Coordinate

    if (n === 1) {
      // 单本书：直接落在国家锚点
      coordinate = [anchor[0], anchor[1]]
    } else {
      // 螺旋：半径随 sqrt 增长（均匀密度），角度按黄金角递增
      const radius = SPREAD_RADIUS_DEG * Math.sqrt(i / (n - 1))
      const angle = i * GOLDEN_ANGLE
      const dLat = radius * Math.sin(angle)
      const dLng = (radius * Math.cos(angle)) / lngCorrection
      coordinate = [anchor[0] + dLng, anchor[1] + dLat]
    }

    return {
      book,
      coordinate,
      zIndex: MARKER_Z_BASE + i, // i 越大（越新）层级越高
    }
  })
}
