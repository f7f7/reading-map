import { useEffect, useMemo, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import {
  MAX_ZOOM,
  INITIAL_VIEW,
  ZOOM_LEVEL_LOW_MAX,
  ZOOM_LEVEL_HIGH_MIN,
} from '../config/mapConfig'
import { renderBookMarkers } from '../map/bookMarkers'
import { layoutBooks } from '../utils/bookLayout'
import type { Book } from '../types/book'
import BookCard from './BookCard'
import './Map.css'

// 从环境变量获取 Maptiler API Key
const MAPTILER_API_KEY = import.meta.env.VITE_MAPTILER_API_KEY

interface MapProps {
  books: Book[]
  onUpdateBook: (id: string, patch: Partial<Book>) => void
}

function Map({ books, onUpdateBook }: MapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const markersRef = useRef<maplibregl.Marker[]>([])

  const [mapReady, setMapReady] = useState(false)
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null)

  // 排布结果：markers 与 卡片定位 复用同一份坐标，避免不一致
  const positioned = useMemo(() => layoutBooks(books), [books])
  const selected = positioned.find((p) => p.book.id === selectedBookId) ?? null

  // 初始化地图（仅一次）
  useEffect(() => {
    if (!MAPTILER_API_KEY) {
      console.error('Maptiler API Key not found. Please set VITE_MAPTILER_API_KEY in .env file.')
      return
    }
    if (!mapContainerRef.current) return

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: `https://api.maptiler.com/maps/01a02491-cc2e-70e5-ac00-4251d88d1bfb/style.json?key=${MAPTILER_API_KEY}`,
      center: INITIAL_VIEW.center,
      zoom: INITIAL_VIEW.zoom,
      maxZoom: MAX_ZOOM,
    })
    mapRef.current = map

    map.on('load', () => {
      setupZoomBasedLabels(map)
      setMapReady(true)
    })

    map.on('zoom', () => updateLabelsVisibility(map))

    // 点击地图空白处（非封面）关闭信息卡片
    map.on('click', () => setSelectedBookId(null))

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  // 书籍变化 / 地图就绪 → 重建封面 Marker
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return

    markersRef.current.forEach((m) => m.remove())
    markersRef.current = renderBookMarkers(map, positioned, (id) => setSelectedBookId(id))

    return () => {
      markersRef.current.forEach((m) => m.remove())
      markersRef.current = []
    }
  }, [positioned, mapReady])

  // 选中书籍 → 进入「聚焦态」：把书移到屏幕中心、缩放锁定在书、拖动即关闭。
  // 卡片本身由 CSS 固定在屏幕正中，不再跟随投影，从根本上避免出界与漂移。
  useEffect(() => {
    const map = mapRef.current
    if (!map || !selected) return
    const coordinate = selected.coordinate

    // 1) 把书平滑移到屏幕中心
    map.easeTo({ center: coordinate, duration: 300 })

    // 2) 缩放时以书为中心（忽略光标）：zoom 事件里重置 center 到书。
    //    setCenter 只触发 move、不触发 zoom，无递归。
    const keepCentered = () => map.setCenter(coordinate)
    map.on('zoom', keepCentered)

    // 3) 用户拖动地图 → 关闭卡片（符合“点地图关卡片”）
    const closeOnDrag = () => setSelectedBookId(null)
    map.on('dragstart', closeOnDrag)

    return () => {
      map.off('zoom', keepCentered)
      map.off('dragstart', closeOnDrag)
    }
  }, [selected])

  return (
    <div className="map-wrapper">
      <div ref={mapContainerRef} className="map-container" />
      {selected && (
        <BookCard
          book={selected.book}
          onClose={() => setSelectedBookId(null)}
          onUpdate={(patch) => onUpdateBook(selected.book.id, patch)}
        />
      )}
    </div>
  )
}

/**
 * 根据 zoom level 设置标签显示规则
 */
function setupZoomBasedLabels(map: maplibregl.Map) {
  updateLabelsVisibility(map)
}

/**
 * 根据当前 zoom level 更新标签可见性
 *
 * PRD 7.2 规则：
 * - 0-3: 显示大洲名称，隐藏国家名称
 * - 4-7: 显示国家名称
 * - 8+: 显示国家名称，不显示城市名称
 */
function updateLabelsVisibility(map: maplibregl.Map) {
  const zoom = map.getZoom()
  const style = map.getStyle()

  if (!style || !style.layers) return

  style.layers.forEach((layer: maplibregl.LayerSpecification) => {
    // 处理国家标签
    if (layer.id.includes('country-label')) {
      if (zoom <= ZOOM_LEVEL_LOW_MAX) {
        map.setLayoutProperty(layer.id, 'visibility', 'none')
      } else {
        map.setLayoutProperty(layer.id, 'visibility', 'visible')
      }
    }

    // 处理城市标签（永远隐藏）
    if (
      layer.id.includes('place-city') ||
      layer.id.includes('place-town') ||
      layer.id.includes('place-village') ||
      layer.id.includes('settlement-label')
    ) {
      map.setLayoutProperty(layer.id, 'visibility', 'none')
    }

    // 处理大洲标签
    if (layer.id.includes('continent-label')) {
      if (zoom <= ZOOM_LEVEL_LOW_MAX) {
        map.setLayoutProperty(layer.id, 'visibility', 'visible')
      } else if (zoom >= ZOOM_LEVEL_HIGH_MIN) {
        map.setLayoutProperty(layer.id, 'visibility', 'none')
      }
    }
  })
}

export default Map
