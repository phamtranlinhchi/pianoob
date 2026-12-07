export default {
  branches: ['main', 'master'],
  plugins: [
    '@semantic-release/commit-analyzer',
    '@semantic-release/release-notes-generator',
    './scripts/release-image.mjs',
    ['@semantic-release/github', { successComment: false, failComment: false }],
  ],
};
