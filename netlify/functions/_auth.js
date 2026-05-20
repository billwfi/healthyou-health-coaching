const CORS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
};

// Returns the Netlify Identity user from function context, or null if not authenticated.
function getUser(context) {
  return context?.clientContext?.user || null;
}

const ok          = d => ({ statusCode: 200, headers: CORS, body: JSON.stringify(d) });
const created     = d => ({ statusCode: 201, headers: CORS, body: JSON.stringify(d) });
const badRequest  = m => ({ statusCode: 400, headers: CORS, body: JSON.stringify({ error: m }) });
const unauthorized = () => ({ statusCode: 401, headers: CORS, body: JSON.stringify({ error: 'Unauthorized' }) });
const notFound    = () => ({ statusCode: 404, headers: CORS, body: JSON.stringify({ error: 'Not found' }) });
const serverError = e => ({ statusCode: 500, headers: CORS, body: JSON.stringify({ error: 'Server error', detail: e?.message }) });
const options     = () => ({ statusCode: 204, headers: CORS, body: '' });

module.exports = { getUser, ok, created, badRequest, unauthorized, notFound, serverError, options, CORS };
