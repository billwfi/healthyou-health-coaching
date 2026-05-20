// Public endpoint — returns active coaches for the booking form.
const { getPool } = require('./_db');
const { ok, serverError, options } = require('./_auth');

exports.handler = async function (event) {
  if (event.httpMethod === 'OPTIONS') return options();

  try {
    const r = await getPool().query(
      'SELECT id, name, bio, avatar_url FROM coaches WHERE active = true ORDER BY name'
    );
    return ok(r.rows);
  } catch (err) {
    console.error('[coaches]', err.message);
    return serverError(err);
  }
};
