// Public endpoint — clients use this to book an appointment.
const { getPool } = require('./_db');
const { ok, created, badRequest, serverError, options } = require('./_auth');

exports.handler = async function (event) {
  if (event.httpMethod === 'OPTIONS') return options();
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method Not Allowed' };

  let body;
  try { body = JSON.parse(event.body); } catch { return badRequest('Invalid JSON'); }

  const { coach_id, client_name, client_email, client_phone, scheduled_at, appointment_type, intake_notes } = body;
  if (!coach_id || !client_name || !client_email || !scheduled_at)
    return badRequest('coach_id, client_name, client_email, and scheduled_at are required');

  try {
    const r = await getPool().query(
      `INSERT INTO appointments (coach_id, client_name, client_email, client_phone, scheduled_at, appointment_type, intake_notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, coach_id, client_name, client_email, scheduled_at, appointment_type, status`,
      [coach_id, client_name, client_email, client_phone || null, scheduled_at, appointment_type || 'initial', intake_notes || null]
    );
    return created(r.rows[0]);
  } catch (err) {
    console.error('[booking]', err.message);
    return serverError(err);
  }
};
