// LEYES del proyecto (capa 2 de la pirámide: análisis estático). No se desactivan: se cumplen.
import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import lab from './eslint-rules/index.js';

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**', '.verify/**', 'src/vendor/**'] },
  // Un comentario eslint-disable no tiene efecto y además cuenta como error.
  { linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'error' } },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{js,mjs}'],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    files: ['**/*.{ts,tsx}'],
    plugins: { lab },
    rules: {
      // Regla 3: nada de escapar del sistema de tipos
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/ban-ts-comment': ['error', { 'ts-ignore': true, 'ts-expect-error': true, 'ts-nocheck': true, 'ts-check': false }],
      '@typescript-eslint/no-non-null-assertion': 'error',
      // Regla 4: nada de URLs ni secretos en el código
      'lab/no-hardcoded-url': 'error',
      'lab/no-secret-literal': 'error',
    },
  },
  {
    // Reglas 1 y 2: la capa ui/
    files: ['src/ui/**/*.{ts,tsx}'],
    rules: { 'lab/no-useeffect-in-ui': 'error', 'lab/no-capa-prohibida': 'error' },
  },
  {
    // Regla 4: toda entrada de la API se valida con Zod
    files: ['src/server/**/*.ts'],
    rules: { 'lab/zod-en-entrada': 'error' },
  },
  {
    // Lugares donde sí puede haber URLs: la configuración y las pruebas
    files: ['src/config.ts', 'vite.config.ts', 'tests/**'],
    rules: { 'lab/no-hardcoded-url': 'off' },
  },
);
