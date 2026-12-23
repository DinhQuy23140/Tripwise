const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  { ignores: ['dist/*', 'android/*', 'ios/*', '.expo/*'] },
  { files: ['scripts/**', 'tests/**', 'api/**'], languageOptions: { globals: { Buffer: 'readonly', __dirname: 'readonly' } } },
  // i18next is used through its default instance, as its documentation shows.
  { rules: { 'import/no-named-as-default-member': 'off' } },
]);
