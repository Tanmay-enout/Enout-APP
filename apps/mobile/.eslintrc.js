module.exports = {
  root: true,
  extends: ['eslint:recommended', 'plugin:react-native/all'],
  parser: '@typescript-eslint/parser',
  plugins: ['react-native'],
  parserOptions: {
    ecmaVersion: 2020,
    sourceType: 'module',
  },
  env: {
    node: true,
    es6: true,
    'react-native/react-native': true,
  },
  rules: {
    'react-native/no-color-literals': 'off',
    'no-import-assign': 'error',
    'no-global-assign': 'error',
  },
  ignorePatterns: [
    'node_modules/',
    'dist/',
    'coverage/'
  ]
};
