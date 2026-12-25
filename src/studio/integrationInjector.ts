export interface IntegrationConfigs {
  firebaseConfig?: string;
  sheetsWebhookUrl?: string;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  discordWebhookUrl?: string;
  slackWebhookUrl?: string;
  stripeCheckoutUrl?: string;
  gaMeasurementId?: string;
}

const INTEGRATION_CONFIGS_KEY = 'multi_studio_integration_configs_v1';

export function loadIntegrationConfigs(): IntegrationConfigs {
  try {
    const raw = localStorage.getItem(INTEGRATION_CONFIGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed as IntegrationConfigs;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

export function saveIntegrationConfigs(configs: IntegrationConfigs) {
  try {
    localStorage.setItem(INTEGRATION_CONFIGS_KEY, JSON.stringify(configs));
  } catch {
    // ignore storage errors
  }
}

/**
 * Injects real executable integration SDK/data-saving runtime code directly into
 * generated HTML5 game/app bundles so enabled integrations are genuinely active inside the build.
 */
export function injectIntegrationsIntoHtml(
  html: string,
  enabledIds: string[],
  configs: IntegrationConfigs
): string {
  if (!html || enabledIds.length === 0) return html;

  // Avoid duplicate injection if already present
  const cleaned = html.replace(
    /<!--\s*MULTI_STUDIO_INTEGRATIONS_START\s*-->[\s\S]*?<!--\s*MULTI_STUDIO_INTEGRATIONS_END\s*-->/g,
    ''
  );

  const safeEnabledJson = JSON.stringify(enabledIds);
  const safeConfigsJson = JSON.stringify(configs).replace(/</g, '\\u003c');

  const injection = `<!-- MULTI_STUDIO_INTEGRATIONS_START -->
<script id="multi-studio-integrations">
(function() {
  var ENABLED = ${safeEnabledJson};
  var CONFIG = ${safeConfigsJson};
  var STORAGE_KEY = 'ms_runtime_records_' + (document.title || 'app').replace(/[^a-z0-9]/gi, '_').slice(0, 32);

  function loadRecords() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch (e) { return []; }
  }
  function saveRecords(list) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 50))); } catch (e) {}
  }

  var api = {
    enabled: ENABLED,
    isEnabled: function(id) { return ENABLED.indexOf(id) !== -1; },
    getRecords: loadRecords,
    saveScore: function(player, score, meta) {
      var entry = {
        player: String(player || 'Player'),
        score: Number(score) || 0,
        meta: meta || {},
        ts: new Date().toISOString()
      };
      var list = loadRecords();
      list.unshift(entry);
      saveRecords(list);
      api.syncRecord('high_score', entry);
      return entry;
    },
    saveData: function(key, value) {
      try { localStorage.setItem('ms_kv_' + key, JSON.stringify(value)); } catch (e) {}
      var entry = { key: key, value: value, ts: new Date().toISOString() };
      api.syncRecord('app_data', entry);
      return entry;
    },
    loadData: function(key, fallback) {
      try {
        var raw = localStorage.getItem('ms_kv_' + key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) { return fallback; }
    },
    trackEvent: function(name, details) {
      if (api.isEnabled('analytics') && typeof window.gtag === 'function') {
        try { window.gtag('event', name, details || {}); } catch (e) {}
      }
      if (api.isEnabled('discord') && CONFIG.discordWebhookUrl) {
        fetch(CONFIG.discordWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: '[' + (document.title || 'MULTI STUDIO') + '] ' + name + ': ' + JSON.stringify(details || {}) })
        }).catch(function() {});
      }
      if (api.isEnabled('slack') && CONFIG.slackWebhookUrl) {
        fetch(CONFIG.slackWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: '[' + (document.title || 'MULTI STUDIO') + '] ' + name + ': ' + JSON.stringify(details || {}) })
        }).catch(function() {});
      }
    },
    syncRecord: function(eventType, payload) {
      // Google Sheets live webhook append
      if (api.isEnabled('google-sheets') && CONFIG.sheetsWebhookUrl) {
        fetch(CONFIG.sheetsWebhookUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ eventType: eventType, app: document.title, payload: payload })
        }).catch(function() {});
      }
      // Supabase REST insert hook when configured
      if (api.isEnabled('supabase') && CONFIG.supabaseUrl && CONFIG.supabaseAnonKey) {
        fetch(CONFIG.supabaseUrl.replace(/\\/$/, '') + '/rest/v1/studio_records', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': CONFIG.supabaseAnonKey,
            'Authorization': 'Bearer ' + CONFIG.supabaseAnonKey
          },
          body: JSON.stringify({ event_type: eventType, app_title: document.title, data: payload })
        }).catch(function() {});
      }
      // Firebase Firestore REST save when project config is present
      if (api.isEnabled('firebase') && CONFIG.firebaseConfig) {
        try {
          var fb = typeof CONFIG.firebaseConfig === 'string' ? JSON.parse(CONFIG.firebaseConfig) : CONFIG.firebaseConfig;
          if (fb && fb.projectId) {
            fetch('https://firestore.googleapis.com/v1/projects/' + fb.projectId + '/databases/(default)/documents/multi_studio_scores', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                fields: {
                  app: { stringValue: String(document.title || 'Game') },
                  eventType: { stringValue: String(eventType) },
                  payload: { stringValue: JSON.stringify(payload) },
                  createdAt: { timestampValue: new Date().toISOString() }
                }
              })
            }).catch(function() {});
          }
        } catch (e) {}
      }
      api.trackEvent(eventType, payload);
    }
  };

  window.MultiStudioDB = api;

  // Google Analytics loader if configured
  if (api.isEnabled('analytics') && CONFIG.gaMeasurementId) {
    var ga = document.createElement('script');
    ga.async = true;
    ga.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(CONFIG.gaMeasurementId);
    document.head.appendChild(ga);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function() { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', CONFIG.gaMeasurementId);
  }

  // Non-intrusive live status badge in bottom-left corner so creators verify active integrations
  window.addEventListener('DOMContentLoaded', function() {
    if (document.getElementById('ms-integration-pill')) return;
    var badge = document.createElement('button');
    badge.id = 'ms-integration-pill';
    badge.type = 'button';
    badge.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:99999;padding:5px 10px;border-radius:999px;background:rgba(4,12,28,0.82);border:1px solid rgba(16,185,129,0.55);color:#6ee7b7;font:600 10.5px/1 system-ui,sans-serif;cursor:pointer;backdrop-filter:blur(8px);display:flex;align-items:center;gap:5px;';
    badge.innerHTML = '<span style="width:6px;height:6px;border-radius:50%;background:#10b981;display:inline-block;"></span><span>' + ENABLED.length + ' Active SDK' + (ENABLED.length > 1 ? 's' : '') + '</span>';
    badge.title = 'Active Integrations: ' + ENABLED.join(', ');
    badge.onclick = function() {
      var existing = document.getElementById('ms-integration-drawer');
      if (existing) { existing.remove(); return; }
      var records = loadRecords();
      var d = document.createElement('div');
      d.id = 'ms-integration-drawer';
      d.style.cssText = 'position:fixed;left:10px;bottom:42px;z-index:99999;width:240px;max-height:220px;overflow:auto;padding:10px 12px;border-radius:12px;background:rgba(6,13,30,0.95);border:1px solid rgba(34,211,238,0.45);color:#e2e8f0;font:11.5px/1.45 system-ui,sans-serif;box-shadow:0 12px 32px rgba(0,0,0,0.55);';
      d.innerHTML = '<div style="font-weight:700;color:#67e8f9;margin-bottom:4px;">Connected & Active</div><div style="margin-bottom:6px;color:#94a3b8;">' + ENABLED.join(', ') + '</div><div style="font-weight:600;color:#f8fafc;border-top:1px solid rgba(148,163,184,0.2);padding-top:6px;">Saved Records (' + records.length + ')</div>' + (records.slice(0,5).map(function(r){ return '<div style="padding:2px 0;color:#cbd5e1;">' + (r.player ? (r.player + ': ' + r.score) : (r.key || 'entry')) + '</div>'; }).join('') || '<div style="color:#64748b;">Play or save to log data live.</div>');
      document.body.appendChild(d);
    };
    document.body.appendChild(badge);
  });
})();
</script>
<!-- MULTI_STUDIO_INTEGRATIONS_END -->`;

  if (/<\/body>/i.test(cleaned)) {
    return cleaned.replace(/<\/body>/i, `${injection}\n</body>`);
  }
  return `${cleaned}\n${injection}`;
}
