/**
 * 书籍封面 Marker 渲染
 *
 * 技术选型：MapLibre Marker（自定义 DOM 元素）
 * 选择理由：
 * - DOM 元素为固定像素尺寸 → 封面视觉尺寸天然不随 zoom 变化（核心需求）
 * - Marker 锚定经纬度 → 自动跟随地图平移/缩放
 * - 可放任意 HTML（img + 标题），可直接绑定 click
 * - z-index 可控（新书在上层）
 * - 相比 Custom Layer（需 WebGL 编程）实现成本低
 */

import * as maplibregl from 'maplibre-gl'
import type { Book } from '../types/book'
import type { PositionedBook } from '../utils/bookLayout'
import { COVER_WIDTH_PX, COVER_HEIGHT_PX } from '../config/bookLayout'
import './bookMarkers.css'

/**
 * 将已排布的书籍渲染为地图上的封面 Marker
 *
 * 排布计算（layoutBooks）由调用方完成并传入，这样信息卡片定位等功能可以
 * 复用同一份坐标结果，避免重复计算或不一致。
 *
 * @param map MapLibre 地图实例
 * @param positioned 已排布的书籍（含坐标与层级）
 * @param onSelect 点击封面时的回调，传出被点击书籍的 id
 * @returns 已创建的 Marker 数组（供调用方在需要时清理）
 */
export function renderBookMarkers(
  map: maplibregl.Map,
  positioned: PositionedBook[],
  onSelect: (bookId: string) => void,
): maplibregl.Marker[] {
  return positioned.map(({ book, coordinate, zIndex }) => {
    const element = createCoverElement(book, zIndex, onSelect)
    return new maplibregl.Marker({ element, anchor: 'center' })
      .setLngLat(coordinate)
      .addTo(map)
  })
}

/**
 * 创建单本书的封面 DOM 元素
 */
function createCoverElement(
  book: Book,
  zIndex: number,
  onSelect: (bookId: string) => void,
): HTMLDivElement {
  const el = document.createElement('div')
  el.className = 'book-cover'
  el.style.zIndex = String(zIndex)
  // 封面尺寸通过 CSS 变量注入，保持与配置单一来源
  el.style.setProperty('--cover-w', `${COVER_WIDTH_PX}px`)
  el.style.setProperty('--cover-h', `${COVER_HEIGHT_PX}px`)

  // 内层容器：承载 hover 放大动画，与外层定位 transform 隔离
  const inner = document.createElement('div')
  inner.className = 'book-cover__inner'
  el.appendChild(inner)

  const img = document.createElement('img')
  img.className = 'book-cover__img'
  // 无封面时不设置 src（避免 broken icon），仅保留 CSS 占位底色 + 标题兜底
  if (book.coverUrl) {
    img.src = book.coverUrl
  } else {
    img.classList.add('book-cover__img--empty')
  }
  img.alt = book.title
  img.loading = 'lazy'
  img.draggable = false
  inner.appendChild(img)

  const title = document.createElement('span')
  title.className = 'book-cover__title'
  title.textContent = book.title
  inner.appendChild(title)

  // 点击封面 → 通知上层打开信息卡片
  el.addEventListener('click', (e) => {
    e.stopPropagation() // 避免冒泡到地图触发拖拽等
    onSelect(book.id)
  })

  return el
}
