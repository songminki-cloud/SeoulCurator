'use client'

import { useActionState } from 'react'
import { extract, save, type ExtractState, type SaveState } from './actions'

const DISTRICTS = [
  '종로구','중구','용산구','성동구','광진구','동대문구','중랑구','성북구','강북구','도봉구',
  '노원구','은평구','서대문구','마포구','양천구','강서구','구로구','금천구','영등포구','동작구',
  '관악구','서초구','강남구','송파구','강동구',
]

const CATEGORIES: Array<[string, string]> = [
  ['popup', '팝업'],
  ['exhibition', '전시'],
  ['performance', '공연'],
  ['festival', '축제·행사'],
  ['market', '마켓'],
  ['seasonal', '시즌'],
  ['workshop', '교육·체험'],
  ['place', '장소'],
  ['other', '기타'],
]

const MISSING_LABEL: Record<string, string> = {
  title: '행사명',
  start_date: '시작일',
  end_date: '종료일',
  venue: '장소',
  image: '이미지',
}

export function EntryForm({ initialUrl = '' }: { initialUrl?: string }) {
  const [extracted, runExtract, extracting] = useActionState<ExtractState, FormData>(extract, {
    facts: null,
    error: null,
  })
  const [saved, runSave, saving] = useActionState<SaveState, FormData>(save, {
    error: null,
    savedSlug: null,
  })

  const facts = extracted.facts

  return (
    <>
      <form action={runExtract} className="entry-fetch">
        <label htmlFor="url">주최 페이지 주소</label>
        <div className="entry-fetch-row">
          <input
            id="url"
            name="url"
            type="url"
            placeholder="https://..."
            defaultValue={facts?.url ?? initialUrl}
            required
          />
          <button type="submit" disabled={extracting}>
            {extracting ? '읽는 중…' : '읽기'}
          </button>
        </div>
        <p className="entry-hint">
          읽어낸 값은 초안입니다. <strong>못 읽은 항목은 비워 둡니다</strong> — 그럴듯하게
          채우지 않습니다.
        </p>
        {extracted.error && <p className="queue-error">{extracted.error}</p>}
      </form>

      {facts && (
        <form action={runSave} className="entry-form">
          {facts.foundVia.length > 0 && (
            <p className="entry-found">읽은 곳: {facts.foundVia.join(', ')}</p>
          )}
          {facts.missing.length > 0 && (
            <p className="entry-missing">
              직접 채워야 함: {facts.missing.map((key) => MISSING_LABEL[key] ?? key).join(', ')}
            </p>
          )}

          <input type="hidden" name="officialUrl" value={facts.url} />
          <input type="hidden" name="imageUrl" value={facts.imageUrl ?? ''} />

          <label htmlFor="title">행사명</label>
          <input id="title" name="title" defaultValue={facts.title ?? ''} required />

          <label htmlFor="category">분류</label>
          <select id="category" name="category" defaultValue="popup">
            {CATEGORIES.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          <div className="entry-row">
            <div>
              <label htmlFor="startDate">시작일</label>
              <input id="startDate" name="startDate" type="date" defaultValue={facts.startDate ?? ''} required />
            </div>
            <div>
              <label htmlFor="endDate">종료일</label>
              <input id="endDate" name="endDate" type="date" defaultValue={facts.endDate ?? ''} required />
            </div>
          </div>

          <label htmlFor="venueName">장소</label>
          <input id="venueName" name="venueName" defaultValue={facts.venueName ?? ''} required />

          <label htmlFor="address">주소</label>
          <input id="address" name="address" defaultValue={facts.address ?? ''} />

          <div className="entry-row">
            <div>
              <label htmlFor="district">자치구</label>
              <select id="district" name="district" defaultValue="">
                <option value="">고르세요</option>
                {DISTRICTS.map((district) => (
                  <option key={district} value={district}>
                    {district}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="isFree">요금</label>
              <select id="isFree" name="isFree" defaultValue="">
                <option value="">모름</option>
                <option value="free">무료</option>
                <option value="paid">유료</option>
              </select>
            </div>
          </div>

          <label htmlFor="lat">
            좌표 <span className="entry-sub">지도에서 우클릭하면 위도, 경도 순으로 나옵니다</span>
          </label>
          <div className="entry-row">
            <input id="lat" name="lat" placeholder="위도 37.5445" required />
            <input name="lng" placeholder="경도 127.0557" required />
          </div>

          <label htmlFor="description">설명</label>
          <textarea id="description" name="description" rows={3} defaultValue={facts.description ?? ''} />

          <label htmlFor="note">확인 메모</label>
          <input id="note" name="note" placeholder="어디서 확인했는지. 근거 원장에 남습니다" />

          {saved.error && <p className="queue-error">{saved.error}</p>}
          {saved.savedSlug && (
            <p className="entry-saved">
              저장했습니다. <code>npm run propose</code> 를 돌리면 승인 큐에 올라옵니다.
            </p>
          )}

          <div className="queue-actions">
            <button type="submit" className="queue-approve" disabled={saving}>
              {saving ? '저장 중…' : '저장'}
            </button>
          </div>
        </form>
      )}
    </>
  )
}
