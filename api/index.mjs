import app, { ensureInitialized } from './_server.mjs';

export default async function handler(req, res) {
  await ensureInitialized();
  return app(req, res);
}
