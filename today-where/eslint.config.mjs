import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FlatCompat } from '@eslint/eslintrc'
import js from '@eslint/js'
import tseslint from 'typescript-eslint'

// eslint-config-next 15는 아직 flat config를 직접 내보내지 않는다.
// FlatCompat으로 감싸서 ESLint 9에서 쓴다.
const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) })

const config = [
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      'src/generated/**',
      'test-results/**',
      'playwright-report/**',
      'tests/shots/**',
      // Next가 생성하는 파일이다. 손대지 않으므로 검사 대상이 아니다.
      'next-env.d.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...compat.extends('next/core-web-vitals'),
  {
    rules: {
      // ADR-008: 모듈 경계를 타입으로 지킨다. any는 그 방어선을 뚫는다.
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
]

export default config
