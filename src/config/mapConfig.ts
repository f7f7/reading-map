/**
 * 地图缩放层级配置
 * 根据 PRD 7.2 章节定义
 */

// 低缩放级别：世界/大洲视图
export const ZOOM_LEVEL_LOW_MIN = 0
export const ZOOM_LEVEL_LOW_MAX = 3

// 中等缩放级别：国家视图
export const ZOOM_LEVEL_MEDIUM_MIN = 4
export const ZOOM_LEVEL_MEDIUM_MAX = 7

// 高缩放级别：国家细节视图
export const ZOOM_LEVEL_HIGH_MIN = 8

// 最大缩放限制（可以无限放大，但设置一个合理上限）
export const MAX_ZOOM = 15

// 初始视图配置
export const INITIAL_VIEW = {
  center: [0, 20] as [number, number], // [lng, lat] - 世界中心，稍微向北偏移
  zoom: 1.5,
}
