import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import globals from 'globals';

/**
 * Focused guardrails: hook correctness (react-hooks) + accessibility
 * (jsx-a11y). Deliberately scoped rather than enabling every stylistic rule,
 * so it is adoptable on an existing large codebase without a wall of noise.
 */
export default [
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'scripts/**',
      'src/contracts/**',
      '**/*.mjs',
      '**/*.cjs',
      'vitest.config.ts',
      'vite.config.ts',
    ],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
      },
      globals: { ...globals.browser, ...globals.es2021 },
    },
    plugins: { 'react-hooks': reactHooks, 'jsx-a11y': jsxA11y },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      ...jsxA11y.configs.recommended.rules,
      // Label text is often nested (e.g. <label><input/><span><span>…</span></span></label>).
      // Allow traversal to depth 3 so these legitimate, accessible labels are recognised
      // instead of forcing a layout-changing flatten of the markup.
      'jsx-a11y/label-has-associated-control': ['error', { depth: 3 }],
    },
  },
];
