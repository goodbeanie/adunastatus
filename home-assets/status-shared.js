// Shared by the homepage bar, the connect page and the admin preview.
// Reads status.json from this site first. If that can't be read, falls back to the live notice from the Aduna server (set in /admin > Status).
// A notice looks like { down, kind ('down' | 'warn' | 'good'), message, backAt (ISO time or null) }.
(function () {
  function when(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    try {
      return d.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
    } catch (e) { return d.toString(); }
  }

  // Turns a stored notice into { down, text }, or null when there is nothing to show.
  // The back-up time is shown in the visitor's own time zone.
  function describe(s) {
    if (!s || (!s.down && !s.message)) return null;
    var text = (s.message || 'Server restart. Back soon.').trim();
    if (s.backAt) {
      var t = Date.parse(s.backAt);
      if (!isNaN(t)) {
        if (!/[.!?]$/.test(text)) text += '.';
        text += t > Date.now() ? ' Back up around ' + when(s.backAt) + '.' : ' Should be back any moment.';
      }
    }
    var kind = s.kind === 'good' || s.kind === 'warn' || s.kind === 'down' ? s.kind : s.down ? 'down' : 'warn';
    return { down: kind === 'down', kind: kind, text: text };
  }

  // a server that is off can leave a request hanging, so give up after a few seconds and use the saved copy (status.json) instead
  function getJson(url) {
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var stop = ctl ? setTimeout(function () { ctl.abort(); }, 4000) : null;
    return fetch(url + (url.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now(), { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { if (stop) clearTimeout(stop); if (!r.ok) throw new Error('status ' + r.status); return r.json(); }, function (e) { if (stop) clearTimeout(stop); throw e; });
  }

  // Resolves to { down, text } or null. Rejects only if neither source could be read.
  // status.json is read first so the message committed here wins over the server's notice.
  function load() {
    return getJson('status.json')
      .catch(function () { return getJson((window.ADUNA && ADUNA.notice) || '/status-notice'); })
      .then(describe);
  }

  window.AdunaStatus = { load: load, describe: describe, when: when };
})();
