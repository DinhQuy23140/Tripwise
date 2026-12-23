const path = require('node:path');
const { createRequestHandler } = require('expo-server/adapter/vercel');

// src/server/admin.ts loads these at runtime; the static references make Vercel ship them.
require('firebase-admin/app');
require('firebase-admin/auth');
require('firebase-admin/firestore');

module.exports = createRequestHandler({
  build: path.join(__dirname, '../dist/server'),
});
