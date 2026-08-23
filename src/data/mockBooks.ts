/**
 * Mock 书籍数据 —— 仅用于阶段 3 PoC
 *
 * ⚠️ 重要：
 * - 这些数据仅用于验证地图渲染与排布效果
 * - 不会写入 localStorage，不影响用户真实数据
 * - 阶段 4+ 将改为从 useBooks（真实数据）获取
 *
 * 覆盖国家：RU / CO / MY / IT(×3) / HR / JP / US / CN
 * 其中意大利 3 本（那不勒斯系列）用于验证同一国家多本书的错位与层级。
 */

import type { Book } from '../types/book'

/** 占位封面（picsum 稳定 seed 图），真实封面将在阶段 5 通过书籍 API 接入 */
function cover(seed: string): string {
  return `https://picsum.photos/seed/${seed}/200/300`
}

/** 便捷生成时间戳 */
function at(date: string): number {
  return new Date(date).getTime()
}

export const MOCK_BOOKS: Book[] = [
  {
    id: 'mock-master-margarita',
    title: '大师与玛格丽特',
    author: '米哈伊尔·布尔加科夫',
    coverUrl: cover('master-margarita'),
    systemCountryCode: 'RU',
    userCountryCode: null,
    status: 'READ',
    addedAt: at('2025-04-02'),
  },
  {
    id: 'mock-cien-anos',
    title: '百年孤独',
    author: '加西亚·马尔克斯',
    coverUrl: cover('cien-anos'),
    systemCountryCode: 'CO',
    userCountryCode: null,
    status: 'READ',
    addedAt: at('2025-05-11'),
  },
  {
    id: 'mock-liusudi',
    title: '流俗地',
    author: '黎紫书',
    coverUrl: cover('liusudi'),
    systemCountryCode: 'MY',
    userCountryCode: null,
    status: 'READ',
    addedAt: at('2025-06-18'),
  },
  // —— 那不勒斯系列（意大利 3 本，按阅读顺序时间递增，验证新书在上层）——
  {
    id: 'mock-brilliant-friend',
    title: '我的天才女友',
    author: '埃莱娜·费兰特',
    coverUrl: cover('brilliant-friend'),
    systemCountryCode: 'IT',
    userCountryCode: null,
    status: 'READ',
    addedAt: at('2025-01-10'),
  },
  {
    id: 'mock-new-name',
    title: '新名字的故事',
    author: '埃莱娜·费兰特',
    coverUrl: cover('new-name'),
    systemCountryCode: 'IT',
    userCountryCode: null,
    status: 'READ',
    addedAt: at('2025-02-15'),
  },
  {
    id: 'mock-those-who-leave',
    title: '离开的，留下的',
    author: '埃莱娜·费兰特',
    coverUrl: cover('those-who-leave'),
    systemCountryCode: 'IT',
    userCountryCode: null,
    status: 'READ',
    addedAt: at('2025-03-20'),
  },
  {
    id: 'mock-surrender-museum',
    title: '无条件投降博物馆',
    author: '杜布拉夫卡·乌格雷西奇',
    coverUrl: cover('surrender-museum'),
    systemCountryCode: 'HR',
    userCountryCode: null,
    status: 'READ',
    addedAt: at('2025-07-01'),
  },
  {
    id: 'mock-snow-country',
    title: '雪国',
    author: '川端康成',
    coverUrl: cover('snow-country'),
    systemCountryCode: 'JP',
    userCountryCode: null,
    status: 'READ',
    addedAt: at('2025-03-28'),
  },
  {
    id: 'mock-gatsby',
    title: '了不起的盖茨比',
    author: '菲茨杰拉德',
    coverUrl: cover('gatsby'),
    systemCountryCode: 'US',
    userCountryCode: null,
    status: 'READ',
    addedAt: at('2025-05-30'),
  },
  {
    id: 'mock-dream-red-chamber',
    title: '红楼梦',
    author: '曹雪芹',
    coverUrl: cover('dream-red-chamber'),
    systemCountryCode: 'CN',
    userCountryCode: null,
    status: 'READ',
    addedAt: at('2025-06-05'),
  },
]

/**
 * 生成同一国家 N 本书 —— 仅用于阶段 4 排布算法的高密度可视化验证
 *
 * 用法：在 URL 加 `?density=8`（或 20 / 30）即可用生成的书籍替换真实数据，
 * 用于观察 8 / 20 / 30 本在同一国家的错位、层级与遮挡表现。
 * 这些书籍仅存在于内存，不写入 localStorage，不影响真实数据。
 */
export function generateDensityTestBooks(count: number, countryCode = 'IT'): Book[] {
  const base = at('2025-01-01')
  return Array.from({ length: count }, (_, i) => ({
    id: `density-${i}`,
    title: `测试书 ${i + 1}`,
    author: '密度测试',
    coverUrl: cover(`density-${i}`),
    systemCountryCode: countryCode,
    userCountryCode: null,
    status: 'READ' as const,
    // addedAt 递增：序号越大越新，用于验证「新书在上层」
    addedAt: base + i * 86400000,
  }))
}
