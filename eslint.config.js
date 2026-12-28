import tseslint from 'typescript-eslint';
import hooks from 'eslint-plugin-react-hooks';

const zakaz = (wzorce, message) => ({
  'no-restricted-imports': ['error', { patterns: [{ regex: wzorce, message }] }],
});

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'test-results', 'playwright-report', 'tests/dane'] },
  ...tseslint.configs.recommended,
  { rules: { '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }] } },
  {
    files: ['src/sim/**', 'src/config/**'],
    rules: {
      ...zakaz('^(react|react-dom|three|zustand|idb)(/|$)|/(ui|view3d|state|save|worker)/',
        'Symulacja nie zna interfejsu, 3D, stanu aplikacji ani zapisu.'),
      'no-restricted-properties': ['error',
        { object: 'Math', property: 'random', message: 'Użyj strumienia z sim/rng.' },
        { object: 'Date', property: 'now', message: 'Symulacja nie zna zegara.' },
        { object: 'performance', property: 'now', message: 'Symulacja nie zna zegara.' }],
      'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'Date'],
    },
  },
  {
    files: ['src/view3d/**'],
    rules: zakaz('^(react|react-dom|zustand)(/|$)|/(ui|state|save|worker)/', 'Widok 3D tylko odtwarza oś czasu.'),
  },
  {
    files: ['src/ui/**/*.tsx'],
    plugins: { 'react-hooks': hooks },
    rules: { 'react-hooks/rules-of-hooks': 'error', 'react-hooks/exhaustive-deps': 'warn' },
  },
);
