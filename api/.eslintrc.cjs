/* ESLint config for SIGEI API (NestJS + TypeScript).
   Type-aware rules mirror the SonarLint diagnostics surfaced in the IDE. */
module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  parserOptions: {
    project: './tsconfig.json',
    tsconfigRootDir: __dirname,
    sourceType: 'module',
  },
  plugins: ['@typescript-eslint', 'sonarjs'],
  extends: ['eslint:recommended', 'plugin:@typescript-eslint/recommended', 'plugin:sonarjs/recommended'],
  env: { node: true, jest: true },
  ignorePatterns: ['dist', 'node_modules', '.eslintrc.cjs', 'prisma'],
  rules: {
    // S2933 — members never reassigned must be readonly (auto-fixable).
    '@typescript-eslint/prefer-readonly': 'error',
    // S6582 — prefer optional chaining (auto-fixable).
    '@typescript-eslint/prefer-optional-chain': 'error',
    // S2966 / non-null assertions are a type-safety gap.
    '@typescript-eslint/no-non-null-assertion': 'error',
    // Decorator metadata legitimately relies on empty constructors / DI params.
    '@typescript-eslint/no-useless-constructor': 'off',
    '@typescript-eslint/no-extraneous-class': 'off',
    // Prisma + DTO patterns produce intentional `any` at boundaries; keep as warn.
    '@typescript-eslint/no-explicit-any': 'warn',
  },
};
