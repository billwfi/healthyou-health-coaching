// Protected — health coaches only.
// PUT /api/notes  → upsert coaching notes for an appointment (body: { appointment_id, ...fields })
const { getPool } = require('./_db');
const { getUser, ok, badRequest, unauthorized, notFound, serverError, options } = require('./_auth');

async function getCoachByEmail(email) {
  const r = await getPool().query('SELECT id FROM coaches WHERE email = $1', [email]);
  return r.rows[0] || null;
}

exports.handler = async function (event, context) {
  if (event.httpMethod === 'OPTIONS') return options();
  if (event.httpMethod !== 'PUT') return { statusCode: 405, body: 'Method Not Allowed' };

  const user = getUser(event, context);
  if (!user) return unauthorized();

  const coach = await getCoachByEmail(user.email).catch(() => null);
  if (!coach) return unauthorized();

  let body;
  try { body = JSON.parse(event.body); } catch { return badRequest('Invalid JSON'); }

  const {
    appointment_id, stage_of_change, presenting_concern, client_goals,
    motivational_factors, barriers, action_steps, follow_up_plan, session_notes,
  } = body;
  if (!appointment_id) return badRequest('appointment_id is required');

  try {
    // Verify the appointment belongs to this coach
    const check = await getPool().query(
      'SELECT id FROM appointments WHERE id = $1 AND coach_id = $2',
      [appointment_id, coach.id]
    );
    if (!check.rows.length) return notFound();

    const r = await getPool().query(
      `INSERT INTO coaching_notes
         (appointment_id, coach_id, stage_of_change, presenting_concern, client_goals,
          motivational_factors, barriers, action_steps, follow_up_plan, session_notes, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
       ON CONFLICT (appointment_id) DO UPDATE SET
         stage_of_change      = EXCLUDED.stage_of_change,
         presenting_concern   = EXCLUDED.presenting_concern,
         client_goals         = EXCLUDED.client_goals,
         motivational_factors = EXCLUDED.motivational_factors,
         barriers             = EXCLUDED.barriers,
         action_steps         = EXCLUDED.action_steps,
         follow_up_plan       = EXCLUDED.follow_up_plan,
         session_notes        = EXCLUDED.session_notes,
         updated_at           = NOW()
       RETURNING *`,
      [appointment_id, coach.id, stage_of_change || null, presenting_concern || null,
       client_goals || null, motivational_factors || null, barriers || null,
       action_steps || null, follow_up_plan || null, session_notes || null]
    );
    return ok(r.rows[0]);
  } catch (err) {
    console.error('[notes]', err.message);
    return serverError(err);
  }
};
