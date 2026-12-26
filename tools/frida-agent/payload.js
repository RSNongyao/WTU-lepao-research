(function () {
  'use strict';

  var root = (typeof globalThis !== 'undefined') ? globalThis :
    ((typeof global !== 'undefined') ? global : this);
  if (!root || root.__wtuCaptureHookV6) return;

  var origParse = JSON.parse;
  var origStringify = JSON.stringify;
  var requestedMode = '__WTU_MODE__';
  var state = {
    version: 6,
    mode: requestedMode === 'spoof' ? 'spoof' : 'observe',
    installedAt: Date.now(),
    evidencePath: '',
    evidenceWrites: 0,
    evidenceErrors: 0,
    lastEvidenceError: '',
    evidenceTransport: '',
    evidenceBuffer: [],
    lastRequest: null,
    lastStopAt: 0,
    requestCount: 0,
    stopRequestCount: 0,
    responseCount: 0,
    spoofCount: 0,
    recordResponseCount: 0,
    lastStopResult: null,
    lastConfigText: '',
    configCount: 0,
    lastToastAt: 0,
    events: []
  };
  root.__wtuCaptureHookV6 = state;

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function formatLocalTime(ms) {
    var d = new Date(ms);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
      ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }

  function getFileApi() {
    try {
      if (typeof wx !== 'undefined' && wx && wx.env && wx.env.USER_DATA_PATH &&
          typeof wx.getFileSystemManager === 'function') {
        state.evidencePath = wx.env.USER_DATA_PATH + '/wtu_capture_evidence.log';
        return wx.getFileSystemManager();
      }
    } catch (e) {
      state.lastEvidenceError = 'getFileApi: ' + e;
    }
    return null;
  }

  function evidenceWrite(kind, data) {
    try {
      // A mini-program reopen during a paused-timer experiment can create a
      // new app-service runtime. Before the first durable write, inherit the
      // previous runtime's unfinished buffer so captures gathered before the
      // reopen are not overwritten. A completed prior run (one that already
      // contains STOP_RUN_RESPONSE) is intentionally not inherited.
      if (!state.storageHydrated && typeof wx !== 'undefined' && wx &&
          typeof wx.getStorageSync === 'function' &&
          typeof wx.setStorageSync === 'function') {
        state.storageHydrated = true;
        try {
          var prior = wx.getStorageSync('__wtuCaptureEvidenceV3');
          if (typeof prior === 'string' && prior.length > 0 &&
              prior.indexOf('"kind":"HOOK_INSTALLED"') >= 0 &&
              prior.indexOf('"kind":"STOP_RUN_RESPONSE"') < 0) {
            var priorLines = prior.split('\n');
            var newest = 0;
            for (var pl = Math.max(0, priorLines.length - 8); pl < priorLines.length; pl++) {
              var pm = /"ts":(\d+)/.exec(priorLines[pl]);
              if (pm) newest = Math.max(newest, Number(pm[1]));
            }
            if (newest > 0 && Date.now() - newest < 30 * 60 * 1000) {
              var own = state.evidenceBuffer.join('');
              state.evidenceBuffer = [prior + (prior.charAt(prior.length - 1) === '\n' ? '' : '\n') + own];
              state.inheritedEvents = priorLines.length - 1;
              state.inheritanceFrom = newest;
            }
          }
        } catch (ignoreHydrate) {
          state.lastEvidenceError = 'hydrate: ' + String(ignoreHydrate);
        }
      }
      var rec = { ts: Date.now(), time: formatLocalTime(Date.now()), kind: kind, mode: state.mode };
      if (data) {
        for (var k in data) {
          if (Object.prototype.hasOwnProperty.call(data, k)) rec[k] = data[k];
        }
      }
      var line = origStringify(rec) + '\n';
      state.evidenceBuffer.push(line);
      try {
        if (typeof wx !== 'undefined' && wx && typeof wx.setStorageSync === 'function') {
          wx.setStorageSync('__wtuCaptureEvidenceV3', state.evidenceBuffer.join(''));
          state.evidenceTransport = 'wx.setStorageSync -> AppBrandMMKVStorage';
          state.storageHealthy = true;
        }
      } catch (storageErr) {
        state.evidenceErrors++;
        state.lastEvidenceError = 'storage: ' + String(storageErr);
      }
      var fs = getFileApi();
      if (!fs) {
        state.evidenceErrors++;
        return false;
      }
      var whole = state.evidenceBuffer.join('');
      try {
        fs.writeFileSync(state.evidencePath, whole, 'utf8');
        state.evidenceTransport = 'writeFileSync';
      } catch (writeErr) {
        fs.appendFileSync(state.evidencePath, line, 'utf8');
        state.evidenceTransport = 'appendFileSync';
      }
      state.evidenceWrites++;
      return true;
    } catch (e) {
      state.evidenceErrors++;
      state.lastEvidenceError = String(e);
      return false;
    }
  }

  function evidenceReset() {
    try {
      var fs = getFileApi();
      if (!fs) return false;
      state.evidenceBuffer = [];
      fs.writeFileSync(state.evidencePath, '', 'utf8');
      return true;
    } catch (e) {
      state.lastEvidenceError = 'reset: ' + String(e);
      return false;
    }
  }

  function note(kind, data) {
    try {
      var evt = { kind: kind, at: Date.now(), mode: state.mode };
      if (data) {
        for (var k in data) {
          if (Object.prototype.hasOwnProperty.call(data, k)) evt[k] = data[k];
        }
      }
      state.events.push(evt);
      if (state.events.length > 120) state.events.shift();
      if (typeof console !== 'undefined' && console && typeof console.log === 'function') {
        console.log('WTU_CAPTURE_HOOK ' + origStringify(evt));
      }
    } catch (ignore) {}
  }

  function toast(text) {
    try {
      var now = Date.now();
      if (now - state.lastToastAt < 2500) return;
      state.lastToastAt = now;
      if (typeof wx !== 'undefined' && wx && typeof wx.showToast === 'function') {
        wx.showToast({ title: text, icon: 'none', duration: 1800 });
      }
    } catch (ignore) {}
  }

  function parseMaybeJson(value) {
    if (typeof value !== 'string') return null;
    try {
      return origParse.call(JSON, value);
    } catch (ignore) {
      return null;
    }
  }

  function collectPointIds(obj) {
    if (!obj || obj.point_ids == null) return [];
    var raw = obj.point_ids;
    var parts = Array.isArray(raw) ? raw : String(raw).split(',');
    var out = [];
    var seen = {};
    for (var i = 0; i < parts.length; i++) {
      var p = String(parts[i]).replace(/^\s+|\s+$/g, '');
      if (!p || p === 'undefined' || p === 'null' || p === '0') continue;
      if (!seen[p]) {
        seen[p] = true;
        out.push(p);
      }
    }
    return out;
  }

  function sanitizeRequest(obj) {
    var out = {};
    var blocked = { token: 1, sign: 1, card_id: 1, student_num: 1 };
    for (var k in obj) {
      if (!Object.prototype.hasOwnProperty.call(obj, k)) continue;
      out[k] = blocked[k] ? '<redacted>' : obj[k];
    }
    return out;
  }

  function summarizeCapture(obj) {
    var data = (obj && Array.isArray(obj.data)) ? obj.data : [];
    var points = [];
    for (var i = 0; i < data.length && i < 80; i++) {
      if (data[i] && data[i].point_id != null) points.push(data[i].point_id);
    }
    return {
      miss_num: obj && obj.miss_num,
      miss_site_num: obj && obj.miss_site_num,
      capture_num: obj && obj.capture_num,
      server_event_count: data.length,
      server_event_points: points
    };
  }

  function summarizeRecord(obj) {
    if (!obj || typeof obj !== 'object') return {};
    var s = {};
    var keys = ['record_id', 'record_status', 'record_failed_reason', 'log_num', 'points',
      'capture_num', 'face_auth_status', 'face_verify_id', 'run_face_verify_id',
      'distance', 'time', 'used_time', 'is_running_area_valid', 'pass_tit'];
    for (var i = 0; i < keys.length; i++) {
      if (Object.prototype.hasOwnProperty.call(obj, keys[i])) s[keys[i]] = obj[keys[i]];
    }
    if (Array.isArray(obj.capture_log)) {
      s.capture_log_count = obj.capture_log.length;
      s.capture_log = obj.capture_log.slice(0, 50);
    } else if (Array.isArray(obj.data)) {
      s.data_count = obj.data.length;
    }
    if (Array.isArray(obj.point_list)) s.point_list_count = obj.point_list.length;
    return s;
  }

  function findRuleConfig(value, depth) {
    if (!value || typeof value !== 'object' || depth > 5) return null;
    if (!Array.isArray(value) &&
        (Object.prototype.hasOwnProperty.call(value, 'capture_type') ||
         Object.prototype.hasOwnProperty.call(value, 'capture_interval') ||
         Object.prototype.hasOwnProperty.call(value, 'capture_config'))) {
      return value;
    }
    if (Array.isArray(value)) {
      for (var ai = 0; ai < value.length && ai < 20; ai++) {
        var ar = findRuleConfig(value[ai], depth + 1);
        if (ar) return ar;
      }
      return null;
    }
    for (var key in value) {
      if (Object.prototype.hasOwnProperty.call(value, key)) {
        var found = findRuleConfig(value[key], depth + 1);
        if (found) return found;
      }
    }
    return null;
  }

  // Observe outgoing JSON plaintext before the client encrypts it.
  JSON.stringify = function () {
    var out = origStringify.apply(JSON, arguments);
    try {
      if (typeof out === 'string' && out.length < 300000) {
        var obj;
        // getCaptureStatus: point_ids + game_id + distance + start_time + end_time.
        if (out.indexOf('"point_ids"') >= 0 &&
            out.indexOf('"game_id"') >= 0 &&
            out.indexOf('"distance"') >= 0 &&
            out.indexOf('"end_time"') >= 0 &&
            out.indexOf('"start_time"') >= 0) {
          obj = parseMaybeJson(out);
          var points = collectPointIds(obj);
          if (obj && points.length) {
            state.requestCount++;
            state.lastRequest = {
              points: points,
              game_id: obj.game_id,
              distance: obj.distance,
              start_time: obj.start_time,
              end_time: obj.end_time,
              seenAt: Date.now()
            };
            evidenceWrite('GET_CAPTURE_STATUS_REQUEST', {
              seq: state.requestCount,
              fields: sanitizeRequest(obj),
              point_list: points
            });
            if (state.requestCount <= 5) {
              note('request_seen', { points: points.length, game_id: obj.game_id });
            }
          }
        }
        // stopRunV278 / stopFreeRunV220 final business payload.
        if (out.indexOf('"record_file"') >= 0 &&
            out.indexOf('"record_img"') >= 0 &&
            out.indexOf('"log_data"') >= 0 &&
            out.indexOf('"used_time"') >= 0 &&
            out.indexOf('"is_running_area_valid"') >= 0) {
          obj = obj || parseMaybeJson(out);
          if (obj && obj.record_file !== undefined && obj.log_data !== undefined) {
            state.stopRequestCount++;
            state.lastStopAt = Date.now();
            evidenceWrite('STOP_RUN_REQUEST', {
              seq: state.stopRequestCount,
              fields: sanitizeRequest(obj)
            });
            note('stop_request_seen', { seq: state.stopRequestCount });
          }
        }
      }
    } catch (ignore) {}
    return out;
  };

  function handleCaptureResponse(obj, rawText) {
    var now = Date.now();
    state.responseCount++;
    var before = summarizeCapture(obj);
    evidenceWrite('GET_CAPTURE_STATUS_RESPONSE_ORIGINAL', {
      seq: state.responseCount,
      summary: before,
      raw: rawText
    });

    var existing = Array.isArray(obj.data) ? obj.data.slice() : [];
    var req = state.lastRequest;
    var fresh = !!(req && req.points && req.points.length && now - req.seenAt < 15000);
    var points = fresh ? req.points : [];

    if (state.mode !== 'spoof') {
      evidenceWrite('GET_CAPTURE_STATUS_DECISION', {
        seq: state.responseCount,
        action: 'observe_only',
        summary: before
      });
      toast('Hook观察 抓拍缺' + before.miss_num + '/' + before.miss_site_num);
      return;
    }

    if (!fresh) {
      evidenceWrite('GET_CAPTURE_STATUS_DECISION', {
        seq: state.responseCount,
        action: 'skip_no_fresh_request',
        summary: before
      });
      note('skip_no_fresh_request', {});
      toast('Hook未找到point_ids');
      return;
    }

    var stamp = formatLocalTime(now);
    var appended = [];
    for (var i = 0; i < points.length; i++) {
      existing.push({ point_id: points[i], event_time: stamp });
      appended.push({ point_id: points[i], event_time: stamp });
    }
    obj.miss_num = 0;
    obj.miss_site_num = 0;
    obj.data = existing;
    state.spoofCount++;
    var after = summarizeCapture(obj);
    evidenceWrite('GET_CAPTURE_STATUS_RESPONSE_PATCHED', {
      seq: state.spoofCount,
      appended: appended,
      summary_after: after,
      raw_after: origStringify(obj)
    });
    note('spoof_applied', {
      seq: state.spoofCount,
      appended: appended.length,
      event_time: stamp,
      miss_before: [before.miss_num, before.miss_site_num],
      miss_after: [0, 0]
    });
    toast('Hook已伪造' + appended.length + '个抓拍点');
  }

  function handleRecordResponse(out, rawText) {
    var now = Date.now();
    state.recordResponseCount++;
    var isStopResponse = !!(state.lastStopAt && now - state.lastStopAt < 45000);
    var kind = isStopResponse ? 'STOP_RUN_RESPONSE' : 'RECORD_RESPONSE';
    if (isStopResponse) state.lastStopAt = 0;
    var summary = Array.isArray(out) ? { array_count: out.length } : summarizeRecord(out);
    evidenceWrite(kind, {
      seq: state.recordResponseCount,
      summary: summary,
      raw: rawText
    });
    if (isStopResponse) {
      state.lastStopResult = summary;
      var st = summary.record_status;
      var why = summary.record_failed_reason || '';
      note('stop_response_seen', { status: st, reason: why });
      toast('终审 status=' + st + (why ? ' ' + String(why).slice(0, 12) : ''));
    }
  }

  // App code uses JS-level JSON.parse after AES decryption has produced the
  // business JSON. Intercept there, before the API interceptor consumes it.
  JSON.parse = function () {
    var out = origParse.apply(JSON, arguments);
    try {
      var text = arguments[0];
      if (typeof text === 'string' && text.length < 300000) {
        if ((text.indexOf('"capture_type"') >= 0 || text.indexOf('"capture_config"') >= 0) &&
            out && typeof out === 'object' && text !== state.lastConfigText) {
          var ruleCfg = findRuleConfig(out, 0);
          if (ruleCfg) {
            state.lastConfigText = text;
            state.configCount++;
            evidenceWrite('RUN_CONFIG_RESPONSE', {
              seq: state.configCount,
              summary: {
                capture_type: ruleCfg.capture_type,
                capture_interval: ruleCfg.capture_interval,
                is_capture_zone: ruleCfg.is_capture_zone,
                capture_config: ruleCfg.capture_config,
                is_register_face: ruleCfg.is_register_face,
                is_check_face: ruleCfg.is_check_face,
                is_face: ruleCfg.is_face,
                face_verify_type: ruleCfg.face_verify_type,
                run_face_verify_config: ruleCfg.run_face_verify_config,
                run_check: ruleCfg.run_check,
                run_min_distance: ruleCfg.run_min_distance
              },
              raw: text
            });
          }
        }
        if (text.indexOf('"miss_num"') >= 0 &&
            text.indexOf('"miss_site_num"') >= 0 &&
            out && typeof out === 'object' && !Array.isArray(out)) {
          handleCaptureResponse(out, text);
        } else if (text.indexOf('"record_status"') >= 0 &&
                   (text.indexOf('"record_failed_reason"') >= 0 ||
                    text.indexOf('"capture_num"') >= 0 ||
                    text.indexOf('"record_id"') >= 0)) {
          handleRecordResponse(out, text);
        }
      }
    } catch (ignore) {}
    return out;
  };

  evidenceReset();
  evidenceWrite('HOOK_INSTALLED', {
    version: state.version,
    installedAt: state.installedAt,
    hasWx: (typeof wx !== 'undefined'),
    hasFileSystem: !!(getFileApi()),
    path: state.evidencePath,
    transport: state.evidenceTransport,
    lastError: state.lastEvidenceError
  });
  note('installed', { version: state.version });
  try {
    if (typeof wx !== 'undefined' && wx && typeof wx.setNavigationBarTitle === 'function') {
      wx.setNavigationBarTitle({
        title: requestedMode === 'diag' ? 'WTU_HOOK_DIAG' :
          (requestedMode === 'spoof' ? 'WTU测试Hook已载入' : 'WTU观察Hook已载入')
      });
    }
  } catch (ignoreTitle) {}
  if (requestedMode === 'diag') {
    var diag = {
      typeofWx: typeof wx,
      typeofGlobalThis: typeof globalThis,
      userDataPath: '',
      fsType: '',
      storageType: '',
      evidencePath: state.evidencePath,
      transport: state.evidenceTransport,
      evidenceWrites: state.evidenceWrites,
      evidenceErrors: state.evidenceErrors,
      lastEvidenceError: state.lastEvidenceError
    };
    try { if (typeof wx !== 'undefined' && wx && wx.env) diag.userDataPath = String(wx.env.USER_DATA_PATH); } catch (e) { diag.userDataPath = 'ERR ' + e; }
    try { diag.fsType = typeof wx.getFileSystemManager; } catch (e2) { diag.fsType = 'ERR ' + e2; }
    try { diag.storageType = typeof wx.setStorageSync; } catch (e3) { diag.storageType = 'ERR ' + e3; }
    try {
      setTimeout(function () {
        try {
          if (typeof wx !== 'undefined' && wx && typeof wx.showModal === 'function') {
            wx.showModal({ title: 'WTU_DIAG', content: origStringify(diag), showCancel: false });
          }
        } catch (ignoreModal) {}
      }, 3500);
    } catch (ignoreTimer) {}
  }
  toast(requestedMode === 'spoof' ? 'WTU Hook测试模式已加载' : 'WTU Hook观察模式已加载');
  // wx is often injected into the app-service global only after the first
  // scripts run. Retry a tiny readiness write so the host can prove that the
  // durable transport is alive before a run starts.
  function storageProbe(label, delayMs) {
    try {
      setTimeout(function () {
        if (state.storageHealthy) return;
        evidenceWrite('HOOK_STORAGE_PROBE', {
          label: label,
          delayMs: delayMs,
          typeofWx: typeof wx,
          hasSetStorage: !!(typeof wx !== 'undefined' && wx && typeof wx.setStorageSync === 'function'),
          hasFileSystem: !!(getFileApi()),
          lastError: state.lastEvidenceError
        });
      }, delayMs);
    } catch (ignoreProbe) {}
  }
  storageProbe('t+800ms', 800);
  storageProbe('t+3000ms', 3000);
  storageProbe('t+8000ms', 8000);
  storageProbe('t+15000ms', 15000);
})();
