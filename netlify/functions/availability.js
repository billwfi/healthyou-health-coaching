const { getPool } = require('./_db');
const { getUser, ok, created, badRequest, unauthorized, notFound, serverError, options } = require('./_auth');

exports.handler = async function (event, context) {
  if (event.httpMethod === 'OPTIONS') return options();

  const user = getUser(event, context);
  if (!user) return unauthorized();

  const method = event.httpMethod;
  const db     = getPool();

  // GET — list all slots for a coach
  if (method === 'GET') {
    const coachId = event.queryStringParameters?.coach_id;
    if (!coachId) return badRequest('coach_id query param required');
    try {
      const r = await db.query(
        `SELECT * FROM coach_availability
          WHERE coach_id = $1
          ORDER BY day_of_week, start_time`,
        [coachId]
      );
      return ok(r.rows);
    } catch (err) {
      console.error('[availability GET]', err.message);
      return serverError(err);
    }
  }

  // POST — add or upsert a slot
  if (method === 'POST') {
    let body;
    try { body = JSON.parse(event.body || '{}'); } catch { return badRequest('Invalid JSON'); }
    const { coach_id, day_of_week, start_time, end_time } = body;
    if (!coach_id || day_of_week == null || !start_time || !end_time)
      return badRequest('coach_id, day_of_week, start_time, end_time are required');
    if (start_time >= end_time) return badRequest('start_time must be before end_time');
    try {
      const r = await db.query(
        `INSERT INTO coach_availability (coach_id, day_of_week, start_time, end_time)
              VALUES ($1, $2, $3, $4)
         ON CONFLICT (coach_id, day_of_week, start_time)
         DO UPDATE SET end_time = EXCLUDED.end_time, active = true
         RETURNING *`,
        [coach_id, day_of_week, start_time, end_time]
      );
      return created(r.rows[0]);
    } catch (err) {
      console.error('[availability POST]', err.message);
      return serverError(err);
    }
  }

  // DELETE — remove a slot by id
  if (method === 'DELETE') {
    let body;
    try { body = JSON.parse(event.body || '{}'); } catch { return badRequest('Invalid JSON'); }
    const { id } = body;
    if (!id) return badRequest('id is required');
    try {
      const r = await db.query(
        'DELETE FROM coach_availability WHERE id = $1 RETURNING id',
        [id]
      );
      if (!r.rows.length) return notFound();
      return ok({ deleted: true, id });
    } catch (err) {
      console.error('[availability DELETE]', err.message);
      return serverError(err);
    }
  }

  return badRequest('Method not supported');
};
