/**
 * 书籍封面排布配置 —— 阶段 3 PoC
 *
 * 集中管理封面尺寸与散布参数，避免 magic numbers 散落各处。
 * 这些数值可按视觉效果调整。
 */

/** 封面在屏幕上的固定像素尺寸（不随地图 zoom 变化） */
export const COVER_WIDTH_PX = 48
export const COVER_HEIGHT_PX = 72

/**
 * 同一国家内书籍散布的最大半径（单位：经纬度「度」）
 *
 * 使用「度」而非像素，使得：
 * - 低 zoom：同国书籍在屏幕上聚集、可能重叠
 * - 高 zoom：随国家背景放大，书籍间隔自动增大
 * 这符合 PRD 7.2「背景增大 → 书籍 gap 增大」的视觉预期。
 */
export const SPREAD_RADIUS_DEG = 2.5

/** Marker z-index 基数（避免为 0） */
export const MARKER_Z_BASE = 1
