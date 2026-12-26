import Java from 'frida-java-bridge';

// Filled by build_agent.py. The marker is intentionally kept out of the
// payload itself so each injected copy can be recognised cheaply.
var PAYLOAD_TEXT = __PAYLOAD_JSON__;
var GUARD = '__wtuCaptureHookV6';
var stats = {
  stringCalls: 0,
  batchCalls: 0,
  scriptsPrefixed: 0,
  batchRequestsPrefixed: 0,
  hooks: []
};
// A >4 KiB heartbeat forces libc/GLib to flush frida-inject's stdout even when
// the APK captures it through a pipe or regular file instead of a TTY.
var HEARTBEAT_PAD = new Array(5001).join('x');

function report(kind, fields) {
  try {
    var msg = { app: 'wtu_capture_hook', kind: kind };
    if (fields) for (var k in fields) msg[k] = fields[k];
    send(msg);
  } catch (ignore) {}
}

function prefixScript(script) {
  if (typeof script !== 'string' || !script.length) return script;
  if (script.indexOf('WTU_CAPTURE_HOOK') >= 0 || script.indexOf(GUARD) >= 0) return script;
  stats.scriptsPrefixed++;
  // Preserve a leading directive prologue if present.
  var m = /^(\s*(?:\/\/[^\n]*\n|\/\*[\s\S]*?\*\/\s*)*)(['"])use strict\2\s*;/.exec(script);
  if (m) {
    var cut = m[0].length;
    return script.slice(0, cut) + '\n;' + PAYLOAD_TEXT + ';\n' + script.slice(cut);
  }
  return ';' + PAYLOAD_TEXT + ';\n' + script;
}

function install() {
  Java.perform(function () {
    var V8;
    try {
      V8 = Java.use('com.eclipsesource.mmv8.V8');
    } catch (e) {
      report('v8_class_missing', { error: String(e) });
      return;
    }

    // Single-script entry points. The overloaded names are obfuscated in
    // WeChat 8.0.80 but their Java signatures are stable for this build.
    var stringHooks = [
      ['i', ['java.lang.String', 'java.lang.String', 'int', 'java.lang.String', 'java.lang.String', 'int', 'com.eclipsesource.mmv8.ExecuteDetails']],
      ['q', ['java.lang.String', 'java.lang.String', 'int', 'java.lang.String', 'java.lang.String', 'int', 'com.eclipsesource.mmv8.ExecuteDetails']],
      ['k', ['java.lang.String', 'java.lang.String']],
      ['g', ['java.lang.String', 'java.lang.String']],
      ['a', ['java.lang.String', 'com.eclipsesource.mmv8.ExecuteDetails']]
    ];

    stringHooks.forEach(function (spec) {
      try {
        var method = V8[spec[0]].overload.apply(V8[spec[0]], spec[1]);
        method.implementation = function () {
          stats.stringCalls++;
          var args = Array.prototype.slice.call(arguments);
          try {
            if (typeof args[0] === 'string') args[0] = prefixScript(args[0]);
          } catch (e) {
            report('prefix_error', { method: spec[0], error: String(e) });
          }
          try {
            var r = method.call.apply(method, [this].concat(args));
            if (stats.stringCalls <= 8) {
              report('script_injected', {
                method: spec[0], calls: stats.stringCalls,
                prefixed: stats.scriptsPrefixed, runtime: String(this.m.value)
              });
            }
            return r;
          } catch (err) {
            report('v8_call_error', {
              method: spec[0], calls: stats.stringCalls,
              error: String(err), stack: String(err && err.stack || '').slice(0, 1200)
            });
            throw err;
          }
        };
        stats.hooks.push(spec[0]);
      } catch (e) {
        report('hook_skip', { method: spec[0], error: String(e) });
      }
    });

    // Batch entry points used during page startup and lifecycle dispatch.
    var batchHooks = [
      ['o', ['java.util.ArrayList', 'java.lang.String', 'com.eclipsesource.mmv8.ExecuteDetails']],
      ['m0', ['java.util.ArrayList', 'java.lang.String']]
    ];
    batchHooks.forEach(function (spec) {
      try {
        var method = V8[spec[0]].overload.apply(V8[spec[0]], spec[1]);
        method.implementation = function () {
          stats.batchCalls++;
          var args = Array.prototype.slice.call(arguments);
          try {
            var list = args[0];
            var count = list.size();
            for (var n = 0; n < count; n++) {
              try {
                var req = list.get(n);
                var field = req.scriptText;
                if (field && field.value != null) {
                  var old = String(field.value);
                  var next = prefixScript(old);
                  if (next !== old) {
                    field.value = next;
                    stats.batchRequestsPrefixed++;
                  }
                }
              } catch (ignore) {}
            }
          } catch (e) {
            report('batch_prefix_error', { method: spec[0], error: String(e) });
          }
          try {
            var r = method.call.apply(method, [this].concat(args));
            if (stats.batchCalls <= 4) {
              report('batch_injected', {
                method: spec[0], calls: stats.batchCalls,
                requests: stats.batchRequestsPrefixed
              });
            }
            return r;
          } catch (err) {
            report('v8_call_error', {
              method: spec[0], calls: stats.batchCalls,
              error: String(err), stack: String(err && err.stack || '').slice(0, 1200)
            });
            throw err;
          }
        };
        stats.hooks.push(spec[0]);
      } catch (e) {
        report('hook_skip', { method: spec[0], error: String(e) });
      }
    });

    report('hooks_ready', { hooks: stats.hooks });
  });
}

setImmediate(install);

// Periodic heartbeat proves the host-side agent is still alive. Logs with the
// "capture_*" markers are emitted from the app's own V8 through console/xlog
// when available.
setInterval(function () {
  report('heartbeat', {
    stringCalls: stats.stringCalls,
    batchCalls: stats.batchCalls,
    scriptsPrefixed: stats.scriptsPrefixed,
    batchRequestsPrefixed: stats.batchRequestsPrefixed,
    pad: HEARTBEAT_PAD
  });
}, 5000);
