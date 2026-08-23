/**
 * Wikidata 作者国籍推导 —— 阶段 5
 *
 * 职责：给定作者名，尝试推导其国籍并返回 ISO 3166-1 alpha-2 国家代码。
 *
 * 用途：生成 Book.systemCountryCode（PRD 6.1 的「方案 B」）。
 *
 * 重要边界（见阶段 5 prompt）：
 * - 推导是「辅助信息」，不是添加书籍的必要条件
 * - 任何失败（网络 / 超时 / 无匹配 / 无国籍）都返回 null，绝不抛出、不阻塞
 * - 不做复杂的作者实体消歧：取搜索结果中第一个「人类且有国籍」的候选；
 *   无法可靠判断时返回 null，不猜测国籍
 *
 * 实现：使用 Wikidata Action API（支持 CORS，origin=*），三步：
 *   1. wbsearchentities  按作者名搜索候选实体
 *   2. wbgetentities     取候选 claims，筛出 P31=Q5（人类）且有 P27（国籍）者
 *   3. wbgetentities     把国籍实体（国家 QID）解析为 P297（ISO alpha-2）
 */

const API = 'https://www.wikidata.org/w/api.php'

/** 属性 / 实体常量 */
const P_INSTANCE_OF = 'P31'
const Q_HUMAN = 'Q5'
const P_CITIZENSHIP = 'P27'
const P_ISO_ALPHA2 = 'P297'

/** 整个推导过程的超时（毫秒），避免慢网络长时间占用 */
const TIMEOUT_MS = 8000

interface WdClaimValueId {
  mainsnak?: { datavalue?: { value?: { id?: string } } }
}
interface WdClaimValueString {
  mainsnak?: { datavalue?: { value?: string } }
}
interface WdEntity {
  claims?: Record<string, (WdClaimValueId & WdClaimValueString)[]>
}
interface WdEntitiesResponse {
  entities?: Record<string, WdEntity>
}
interface WdSearchResponse {
  search?: { id?: string }[]
}

/** 构造带公共参数的 API URL */
function buildUrl(params: Record<string, string>): string {
  const usp = new URLSearchParams({ format: 'json', origin: '*', ...params })
  return `${API}?${usp.toString()}`
}

async function fetchJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`Wikidata 请求失败（${res.status}）`)
  return (await res.json()) as T
}

/** 从一个实体的某属性中提取所有引用实体的 QID */
function extractEntityIds(entity: WdEntity | undefined, property: string): string[] {
  const claims = entity?.claims?.[property]
  if (!claims) return []
  return claims
    .map((c) => c.mainsnak?.datavalue?.value?.id)
    .filter((id): id is string => typeof id === 'string')
}

/**
 * 推导作者国籍。
 *
 * @param author 作者名（建议使用原始/英文名以提高命中率，但中文名亦可尝试）
 * @returns ISO 3166-1 alpha-2 国家代码（大写），无法可靠确定时返回 null
 */
export async function deriveAuthorCountry(author: string): Promise<string | null> {
  const name = author.trim()
  if (!name) return null

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

  try {
    // 1. 搜索候选实体
    const searchUrl = buildUrl({
      action: 'wbsearchentities',
      search: name,
      language: 'en',
      uselang: 'en',
      type: 'item',
      limit: '5',
    })
    const search = await fetchJson<WdSearchResponse>(searchUrl, controller.signal)
    const candidateIds = (search.search ?? [])
      .map((s) => s.id)
      .filter((id): id is string => typeof id === 'string')
    if (candidateIds.length === 0) return null

    // 2. 取候选 claims，找第一个「人类且有国籍」的候选
    const entitiesUrl = buildUrl({
      action: 'wbgetentities',
      ids: candidateIds.join('|'),
      props: 'claims',
    })
    const entitiesRes = await fetchJson<WdEntitiesResponse>(entitiesUrl, controller.signal)
    const entities = entitiesRes.entities ?? {}

    let citizenshipQids: string[] = []
    for (const id of candidateIds) {
      const entity = entities[id]
      const isHuman = extractEntityIds(entity, P_INSTANCE_OF).includes(Q_HUMAN)
      if (!isHuman) continue
      const qids = extractEntityIds(entity, P_CITIZENSHIP)
      if (qids.length > 0) {
        citizenshipQids = qids
        break
      }
    }
    if (citizenshipQids.length === 0) return null

    // 3. 把国籍实体解析为 ISO alpha-2（取第一个能解析出代码的）
    const countryUrl = buildUrl({
      action: 'wbgetentities',
      ids: citizenshipQids.join('|'),
      props: 'claims',
    })
    const countryRes = await fetchJson<WdEntitiesResponse>(countryUrl, controller.signal)
    const countryEntities = countryRes.entities ?? {}

    for (const qid of citizenshipQids) {
      const iso = countryEntities[qid]?.claims?.[P_ISO_ALPHA2]?.[0]?.mainsnak?.datavalue?.value
      if (typeof iso === 'string' && iso.length === 2) {
        return iso.toUpperCase()
      }
    }
    return null
  } catch {
    // 网络错误 / 超时 / 结构异常 —— 一律降级为 null，绝不阻塞添加流程
    return null
  } finally {
    clearTimeout(timer)
  }
}
