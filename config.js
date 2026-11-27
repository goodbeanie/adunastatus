// The only place the server addresses live.
window.ADUNA = {
  origin: 'https://aduna.dpdns.org',
  app: 'https://aduna.dpdns.org/app',
  health: 'https://aduna.dpdns.org/healthz',
  members: 'https://aduna.dpdns.org/api/public/members',
  // the posted notice: kept by the Aduna server and posted from aduna.dpdns.org/admin > Status
  notice: 'https://aduna.dpdns.org/api/public/status-notice',
  source: 'https://github.com/goodbeanie/aduna',
  releases: 'https://github.com/goodbeanie/aduna/releases',
  retrySeconds: 10,
  // where the connecting page sends people once the server answers: connect.html?go=signup
  targets: { app: '/app', signup: '/app#signup', download: '/download', terms: '/terms' }
};
