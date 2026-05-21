const { getPool } = require('./_db');
const { getUser, ok, created, badRequest, unauthorized, notFound, serverError, options } = require('./_auth');

exports.handler = async function (event, context) {
  if (event.httpMethod === 'OPTIONS') return options();

  const method = event.httpMethod;
  const admin  = event.queryStringParameters?.admin === 'true';

  // Public GET — active coaches for booking form
  if (method === 'GET' && !admin) {
    try {
      const r = await getPool().query(
        'SELECT id, name, bio, avatar_url FROM coaches WHERE active = true ORDER BY name'
      );
      return ok(r.rows);
    } catch (err) {
      console.error('[coaches GET public]', err.message);
      return serverError(err);
    }
  }

  // All other routes require auth
  const user = getUser(event, context);
  if (!user) return unauthorized();

  const db = getPool();

  // Admin GET — all coaches including inactive
  if (method === 'GET' && admin) {
    try {
      const r = await db.query('SELECT * FROM coaches ORDER BY active DESC, name');
      return ok(r.rows);
    } catch (err) {
      console.error('[coaches GET admin]', err.message);
      return serverError(err);
    }
  }

  // POST — create coach
  if (method === 'POST') {
    let body;
    try { body = JSON.parse(event.body || '{}'); } catch { return badRequest('Invalid JSON'); }
    const { name, email, bio, avatar_url } = body;
    if (!name || !email) return badRequest('name and email are required');
    try {
      const r = await db.query(
        'INSERT INTO coaches (name, email, bio, avatar_url) VALUES ($1, $2, $3, $4) RETURNING *',
        [name.trim(), email.trim().toLowerCase(), bio || null, avatar_url || null]
      );
      return created(r.rows[0]);
    } catch (err) {
      if (err.code === '23505') return badRequest('A coach with that email already exists');
      console.error('[coaches POST]', err.message);
      return serverError(err);
    }
  }

  // PUT — update coach fields
  if (method === 'PUT') {
    let body;
    try { body = JSON.parse(event.body || '{}'); } catch { return badRequest('Invalid JSON'); }
    const { id, name, email, bio, avatar_url, active } = body;
    if (!id) return badRequest('id is required');
    try {
      const r = await db.query(
        `UPDATE coaches
            SET name       = COALESCE($2, name),
                email      = COALESCE($3, email),
                bio        = COALESCE($4, bio),
                avatar_url = COALESCE($5, avatar_url),
                active     = COALESCE($6, active)
          WHERE id = $1
          RETURNING *`,
        [id,
         name       ? name.trim()                   : null,
         email      ? email.trim().toLowerCase()     : null,
         bio        !== undefined ? (bio || null)    : null,
         avatar_url !== undefined ? (avatar_url||null): null,
         active     !== undefined ? active           : null]
      );
      if (!r.rows.length) return notFound();
      return ok(r.rows[0]);
    } catch (err) {
      if (err.code === '23505') return badRequest('Email already in use');
      console.error('[coaches PUT]', err.message);
      return serverError(err);
    }
  }

  // DELETE — deactivate (soft delete)
  if (method === 'DELETE') {
    let body;
    try { body = JSON.parse(event.body || '{}'); } catch { return badRequest('Invalid JSON'); }
    const { id } = body;
    if (!id) return badRequest('id is required');
    try {
      const r = await db.query(
        'UPDATE coaches SET active = false WHERE id = $1 RETURNING id',
        [id]
      );
      if (!r.rows.length) return notFound();
      return ok({ deactivated: true, id });
    } catch (err) {
      console.error('[coaches DELETE]', err.message);
      return serverError(err);
    }
  }

  return badRequest('Method not supported');
};
