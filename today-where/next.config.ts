import type { NextConfig } from 'next'

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // typedRoutes는 켜지 않는다. 로케일 접두사가 런타임에 붙기 때문에
  // (DECISIONS.md D-13) 정적 라우트 타입과 맞지 않는다.
  // 경로 생성은 src/lib/locale.ts의 localizedPath 한 곳으로 모아 관리한다.
}

export default config
