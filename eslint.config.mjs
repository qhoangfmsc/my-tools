// Code quality gate: `npm run lint`. Runs before every build/package (see `npm run check`); any error stops it.
import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['out/**', 'dist/**', 'node_modules/**', 'resources/**', 'build/**', 'src/tools/garden/widget-mac/**', 'src/core/renderer/audio/pcm-worklet.js', 'scripts/**', 'eslint.config.mjs'] },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname }, globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      // Deliberately off: many effects intentionally run only on mount or when the code changes; turning it on would mean auditing ~60 places, each of which could change behaviour.
      'react-hooks/exhaustive-deps': 'off',
      // Types: no any, type imports use `import type`, no redundant assertions.
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-unnecessary-type-assertion': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none', ignoreRestSiblings: true }],
      // Promises: never left dangling (to ignore on purpose write `void …`), no async functions where the result is not awaited.
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': ['error', { checksVoidReturn: { attributes: false, arguments: false } }],
      // Tidiness.
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true, allowBoolean: true, allowArray: true }],
      // The control-character filter (sanitising typed text) needs these very characters.
      'no-control-regex': 'off',
      'no-console': ['error', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'prefer-const': 'error',
      'no-var': 'error',
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-duplicate-imports': ['error', { allowSeparateTypeImports: true }],
      // Project style: pull functions out of an object by destructuring (`const { handle } = tool.ipc`), no `this`.
      '@typescript-eslint/unbound-method': 'off',
      // An async function without await is fine when it must match an interface's Promise return type.
      '@typescript-eslint/require-await': 'off'
    }
  },
  {
    // Tests and scripts may be a bit looser.
    files: ['tests/**'],
    rules: { '@typescript-eslint/no-unsafe-assignment': 'off', '@typescript-eslint/no-unsafe-member-access': 'off', '@typescript-eslint/no-unsafe-call': 'off', '@typescript-eslint/no-unsafe-argument': 'off', '@typescript-eslint/no-unsafe-return': 'off', '@typescript-eslint/no-explicit-any': 'off', 'no-console': 'off' }
  }
)
