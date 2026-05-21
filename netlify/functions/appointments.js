// Protected — health coaches only.
// GET  /api/appointments           → all appointments for the logged-in coach
// GET  /api/appointments?id=<id>   → single appointment with notes
// PATCH /api/appointments          → update status (body: { id, status })
const { getPool } = require('./_db');
const { getUser, ok, badRequest, unauthorized, notFound, serverError, options } = require('./_auth');

async function getCoachByEmail(email) {
  const r = await getPool().query('SELECT id, name, email FROM coaches WHERE email = $1', [email]);
  return r.rows[0] || null;
}

exports.handler = async function (event, context) {
  if (event.httpMethod === 'OPTIONS') return options();

  const user = getUser(event, context);
  if (!user) return unauthorized();

  const coach = await getCoachByEmail(user.email).catch(() => null);
  if (!coach) return unauthorized(); // logged in but not a registered coach

  try {
    if (event.httpMethod === 'GET') {
      const { id } = event.queryStringParameters || {};

      if (id) {
        const r = await getPool().query(
          `SELECT a.id, a.client_name, a.client_email, a.client_phone,
                  a.scheduled_at, a.duration_minutes, a.status, a.appointment_type,
                  a.intake_notes, a.created_at,
                  n.stage_of_change, n.presenting_concern, n.client_goals,
                  n.motivational_factors, n.barriers, n.action_steps,
                  n.follow_up_plan, n.session_notes, n.updated_at AS notes_updated_at
           FROM appointments a
           LEFT JOIN coaching_notes n ON n.appointment_id = a.id
           WHERE a.id = $1 AND a.coach_id = $2`,
          [id, coach.id]
        );
        if (!r.rows.length) return notFound();
        return ok(r.rows[0]);
      }

      const r = await getPool().query(
        `SELECT id, client_name, client_email, scheduled_at, duration_minutes,
                status, appointment_type, created_at
         FROM appointments
         WHERE coach_id = $1
         ORDER BY scheduled_at DESC`,
        [coach.id]
      );
      return ok({ coach, appointments: r.rows });
    }

    if (event.httpMethod === 'PATCH') {
      let body;
      try { body = JSON.parse(event.body); } catch { return badRequest('Invalid JSON'); }
      const { id, status } = body;
      const validStatuses = ['scheduled', 'completed', 'cancelled', 'no_show'];
      if (!id || !validStatuses.includes(status)) return badRequest('id and valid status required');

      const r = await getPool().query(
        `UPDATE appointments SET status = $1
         WHERE id = $2 AND coach_id = $3
         RETURNING id, status`,
        [status, id, coach.id]
      );
      if (!r.rows.length) return notFound();
      return ok(r.rows[0]);
    }

    return { statusCode: 405, body: 'Method Not Allowed' };
  } catch (err) {
    console.error('[appointments]', err.message);
    return serverError(err);
  }
};
