// @ts-check
import js from '@eslint/js';
import globals from 'globals';

/**
 * Configuración de ESLint (flat config, ESLint 9).
 *
 * Se usa flat config porque es el formato estándar desde ESLint 9; reemplaza al
 * antiguo `.eslintrc`. El objetivo es que el código pase sin advertencias.
 */
export default [
  {
    ignores: ['dist/**', 'node_modules/**', 'public/**'],
  },
  js.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: 'module',
      globals: {
        ...globals.browser,
      },
    },
    rules: {
      'no-unused-vars': 'warn',
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'always'],
      'prefer-const': 'error',
      'no-var': 'error',
    },
  },
  {
    // Configuración y utilidades que se ejecutan en Node, no en el navegador.
    files: ['*.config.js', 'scripts/**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.node,
      },
    },
  },
];
