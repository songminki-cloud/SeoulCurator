import { db } from '@/lib/db'
import { DEFAULT_LOCALE, type Locale } from '@/lib/locale'

/**
 * 콘텐츠 번역 조회.
 *
 * 한국어는 본체 테이블에 있고 나머지는 translations 테이블에 있다
 * (DECISIONS.md D-13-1). 번역이 없는 필드는 **한국어 원문으로 폴백**한다 —
 * 빈 값을 내보내지 않는다.
 */
export type TranslationKey = `${string}:${string}:${string}`

export type TranslationMap = Map<TranslationKey, string>

function key(entityType: string, entityId: string, field: string): TranslationKey {
  return `${entityType}:${entityId}:${field}`
}

/** 여러 엔티티의 번역을 한 번에 읽는다. N+1을 만들지 않는다. */
export async function loadTranslations(
  locale: Locale,
  refs: Array<{ entityType: string; entityId: string }>,
): Promise<TranslationMap> {
  const map: TranslationMap = new Map()
  if (locale === DEFAULT_LOCALE || refs.length === 0) return map

  const byType = new Map<string, string[]>()
  for (const ref of refs) {
    const ids = byType.get(ref.entityType) ?? []
    ids.push(ref.entityId)
    byType.set(ref.entityType, ids)
  }

  const rows = await db.translations.findMany({
    where: {
      locale,
      OR: [...byType.entries()].map(([entityType, entityIds]) => ({
        entity_type: entityType,
        entity_id: { in: entityIds },
      })),
    },
    select: { entity_type: true, entity_id: true, field: true, value: true },
  })

  for (const row of rows) {
    map.set(key(row.entity_type, row.entity_id, row.field), row.value)
  }
  return map
}

/** 번역이 있으면 그것을, 없으면 한국어 원문을 돌려준다. */
export function pick(
  map: TranslationMap,
  entityType: string,
  entityId: string,
  field: string,
  korean: string,
): string {
  return map.get(key(entityType, entityId, field)) ?? korean
}

export function pickOptional(
  map: TranslationMap,
  entityType: string,
  entityId: string,
  field: string,
  korean: string | null,
): string | null {
  return map.get(key(entityType, entityId, field)) ?? korean
}
