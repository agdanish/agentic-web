// cli/src/main.ts
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";

// packages/schema/src/validator.js
var __getOwnPropNames = Object.getOwnPropertyNames;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var require_formats = __commonJS({
  "node_modules/ajv-formats/dist/formats.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    exports.formatNames = exports.fastFormats = exports.fullFormats = void 0;
    function fmtDef(validate, compare) {
      return { validate, compare };
    }
    exports.fullFormats = {
      // date: http://tools.ietf.org/html/rfc3339#section-5.6
      date: fmtDef(date, compareDate),
      // date-time: http://tools.ietf.org/html/rfc3339#section-5.6
      time: fmtDef(getTime(true), compareTime),
      "date-time": fmtDef(getDateTime(true), compareDateTime),
      "iso-time": fmtDef(getTime(), compareIsoTime),
      "iso-date-time": fmtDef(getDateTime(), compareIsoDateTime),
      // duration: https://tools.ietf.org/html/rfc3339#appendix-A
      duration: /^P(?!$)((\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+S)?)?|(\d+W)?)$/,
      uri,
      "uri-reference": /^(?:[a-z][a-z0-9+\-.]*:)?(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'"()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?(?:\?(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i,
      // uri-template: https://tools.ietf.org/html/rfc6570
      "uri-template": /^(?:(?:[^\x00-\x20"'<>%\\^`{|}]|%[0-9a-f]{2})|\{[+#./;?&=,!@|]?(?:[a-z0-9_]|%[0-9a-f]{2})+(?::[1-9][0-9]{0,3}|\*)?(?:,(?:[a-z0-9_]|%[0-9a-f]{2})+(?::[1-9][0-9]{0,3}|\*)?)*\})*$/i,
      // For the source: https://gist.github.com/dperini/729294
      // For test cases: https://mathiasbynens.be/demo/url-regex
      url: /^(?:https?|ftp):\/\/(?:\S+(?::\S*)?@)?(?:(?!(?:10|127)(?:\.\d{1,3}){3})(?!(?:169\.254|192\.168)(?:\.\d{1,3}){2})(?!172\.(?:1[6-9]|2\d|3[0-1])(?:\.\d{1,3}){2})(?:[1-9]\d?|1\d\d|2[01]\d|22[0-3])(?:\.(?:1?\d{1,2}|2[0-4]\d|25[0-5])){2}(?:\.(?:[1-9]\d?|1\d\d|2[0-4]\d|25[0-4]))|(?:(?:[a-z0-9\u{00a1}-\u{ffff}]+-)*[a-z0-9\u{00a1}-\u{ffff}]+)(?:\.(?:[a-z0-9\u{00a1}-\u{ffff}]+-)*[a-z0-9\u{00a1}-\u{ffff}]+)*(?:\.(?:[a-z\u{00a1}-\u{ffff}]{2,})))(?::\d{2,5})?(?:\/[^\s]*)?$/iu,
      email: /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i,
      hostname: /^(?=.{1,253}\.?$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[-0-9a-z]{0,61}[0-9a-z])?)*\.?$/i,
      // optimized https://www.safaribooksonline.com/library/view/regular-expressions-cookbook/9780596802837/ch07s16.html
      ipv4: /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/,
      ipv6: /^((([0-9a-f]{1,4}:){7}([0-9a-f]{1,4}|:))|(([0-9a-f]{1,4}:){6}(:[0-9a-f]{1,4}|((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){5}(((:[0-9a-f]{1,4}){1,2})|:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){4}(((:[0-9a-f]{1,4}){1,3})|((:[0-9a-f]{1,4})?:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){3}(((:[0-9a-f]{1,4}){1,4})|((:[0-9a-f]{1,4}){0,2}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){2}(((:[0-9a-f]{1,4}){1,5})|((:[0-9a-f]{1,4}){0,3}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){1}(((:[0-9a-f]{1,4}){1,6})|((:[0-9a-f]{1,4}){0,4}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(:(((:[0-9a-f]{1,4}){1,7})|((:[0-9a-f]{1,4}){0,5}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:)))$/i,
      regex,
      // uuid: http://tools.ietf.org/html/rfc4122
      uuid: /^(?:urn:uuid:)?[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i,
      // JSON-pointer: https://tools.ietf.org/html/rfc6901
      // uri fragment: https://tools.ietf.org/html/rfc3986#appendix-A
      "json-pointer": /^(?:\/(?:[^~/]|~0|~1)*)*$/,
      "json-pointer-uri-fragment": /^#(?:\/(?:[a-z0-9_\-.!$&'()*+,;:=@]|%[0-9a-f]{2}|~0|~1)*)*$/i,
      // relative JSON-pointer: http://tools.ietf.org/html/draft-luff-relative-json-pointer-00
      "relative-json-pointer": /^(?:0|[1-9][0-9]*)(?:#|(?:\/(?:[^~/]|~0|~1)*)*)$/,
      // the following formats are used by the openapi specification: https://spec.openapis.org/oas/v3.0.0#data-types
      // byte: https://github.com/miguelmota/is-base64
      byte,
      // signed 32 bit integer
      int32: { type: "number", validate: validateInt32 },
      // signed 64 bit integer
      int64: { type: "number", validate: validateInt64 },
      // C-type float
      float: { type: "number", validate: validateNumber },
      // C-type double
      double: { type: "number", validate: validateNumber },
      // hint to the UI to hide input strings
      password: true,
      // unchecked string payload
      binary: true
    };
    exports.fastFormats = {
      ...exports.fullFormats,
      date: fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\d$/, compareDate),
      time: fmtDef(/^(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)$/i, compareTime),
      "date-time": fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\dt(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)$/i, compareDateTime),
      "iso-time": fmtDef(/^(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)?$/i, compareIsoTime),
      "iso-date-time": fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\d[t\s](?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)?$/i, compareIsoDateTime),
      // uri: https://github.com/mafintosh/is-my-json-valid/blob/master/formats.js
      uri: /^(?:[a-z][a-z0-9+\-.]*:)(?:\/?\/)?[^\s]*$/i,
      "uri-reference": /^(?:(?:[a-z][a-z0-9+\-.]*:)?\/?\/)?(?:[^\\\s#][^\s#]*)?(?:#[^\\\s]*)?$/i,
      // email (sources from jsen validator):
      // http://stackoverflow.com/questions/201323/using-a-regular-expression-to-validate-an-email-address#answer-8829363
      // http://www.w3.org/TR/html5/forms.html#valid-e-mail-address (search for 'wilful violation')
      email: /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i
    };
    exports.formatNames = Object.keys(exports.fullFormats);
    function isLeapYear(year) {
      return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    }
    var DATE = /^(\d\d\d\d)-(\d\d)-(\d\d)$/;
    var DAYS = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    function date(str) {
      const matches = DATE.exec(str);
      if (!matches)
        return false;
      const year = +matches[1];
      const month = +matches[2];
      const day = +matches[3];
      return month >= 1 && month <= 12 && day >= 1 && day <= (month === 2 && isLeapYear(year) ? 29 : DAYS[month]);
    }
    function compareDate(d1, d2) {
      if (!(d1 && d2))
        return void 0;
      if (d1 > d2)
        return 1;
      if (d1 < d2)
        return -1;
      return 0;
    }
    var TIME = /^(\d\d):(\d\d):(\d\d(?:\.\d+)?)(z|([+-])(\d\d)(?::?(\d\d))?)?$/i;
    function getTime(strictTimeZone) {
      return function time(str) {
        const matches = TIME.exec(str);
        if (!matches)
          return false;
        const hr = +matches[1];
        const min = +matches[2];
        const sec = +matches[3];
        const tz = matches[4];
        const tzSign = matches[5] === "-" ? -1 : 1;
        const tzH = +(matches[6] || 0);
        const tzM = +(matches[7] || 0);
        if (tzH > 23 || tzM > 59 || strictTimeZone && !tz)
          return false;
        if (hr <= 23 && min <= 59 && sec < 60)
          return true;
        const utcMin = min - tzM * tzSign;
        const utcHr = hr - tzH * tzSign - (utcMin < 0 ? 1 : 0);
        return (utcHr === 23 || utcHr === -1) && (utcMin === 59 || utcMin === -1) && sec < 61;
      };
    }
    function compareTime(s1, s2) {
      if (!(s1 && s2))
        return void 0;
      const t1 = (/* @__PURE__ */ new Date("2020-01-01T" + s1)).valueOf();
      const t2 = (/* @__PURE__ */ new Date("2020-01-01T" + s2)).valueOf();
      if (!(t1 && t2))
        return void 0;
      return t1 - t2;
    }
    function compareIsoTime(t1, t2) {
      if (!(t1 && t2))
        return void 0;
      const a1 = TIME.exec(t1);
      const a2 = TIME.exec(t2);
      if (!(a1 && a2))
        return void 0;
      t1 = a1[1] + a1[2] + a1[3];
      t2 = a2[1] + a2[2] + a2[3];
      if (t1 > t2)
        return 1;
      if (t1 < t2)
        return -1;
      return 0;
    }
    var DATE_TIME_SEPARATOR = /t|\s/i;
    function getDateTime(strictTimeZone) {
      const time = getTime(strictTimeZone);
      return function date_time(str) {
        const dateTime = str.split(DATE_TIME_SEPARATOR);
        return dateTime.length === 2 && date(dateTime[0]) && time(dateTime[1]);
      };
    }
    function compareDateTime(dt1, dt2) {
      if (!(dt1 && dt2))
        return void 0;
      const d1 = new Date(dt1).valueOf();
      const d2 = new Date(dt2).valueOf();
      if (!(d1 && d2))
        return void 0;
      return d1 - d2;
    }
    function compareIsoDateTime(dt1, dt2) {
      if (!(dt1 && dt2))
        return void 0;
      const [d1, t1] = dt1.split(DATE_TIME_SEPARATOR);
      const [d2, t2] = dt2.split(DATE_TIME_SEPARATOR);
      const res = compareDate(d1, d2);
      if (res === void 0)
        return void 0;
      return res || compareTime(t1, t2);
    }
    var NOT_URI_FRAGMENT = /\/|:/;
    var URI = /^(?:[a-z][a-z0-9+\-.]*:)(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)(?:\?(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i;
    function uri(str) {
      return NOT_URI_FRAGMENT.test(str) && URI.test(str);
    }
    var BYTE = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/gm;
    function byte(str) {
      BYTE.lastIndex = 0;
      return BYTE.test(str);
    }
    var MIN_INT32 = -(2 ** 31);
    var MAX_INT32 = 2 ** 31 - 1;
    function validateInt32(value) {
      return Number.isInteger(value) && value <= MAX_INT32 && value >= MIN_INT32;
    }
    function validateInt64(value) {
      return Number.isInteger(value);
    }
    function validateNumber() {
      return true;
    }
    var Z_ANCHOR = /[^\\]\\Z/;
    function regex(str) {
      if (Z_ANCHOR.test(str))
        return false;
      try {
        new RegExp(str);
        return true;
      } catch (e) {
        return false;
      }
    }
  }
});
var require_fast_deep_equal = __commonJS({
  "node_modules/fast-deep-equal/index.js"(exports, module) {
    "use strict";
    module.exports = function equal(a, b) {
      if (a === b) return true;
      if (a && b && typeof a == "object" && typeof b == "object") {
        if (a.constructor !== b.constructor) return false;
        var length, i, keys;
        if (Array.isArray(a)) {
          length = a.length;
          if (length != b.length) return false;
          for (i = length; i-- !== 0; )
            if (!equal(a[i], b[i])) return false;
          return true;
        }
        if (a.constructor === RegExp) return a.source === b.source && a.flags === b.flags;
        if (a.valueOf !== Object.prototype.valueOf) return a.valueOf() === b.valueOf();
        if (a.toString !== Object.prototype.toString) return a.toString() === b.toString();
        keys = Object.keys(a);
        length = keys.length;
        if (length !== Object.keys(b).length) return false;
        for (i = length; i-- !== 0; )
          if (!Object.prototype.hasOwnProperty.call(b, keys[i])) return false;
        for (i = length; i-- !== 0; ) {
          var key = keys[i];
          if (!equal(a[key], b[key])) return false;
        }
        return true;
      }
      return a !== a && b !== b;
    };
  }
});
var require_equal = __commonJS({
  "node_modules/ajv/dist/runtime/equal.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var equal = require_fast_deep_equal();
    equal.code = 'require("ajv/dist/runtime/equal").default';
    exports.default = equal;
  }
});
var require_stdin = __commonJS({
  "<stdin>"(exports, module) {
    module.exports = validate20;
    module.exports.default = validate20;
    var schema31 = { "$schema": "https://json-schema.org/draft/2020-12/schema", "title": "promises.json", "description": "A company's published privacy promises and the suppliers behind them. Format version 0.1.", "type": "object", "additionalProperties": false, "required": ["schemaVersion", "company", "site", "lastUpdated", "promises", "suppliers"], "properties": { "schemaVersion": { "const": "0.1" }, "company": { "$ref": "#/$defs/text" }, "site": { "$ref": "#/$defs/httpsUrl" }, "lastUpdated": { "type": "string", "format": "date" }, "promises": { "type": "object", "additionalProperties": false, "required": ["dataLocation", "retention", "aiTraining", "breachNotice"], "properties": { "dataLocation": { "description": "Every region where customer data is stored or processed.", "$ref": "#/$defs/promise", "properties": { "value": { "if": { "type": "string" }, "then": { "const": "not_stated" }, "else": { "type": "array", "minItems": 1, "uniqueItems": true, "items": { "description": "An ISO 3166-1 alpha-2 country code such as US or DE, or EU or EEA.", "type": "string", "pattern": "^(EEA|[A-Z]{2})$" } } } } }, "retention": { "description": "Days until customer data is deleted after the contract ends.", "$ref": "#/$defs/promise", "properties": { "value": { "if": { "type": "string" }, "then": { "const": "not_stated" }, "else": { "type": "integer", "minimum": 0 } } } }, "aiTraining": { "description": "Whether customer data trains AI. opt_in: only if the customer agrees. opt_out: by default, until the customer objects.", "$ref": "#/$defs/promise", "properties": { "value": { "enum": ["never", "opt_in", "opt_out", "yes", "not_stated"] } } }, "breachNotice": { "description": "Hours until customers are told about a breach, and whose awareness starts the clock.", "$ref": "#/$defs/promise", "properties": { "value": { "if": { "type": "string" }, "then": { "const": "not_stated" }, "else": { "type": "object", "additionalProperties": false, "required": ["hours", "clockStart"], "properties": { "hours": { "type": "number", "minimum": 0 }, "clockStart": { "enum": ["own_awareness", "supplier_awareness", "not_stated"] } } } } } } } }, "suppliers": { "description": "Suppliers that handle customer data. Use an empty list when there are none.", "type": "array", "items": { "type": "object", "additionalProperties": false, "required": ["site", "purpose", "dataTypes", "plans"], "properties": { "site": { "$ref": "#/$defs/httpsUrl" }, "purpose": { "$ref": "#/$defs/text" }, "dataTypes": { "$ref": "#/$defs/textList" }, "plans": { "description": "This company's own plans that the supplier is used for.", "$ref": "#/$defs/textList" }, "supplierPlan": { "description": "The plan this company buys from the supplier, as the supplier names it. It decides which of the supplier's own suppliers are involved.", "$ref": "#/$defs/text" } } } } }, "$defs": { "text": { "type": "string", "pattern": "\\S" }, "textList": { "type": "array", "minItems": 1, "uniqueItems": true, "items": { "$ref": "#/$defs/text" } }, "httpsUrl": { "type": "string", "format": "uri", "pattern": "^https://" }, "promise": { "description": "A value with its source. The source is optional only when the value is not_stated.", "type": "object", "additionalProperties": false, "required": ["value"], "properties": { "value": true, "sourceUrl": { "$ref": "#/$defs/httpsUrl" }, "sourceQuote": { "$ref": "#/$defs/text" } }, "if": { "required": ["value"], "properties": { "value": { "const": "not_stated" } } }, "else": { "required": ["sourceUrl", "sourceQuote"] } } } };
    var pattern4 = new RegExp("\\S", "u");
    var pattern5 = new RegExp("^https://", "u");
    var pattern8 = new RegExp("^(EEA|[A-Z]{2})$", "u");
    var formats0 = require_formats().fullFormats.uri;
    var formats2 = require_formats().fullFormats.date;
    function validate21(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
      let vErrors = null;
      let errors = 0;
      const evaluated0 = validate21.evaluated;
      if (evaluated0.dynamicProps) {
        evaluated0.props = void 0;
      }
      if (evaluated0.dynamicItems) {
        evaluated0.items = void 0;
      }
      const _errs1 = errors;
      let valid0 = true;
      const _errs2 = errors;
      if (data && typeof data == "object" && !Array.isArray(data)) {
        let missing0;
        if (data.value === void 0 && (missing0 = "value")) {
          const err0 = {};
          if (vErrors === null) {
            vErrors = [err0];
          } else {
            vErrors.push(err0);
          }
          errors++;
        } else {
          if (data.value !== void 0) {
            if ("not_stated" !== data.value) {
              const err1 = {};
              if (vErrors === null) {
                vErrors = [err1];
              } else {
                vErrors.push(err1);
              }
              errors++;
            }
          }
        }
      }
      var _valid0 = _errs2 === errors;
      errors = _errs1;
      if (vErrors !== null) {
        if (_errs1) {
          vErrors.length = _errs1;
        } else {
          vErrors = null;
        }
      }
      if (!_valid0) {
        const _errs4 = errors;
        if (data && typeof data == "object" && !Array.isArray(data)) {
          if (data.sourceUrl === void 0) {
            const err2 = { instancePath, schemaPath: "#/else/required", keyword: "required", params: { missingProperty: "sourceUrl" }, message: "must have required property 'sourceUrl'" };
            if (vErrors === null) {
              vErrors = [err2];
            } else {
              vErrors.push(err2);
            }
            errors++;
          }
          if (data.sourceQuote === void 0) {
            const err3 = { instancePath, schemaPath: "#/else/required", keyword: "required", params: { missingProperty: "sourceQuote" }, message: "must have required property 'sourceQuote'" };
            if (vErrors === null) {
              vErrors = [err3];
            } else {
              vErrors.push(err3);
            }
            errors++;
          }
        }
        var _valid0 = _errs4 === errors;
        valid0 = _valid0;
      }
      if (!valid0) {
        const err4 = { instancePath, schemaPath: "#/if", keyword: "if", params: { failingKeyword: "else" }, message: 'must match "else" schema' };
        if (vErrors === null) {
          vErrors = [err4];
        } else {
          vErrors.push(err4);
        }
        errors++;
      }
      if (data && typeof data == "object" && !Array.isArray(data)) {
        if (data.value === void 0) {
          const err5 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "value" }, message: "must have required property 'value'" };
          if (vErrors === null) {
            vErrors = [err5];
          } else {
            vErrors.push(err5);
          }
          errors++;
        }
        for (const key0 in data) {
          if (!(key0 === "value" || key0 === "sourceUrl" || key0 === "sourceQuote")) {
            const err6 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
            if (vErrors === null) {
              vErrors = [err6];
            } else {
              vErrors.push(err6);
            }
            errors++;
          }
        }
        if (data.sourceUrl !== void 0) {
          let data1 = data.sourceUrl;
          if (typeof data1 === "string") {
            if (!pattern5.test(data1)) {
              const err7 = { instancePath: instancePath + "/sourceUrl", schemaPath: "#/$defs/httpsUrl/pattern", keyword: "pattern", params: { pattern: "^https://" }, message: 'must match pattern "^https://"' };
              if (vErrors === null) {
                vErrors = [err7];
              } else {
                vErrors.push(err7);
              }
              errors++;
            }
            if (!formats0(data1)) {
              const err8 = { instancePath: instancePath + "/sourceUrl", schemaPath: "#/$defs/httpsUrl/format", keyword: "format", params: { format: "uri" }, message: 'must match format "uri"' };
              if (vErrors === null) {
                vErrors = [err8];
              } else {
                vErrors.push(err8);
              }
              errors++;
            }
          } else {
            const err9 = { instancePath: instancePath + "/sourceUrl", schemaPath: "#/$defs/httpsUrl/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err9];
            } else {
              vErrors.push(err9);
            }
            errors++;
          }
        }
        if (data.sourceQuote !== void 0) {
          let data2 = data.sourceQuote;
          if (typeof data2 === "string") {
            if (!pattern4.test(data2)) {
              const err10 = { instancePath: instancePath + "/sourceQuote", schemaPath: "#/$defs/text/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' };
              if (vErrors === null) {
                vErrors = [err10];
              } else {
                vErrors.push(err10);
              }
              errors++;
            }
          } else {
            const err11 = { instancePath: instancePath + "/sourceQuote", schemaPath: "#/$defs/text/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err11];
            } else {
              vErrors.push(err11);
            }
            errors++;
          }
        }
      } else {
        const err12 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err12];
        } else {
          vErrors.push(err12);
        }
        errors++;
      }
      validate21.errors = vErrors;
      return errors === 0;
    }
    validate21.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
    var func0 = require_equal().default;
    function validate26(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
      let vErrors = null;
      let errors = 0;
      const evaluated0 = validate26.evaluated;
      if (evaluated0.dynamicProps) {
        evaluated0.props = void 0;
      }
      if (evaluated0.dynamicItems) {
        evaluated0.items = void 0;
      }
      if (Array.isArray(data)) {
        if (data.length < 1) {
          const err0 = { instancePath, schemaPath: "#/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" };
          if (vErrors === null) {
            vErrors = [err0];
          } else {
            vErrors.push(err0);
          }
          errors++;
        }
        const len0 = data.length;
        for (let i0 = 0; i0 < len0; i0++) {
          let data0 = data[i0];
          if (typeof data0 === "string") {
            if (!pattern4.test(data0)) {
              const err1 = { instancePath: instancePath + "/" + i0, schemaPath: "#/$defs/text/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' };
              if (vErrors === null) {
                vErrors = [err1];
              } else {
                vErrors.push(err1);
              }
              errors++;
            }
          } else {
            const err2 = { instancePath: instancePath + "/" + i0, schemaPath: "#/$defs/text/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err2];
            } else {
              vErrors.push(err2);
            }
            errors++;
          }
        }
        let i1 = data.length;
        let j0;
        if (i1 > 1) {
          outer0: for (; i1--; ) {
            for (j0 = i1; j0--; ) {
              if (func0(data[i1], data[j0])) {
                const err3 = { instancePath, schemaPath: "#/uniqueItems", keyword: "uniqueItems", params: { i: i1, j: j0 }, message: "must NOT have duplicate items (items ## " + j0 + " and " + i1 + " are identical)" };
                if (vErrors === null) {
                  vErrors = [err3];
                } else {
                  vErrors.push(err3);
                }
                errors++;
                break outer0;
              }
            }
          }
        }
      } else {
        const err4 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err4];
        } else {
          vErrors.push(err4);
        }
        errors++;
      }
      validate26.errors = vErrors;
      return errors === 0;
    }
    validate26.evaluated = { "items": true, "dynamicProps": false, "dynamicItems": false };
    function validate20(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
      let vErrors = null;
      let errors = 0;
      const evaluated0 = validate20.evaluated;
      if (evaluated0.dynamicProps) {
        evaluated0.props = void 0;
      }
      if (evaluated0.dynamicItems) {
        evaluated0.items = void 0;
      }
      if (data && typeof data == "object" && !Array.isArray(data)) {
        if (data.schemaVersion === void 0) {
          const err0 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "schemaVersion" }, message: "must have required property 'schemaVersion'" };
          if (vErrors === null) {
            vErrors = [err0];
          } else {
            vErrors.push(err0);
          }
          errors++;
        }
        if (data.company === void 0) {
          const err1 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "company" }, message: "must have required property 'company'" };
          if (vErrors === null) {
            vErrors = [err1];
          } else {
            vErrors.push(err1);
          }
          errors++;
        }
        if (data.site === void 0) {
          const err2 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "site" }, message: "must have required property 'site'" };
          if (vErrors === null) {
            vErrors = [err2];
          } else {
            vErrors.push(err2);
          }
          errors++;
        }
        if (data.lastUpdated === void 0) {
          const err3 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "lastUpdated" }, message: "must have required property 'lastUpdated'" };
          if (vErrors === null) {
            vErrors = [err3];
          } else {
            vErrors.push(err3);
          }
          errors++;
        }
        if (data.promises === void 0) {
          const err4 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "promises" }, message: "must have required property 'promises'" };
          if (vErrors === null) {
            vErrors = [err4];
          } else {
            vErrors.push(err4);
          }
          errors++;
        }
        if (data.suppliers === void 0) {
          const err5 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "suppliers" }, message: "must have required property 'suppliers'" };
          if (vErrors === null) {
            vErrors = [err5];
          } else {
            vErrors.push(err5);
          }
          errors++;
        }
        for (const key0 in data) {
          if (!(key0 === "schemaVersion" || key0 === "company" || key0 === "site" || key0 === "lastUpdated" || key0 === "promises" || key0 === "suppliers")) {
            const err6 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
            if (vErrors === null) {
              vErrors = [err6];
            } else {
              vErrors.push(err6);
            }
            errors++;
          }
        }
        if (data.schemaVersion !== void 0) {
          if ("0.1" !== data.schemaVersion) {
            const err7 = { instancePath: instancePath + "/schemaVersion", schemaPath: "#/properties/schemaVersion/const", keyword: "const", params: { allowedValue: "0.1" }, message: "must be equal to constant" };
            if (vErrors === null) {
              vErrors = [err7];
            } else {
              vErrors.push(err7);
            }
            errors++;
          }
        }
        if (data.company !== void 0) {
          let data1 = data.company;
          if (typeof data1 === "string") {
            if (!pattern4.test(data1)) {
              const err8 = { instancePath: instancePath + "/company", schemaPath: "#/$defs/text/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' };
              if (vErrors === null) {
                vErrors = [err8];
              } else {
                vErrors.push(err8);
              }
              errors++;
            }
          } else {
            const err9 = { instancePath: instancePath + "/company", schemaPath: "#/$defs/text/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err9];
            } else {
              vErrors.push(err9);
            }
            errors++;
          }
        }
        if (data.site !== void 0) {
          let data2 = data.site;
          if (typeof data2 === "string") {
            if (!pattern5.test(data2)) {
              const err10 = { instancePath: instancePath + "/site", schemaPath: "#/$defs/httpsUrl/pattern", keyword: "pattern", params: { pattern: "^https://" }, message: 'must match pattern "^https://"' };
              if (vErrors === null) {
                vErrors = [err10];
              } else {
                vErrors.push(err10);
              }
              errors++;
            }
            if (!formats0(data2)) {
              const err11 = { instancePath: instancePath + "/site", schemaPath: "#/$defs/httpsUrl/format", keyword: "format", params: { format: "uri" }, message: 'must match format "uri"' };
              if (vErrors === null) {
                vErrors = [err11];
              } else {
                vErrors.push(err11);
              }
              errors++;
            }
          } else {
            const err12 = { instancePath: instancePath + "/site", schemaPath: "#/$defs/httpsUrl/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err12];
            } else {
              vErrors.push(err12);
            }
            errors++;
          }
        }
        if (data.lastUpdated !== void 0) {
          let data3 = data.lastUpdated;
          if (typeof data3 === "string") {
            if (!formats2.validate(data3)) {
              const err13 = { instancePath: instancePath + "/lastUpdated", schemaPath: "#/properties/lastUpdated/format", keyword: "format", params: { format: "date" }, message: 'must match format "date"' };
              if (vErrors === null) {
                vErrors = [err13];
              } else {
                vErrors.push(err13);
              }
              errors++;
            }
          } else {
            const err14 = { instancePath: instancePath + "/lastUpdated", schemaPath: "#/properties/lastUpdated/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err14];
            } else {
              vErrors.push(err14);
            }
            errors++;
          }
        }
        if (data.promises !== void 0) {
          let data4 = data.promises;
          if (data4 && typeof data4 == "object" && !Array.isArray(data4)) {
            if (data4.dataLocation === void 0) {
              const err15 = { instancePath: instancePath + "/promises", schemaPath: "#/properties/promises/required", keyword: "required", params: { missingProperty: "dataLocation" }, message: "must have required property 'dataLocation'" };
              if (vErrors === null) {
                vErrors = [err15];
              } else {
                vErrors.push(err15);
              }
              errors++;
            }
            if (data4.retention === void 0) {
              const err16 = { instancePath: instancePath + "/promises", schemaPath: "#/properties/promises/required", keyword: "required", params: { missingProperty: "retention" }, message: "must have required property 'retention'" };
              if (vErrors === null) {
                vErrors = [err16];
              } else {
                vErrors.push(err16);
              }
              errors++;
            }
            if (data4.aiTraining === void 0) {
              const err17 = { instancePath: instancePath + "/promises", schemaPath: "#/properties/promises/required", keyword: "required", params: { missingProperty: "aiTraining" }, message: "must have required property 'aiTraining'" };
              if (vErrors === null) {
                vErrors = [err17];
              } else {
                vErrors.push(err17);
              }
              errors++;
            }
            if (data4.breachNotice === void 0) {
              const err18 = { instancePath: instancePath + "/promises", schemaPath: "#/properties/promises/required", keyword: "required", params: { missingProperty: "breachNotice" }, message: "must have required property 'breachNotice'" };
              if (vErrors === null) {
                vErrors = [err18];
              } else {
                vErrors.push(err18);
              }
              errors++;
            }
            for (const key1 in data4) {
              if (!(key1 === "dataLocation" || key1 === "retention" || key1 === "aiTraining" || key1 === "breachNotice")) {
                const err19 = { instancePath: instancePath + "/promises", schemaPath: "#/properties/promises/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key1 }, message: "must NOT have additional properties" };
                if (vErrors === null) {
                  vErrors = [err19];
                } else {
                  vErrors.push(err19);
                }
                errors++;
              }
            }
            if (data4.dataLocation !== void 0) {
              let data5 = data4.dataLocation;
              if (!validate21(data5, { instancePath: instancePath + "/promises/dataLocation", parentData: data4, parentDataProperty: "dataLocation", rootData, dynamicAnchors })) {
                vErrors = vErrors === null ? validate21.errors : vErrors.concat(validate21.errors);
                errors = vErrors.length;
              }
              if (data5 && typeof data5 == "object" && !Array.isArray(data5)) {
                if (data5.value !== void 0) {
                  let data6 = data5.value;
                  const _errs16 = errors;
                  let valid5 = true;
                  const _errs17 = errors;
                  if (typeof data6 !== "string") {
                    const err20 = {};
                    if (vErrors === null) {
                      vErrors = [err20];
                    } else {
                      vErrors.push(err20);
                    }
                    errors++;
                  }
                  var _valid0 = _errs17 === errors;
                  errors = _errs16;
                  if (vErrors !== null) {
                    if (_errs16) {
                      vErrors.length = _errs16;
                    } else {
                      vErrors = null;
                    }
                  }
                  let ifClause0;
                  if (_valid0) {
                    const _errs19 = errors;
                    if ("not_stated" !== data6) {
                      const err21 = { instancePath: instancePath + "/promises/dataLocation/value", schemaPath: "#/properties/promises/properties/dataLocation/properties/value/then/const", keyword: "const", params: { allowedValue: "not_stated" }, message: "must be equal to constant" };
                      if (vErrors === null) {
                        vErrors = [err21];
                      } else {
                        vErrors.push(err21);
                      }
                      errors++;
                    }
                    var _valid0 = _errs19 === errors;
                    valid5 = _valid0;
                    ifClause0 = "then";
                  } else {
                    const _errs20 = errors;
                    if (Array.isArray(data6)) {
                      if (data6.length < 1) {
                        const err22 = { instancePath: instancePath + "/promises/dataLocation/value", schemaPath: "#/properties/promises/properties/dataLocation/properties/value/else/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" };
                        if (vErrors === null) {
                          vErrors = [err22];
                        } else {
                          vErrors.push(err22);
                        }
                        errors++;
                      }
                      const len0 = data6.length;
                      for (let i0 = 0; i0 < len0; i0++) {
                        let data7 = data6[i0];
                        if (typeof data7 === "string") {
                          if (!pattern8.test(data7)) {
                            const err23 = { instancePath: instancePath + "/promises/dataLocation/value/" + i0, schemaPath: "#/properties/promises/properties/dataLocation/properties/value/else/items/pattern", keyword: "pattern", params: { pattern: "^(EEA|[A-Z]{2})$" }, message: 'must match pattern "^(EEA|[A-Z]{2})$"' };
                            if (vErrors === null) {
                              vErrors = [err23];
                            } else {
                              vErrors.push(err23);
                            }
                            errors++;
                          }
                        } else {
                          const err24 = { instancePath: instancePath + "/promises/dataLocation/value/" + i0, schemaPath: "#/properties/promises/properties/dataLocation/properties/value/else/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                          if (vErrors === null) {
                            vErrors = [err24];
                          } else {
                            vErrors.push(err24);
                          }
                          errors++;
                        }
                      }
                      let i1 = data6.length;
                      let j0;
                      if (i1 > 1) {
                        const indices0 = {};
                        for (; i1--; ) {
                          let item0 = data6[i1];
                          if (typeof item0 !== "string") {
                            continue;
                          }
                          if (typeof indices0[item0] == "number") {
                            j0 = indices0[item0];
                            const err25 = { instancePath: instancePath + "/promises/dataLocation/value", schemaPath: "#/properties/promises/properties/dataLocation/properties/value/else/uniqueItems", keyword: "uniqueItems", params: { i: i1, j: j0 }, message: "must NOT have duplicate items (items ## " + j0 + " and " + i1 + " are identical)" };
                            if (vErrors === null) {
                              vErrors = [err25];
                            } else {
                              vErrors.push(err25);
                            }
                            errors++;
                            break;
                          }
                          indices0[item0] = i1;
                        }
                      }
                    } else {
                      const err26 = { instancePath: instancePath + "/promises/dataLocation/value", schemaPath: "#/properties/promises/properties/dataLocation/properties/value/else/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                      if (vErrors === null) {
                        vErrors = [err26];
                      } else {
                        vErrors.push(err26);
                      }
                      errors++;
                    }
                    var _valid0 = _errs20 === errors;
                    valid5 = _valid0;
                    ifClause0 = "else";
                  }
                  if (!valid5) {
                    const err27 = { instancePath: instancePath + "/promises/dataLocation/value", schemaPath: "#/properties/promises/properties/dataLocation/properties/value/if", keyword: "if", params: { failingKeyword: ifClause0 }, message: 'must match "' + ifClause0 + '" schema' };
                    if (vErrors === null) {
                      vErrors = [err27];
                    } else {
                      vErrors.push(err27);
                    }
                    errors++;
                  }
                }
              }
            }
            if (data4.retention !== void 0) {
              let data8 = data4.retention;
              if (!validate21(data8, { instancePath: instancePath + "/promises/retention", parentData: data4, parentDataProperty: "retention", rootData, dynamicAnchors })) {
                vErrors = vErrors === null ? validate21.errors : vErrors.concat(validate21.errors);
                errors = vErrors.length;
              }
              if (data8 && typeof data8 == "object" && !Array.isArray(data8)) {
                if (data8.value !== void 0) {
                  let data9 = data8.value;
                  const _errs26 = errors;
                  let valid10 = true;
                  const _errs27 = errors;
                  if (typeof data9 !== "string") {
                    const err28 = {};
                    if (vErrors === null) {
                      vErrors = [err28];
                    } else {
                      vErrors.push(err28);
                    }
                    errors++;
                  }
                  var _valid1 = _errs27 === errors;
                  errors = _errs26;
                  if (vErrors !== null) {
                    if (_errs26) {
                      vErrors.length = _errs26;
                    } else {
                      vErrors = null;
                    }
                  }
                  let ifClause1;
                  if (_valid1) {
                    const _errs29 = errors;
                    if ("not_stated" !== data9) {
                      const err29 = { instancePath: instancePath + "/promises/retention/value", schemaPath: "#/properties/promises/properties/retention/properties/value/then/const", keyword: "const", params: { allowedValue: "not_stated" }, message: "must be equal to constant" };
                      if (vErrors === null) {
                        vErrors = [err29];
                      } else {
                        vErrors.push(err29);
                      }
                      errors++;
                    }
                    var _valid1 = _errs29 === errors;
                    valid10 = _valid1;
                    ifClause1 = "then";
                  } else {
                    const _errs30 = errors;
                    if (!(typeof data9 == "number" && (!(data9 % 1) && !isNaN(data9)) && isFinite(data9))) {
                      const err30 = { instancePath: instancePath + "/promises/retention/value", schemaPath: "#/properties/promises/properties/retention/properties/value/else/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
                      if (vErrors === null) {
                        vErrors = [err30];
                      } else {
                        vErrors.push(err30);
                      }
                      errors++;
                    }
                    if (typeof data9 == "number" && isFinite(data9)) {
                      if (data9 < 0 || isNaN(data9)) {
                        const err31 = { instancePath: instancePath + "/promises/retention/value", schemaPath: "#/properties/promises/properties/retention/properties/value/else/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
                        if (vErrors === null) {
                          vErrors = [err31];
                        } else {
                          vErrors.push(err31);
                        }
                        errors++;
                      }
                    }
                    var _valid1 = _errs30 === errors;
                    valid10 = _valid1;
                    ifClause1 = "else";
                  }
                  if (!valid10) {
                    const err32 = { instancePath: instancePath + "/promises/retention/value", schemaPath: "#/properties/promises/properties/retention/properties/value/if", keyword: "if", params: { failingKeyword: ifClause1 }, message: 'must match "' + ifClause1 + '" schema' };
                    if (vErrors === null) {
                      vErrors = [err32];
                    } else {
                      vErrors.push(err32);
                    }
                    errors++;
                  }
                }
              }
            }
            if (data4.aiTraining !== void 0) {
              let data10 = data4.aiTraining;
              if (!validate21(data10, { instancePath: instancePath + "/promises/aiTraining", parentData: data4, parentDataProperty: "aiTraining", rootData, dynamicAnchors })) {
                vErrors = vErrors === null ? validate21.errors : vErrors.concat(validate21.errors);
                errors = vErrors.length;
              }
              if (data10 && typeof data10 == "object" && !Array.isArray(data10)) {
                if (data10.value !== void 0) {
                  let data11 = data10.value;
                  if (!(data11 === "never" || data11 === "opt_in" || data11 === "opt_out" || data11 === "yes" || data11 === "not_stated")) {
                    const err33 = { instancePath: instancePath + "/promises/aiTraining/value", schemaPath: "#/properties/promises/properties/aiTraining/properties/value/enum", keyword: "enum", params: { allowedValues: schema31.properties.promises.properties.aiTraining.properties.value.enum }, message: "must be equal to one of the allowed values" };
                    if (vErrors === null) {
                      vErrors = [err33];
                    } else {
                      vErrors.push(err33);
                    }
                    errors++;
                  }
                }
              }
            }
            if (data4.breachNotice !== void 0) {
              let data12 = data4.breachNotice;
              if (!validate21(data12, { instancePath: instancePath + "/promises/breachNotice", parentData: data4, parentDataProperty: "breachNotice", rootData, dynamicAnchors })) {
                vErrors = vErrors === null ? validate21.errors : vErrors.concat(validate21.errors);
                errors = vErrors.length;
              }
              if (data12 && typeof data12 == "object" && !Array.isArray(data12)) {
                if (data12.value !== void 0) {
                  let data13 = data12.value;
                  const _errs36 = errors;
                  let valid13 = true;
                  const _errs37 = errors;
                  if (typeof data13 !== "string") {
                    const err34 = {};
                    if (vErrors === null) {
                      vErrors = [err34];
                    } else {
                      vErrors.push(err34);
                    }
                    errors++;
                  }
                  var _valid2 = _errs37 === errors;
                  errors = _errs36;
                  if (vErrors !== null) {
                    if (_errs36) {
                      vErrors.length = _errs36;
                    } else {
                      vErrors = null;
                    }
                  }
                  let ifClause2;
                  if (_valid2) {
                    const _errs39 = errors;
                    if ("not_stated" !== data13) {
                      const err35 = { instancePath: instancePath + "/promises/breachNotice/value", schemaPath: "#/properties/promises/properties/breachNotice/properties/value/then/const", keyword: "const", params: { allowedValue: "not_stated" }, message: "must be equal to constant" };
                      if (vErrors === null) {
                        vErrors = [err35];
                      } else {
                        vErrors.push(err35);
                      }
                      errors++;
                    }
                    var _valid2 = _errs39 === errors;
                    valid13 = _valid2;
                    ifClause2 = "then";
                  } else {
                    const _errs40 = errors;
                    if (data13 && typeof data13 == "object" && !Array.isArray(data13)) {
                      if (data13.hours === void 0) {
                        const err36 = { instancePath: instancePath + "/promises/breachNotice/value", schemaPath: "#/properties/promises/properties/breachNotice/properties/value/else/required", keyword: "required", params: { missingProperty: "hours" }, message: "must have required property 'hours'" };
                        if (vErrors === null) {
                          vErrors = [err36];
                        } else {
                          vErrors.push(err36);
                        }
                        errors++;
                      }
                      if (data13.clockStart === void 0) {
                        const err37 = { instancePath: instancePath + "/promises/breachNotice/value", schemaPath: "#/properties/promises/properties/breachNotice/properties/value/else/required", keyword: "required", params: { missingProperty: "clockStart" }, message: "must have required property 'clockStart'" };
                        if (vErrors === null) {
                          vErrors = [err37];
                        } else {
                          vErrors.push(err37);
                        }
                        errors++;
                      }
                      for (const key2 in data13) {
                        if (!(key2 === "hours" || key2 === "clockStart")) {
                          const err38 = { instancePath: instancePath + "/promises/breachNotice/value", schemaPath: "#/properties/promises/properties/breachNotice/properties/value/else/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key2 }, message: "must NOT have additional properties" };
                          if (vErrors === null) {
                            vErrors = [err38];
                          } else {
                            vErrors.push(err38);
                          }
                          errors++;
                        }
                      }
                      if (data13.hours !== void 0) {
                        let data14 = data13.hours;
                        if (typeof data14 == "number" && isFinite(data14)) {
                          if (data14 < 0 || isNaN(data14)) {
                            const err39 = { instancePath: instancePath + "/promises/breachNotice/value/hours", schemaPath: "#/properties/promises/properties/breachNotice/properties/value/else/properties/hours/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
                            if (vErrors === null) {
                              vErrors = [err39];
                            } else {
                              vErrors.push(err39);
                            }
                            errors++;
                          }
                        } else {
                          const err40 = { instancePath: instancePath + "/promises/breachNotice/value/hours", schemaPath: "#/properties/promises/properties/breachNotice/properties/value/else/properties/hours/type", keyword: "type", params: { type: "number" }, message: "must be number" };
                          if (vErrors === null) {
                            vErrors = [err40];
                          } else {
                            vErrors.push(err40);
                          }
                          errors++;
                        }
                      }
                      if (data13.clockStart !== void 0) {
                        let data15 = data13.clockStart;
                        if (!(data15 === "own_awareness" || data15 === "supplier_awareness" || data15 === "not_stated")) {
                          const err41 = { instancePath: instancePath + "/promises/breachNotice/value/clockStart", schemaPath: "#/properties/promises/properties/breachNotice/properties/value/else/properties/clockStart/enum", keyword: "enum", params: { allowedValues: schema31.properties.promises.properties.breachNotice.properties.value.else.properties.clockStart.enum }, message: "must be equal to one of the allowed values" };
                          if (vErrors === null) {
                            vErrors = [err41];
                          } else {
                            vErrors.push(err41);
                          }
                          errors++;
                        }
                      }
                    } else {
                      const err42 = { instancePath: instancePath + "/promises/breachNotice/value", schemaPath: "#/properties/promises/properties/breachNotice/properties/value/else/type", keyword: "type", params: { type: "object" }, message: "must be object" };
                      if (vErrors === null) {
                        vErrors = [err42];
                      } else {
                        vErrors.push(err42);
                      }
                      errors++;
                    }
                    var _valid2 = _errs40 === errors;
                    valid13 = _valid2;
                    ifClause2 = "else";
                  }
                  if (!valid13) {
                    const err43 = { instancePath: instancePath + "/promises/breachNotice/value", schemaPath: "#/properties/promises/properties/breachNotice/properties/value/if", keyword: "if", params: { failingKeyword: ifClause2 }, message: 'must match "' + ifClause2 + '" schema' };
                    if (vErrors === null) {
                      vErrors = [err43];
                    } else {
                      vErrors.push(err43);
                    }
                    errors++;
                  }
                }
              }
            }
          } else {
            const err44 = { instancePath: instancePath + "/promises", schemaPath: "#/properties/promises/type", keyword: "type", params: { type: "object" }, message: "must be object" };
            if (vErrors === null) {
              vErrors = [err44];
            } else {
              vErrors.push(err44);
            }
            errors++;
          }
        }
        if (data.suppliers !== void 0) {
          let data16 = data.suppliers;
          if (Array.isArray(data16)) {
            const len1 = data16.length;
            for (let i2 = 0; i2 < len1; i2++) {
              let data17 = data16[i2];
              if (data17 && typeof data17 == "object" && !Array.isArray(data17)) {
                if (data17.site === void 0) {
                  const err45 = { instancePath: instancePath + "/suppliers/" + i2, schemaPath: "#/properties/suppliers/items/required", keyword: "required", params: { missingProperty: "site" }, message: "must have required property 'site'" };
                  if (vErrors === null) {
                    vErrors = [err45];
                  } else {
                    vErrors.push(err45);
                  }
                  errors++;
                }
                if (data17.purpose === void 0) {
                  const err46 = { instancePath: instancePath + "/suppliers/" + i2, schemaPath: "#/properties/suppliers/items/required", keyword: "required", params: { missingProperty: "purpose" }, message: "must have required property 'purpose'" };
                  if (vErrors === null) {
                    vErrors = [err46];
                  } else {
                    vErrors.push(err46);
                  }
                  errors++;
                }
                if (data17.dataTypes === void 0) {
                  const err47 = { instancePath: instancePath + "/suppliers/" + i2, schemaPath: "#/properties/suppliers/items/required", keyword: "required", params: { missingProperty: "dataTypes" }, message: "must have required property 'dataTypes'" };
                  if (vErrors === null) {
                    vErrors = [err47];
                  } else {
                    vErrors.push(err47);
                  }
                  errors++;
                }
                if (data17.plans === void 0) {
                  const err48 = { instancePath: instancePath + "/suppliers/" + i2, schemaPath: "#/properties/suppliers/items/required", keyword: "required", params: { missingProperty: "plans" }, message: "must have required property 'plans'" };
                  if (vErrors === null) {
                    vErrors = [err48];
                  } else {
                    vErrors.push(err48);
                  }
                  errors++;
                }
                for (const key3 in data17) {
                  if (!(key3 === "site" || key3 === "purpose" || key3 === "dataTypes" || key3 === "plans" || key3 === "supplierPlan")) {
                    const err49 = { instancePath: instancePath + "/suppliers/" + i2, schemaPath: "#/properties/suppliers/items/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key3 }, message: "must NOT have additional properties" };
                    if (vErrors === null) {
                      vErrors = [err49];
                    } else {
                      vErrors.push(err49);
                    }
                    errors++;
                  }
                }
                if (data17.site !== void 0) {
                  let data18 = data17.site;
                  if (typeof data18 === "string") {
                    if (!pattern5.test(data18)) {
                      const err50 = { instancePath: instancePath + "/suppliers/" + i2 + "/site", schemaPath: "#/$defs/httpsUrl/pattern", keyword: "pattern", params: { pattern: "^https://" }, message: 'must match pattern "^https://"' };
                      if (vErrors === null) {
                        vErrors = [err50];
                      } else {
                        vErrors.push(err50);
                      }
                      errors++;
                    }
                    if (!formats0(data18)) {
                      const err51 = { instancePath: instancePath + "/suppliers/" + i2 + "/site", schemaPath: "#/$defs/httpsUrl/format", keyword: "format", params: { format: "uri" }, message: 'must match format "uri"' };
                      if (vErrors === null) {
                        vErrors = [err51];
                      } else {
                        vErrors.push(err51);
                      }
                      errors++;
                    }
                  } else {
                    const err52 = { instancePath: instancePath + "/suppliers/" + i2 + "/site", schemaPath: "#/$defs/httpsUrl/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err52];
                    } else {
                      vErrors.push(err52);
                    }
                    errors++;
                  }
                }
                if (data17.purpose !== void 0) {
                  let data19 = data17.purpose;
                  if (typeof data19 === "string") {
                    if (!pattern4.test(data19)) {
                      const err53 = { instancePath: instancePath + "/suppliers/" + i2 + "/purpose", schemaPath: "#/$defs/text/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' };
                      if (vErrors === null) {
                        vErrors = [err53];
                      } else {
                        vErrors.push(err53);
                      }
                      errors++;
                    }
                  } else {
                    const err54 = { instancePath: instancePath + "/suppliers/" + i2 + "/purpose", schemaPath: "#/$defs/text/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err54];
                    } else {
                      vErrors.push(err54);
                    }
                    errors++;
                  }
                }
                if (data17.dataTypes !== void 0) {
                  if (!validate26(data17.dataTypes, { instancePath: instancePath + "/suppliers/" + i2 + "/dataTypes", parentData: data17, parentDataProperty: "dataTypes", rootData, dynamicAnchors })) {
                    vErrors = vErrors === null ? validate26.errors : vErrors.concat(validate26.errors);
                    errors = vErrors.length;
                  }
                }
                if (data17.plans !== void 0) {
                  if (!validate26(data17.plans, { instancePath: instancePath + "/suppliers/" + i2 + "/plans", parentData: data17, parentDataProperty: "plans", rootData, dynamicAnchors })) {
                    vErrors = vErrors === null ? validate26.errors : vErrors.concat(validate26.errors);
                    errors = vErrors.length;
                  }
                }
                if (data17.supplierPlan !== void 0) {
                  let data22 = data17.supplierPlan;
                  if (typeof data22 === "string") {
                    if (!pattern4.test(data22)) {
                      const err55 = { instancePath: instancePath + "/suppliers/" + i2 + "/supplierPlan", schemaPath: "#/$defs/text/pattern", keyword: "pattern", params: { pattern: "\\S" }, message: 'must match pattern "\\S"' };
                      if (vErrors === null) {
                        vErrors = [err55];
                      } else {
                        vErrors.push(err55);
                      }
                      errors++;
                    }
                  } else {
                    const err56 = { instancePath: instancePath + "/suppliers/" + i2 + "/supplierPlan", schemaPath: "#/$defs/text/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    if (vErrors === null) {
                      vErrors = [err56];
                    } else {
                      vErrors.push(err56);
                    }
                    errors++;
                  }
                }
              } else {
                const err57 = { instancePath: instancePath + "/suppliers/" + i2, schemaPath: "#/properties/suppliers/items/type", keyword: "type", params: { type: "object" }, message: "must be object" };
                if (vErrors === null) {
                  vErrors = [err57];
                } else {
                  vErrors.push(err57);
                }
                errors++;
              }
            }
          } else {
            const err58 = { instancePath: instancePath + "/suppliers", schemaPath: "#/properties/suppliers/type", keyword: "type", params: { type: "array" }, message: "must be array" };
            if (vErrors === null) {
              vErrors = [err58];
            } else {
              vErrors.push(err58);
            }
            errors++;
          }
        }
      } else {
        const err59 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err59];
        } else {
          vErrors.push(err59);
        }
        errors++;
      }
      validate20.errors = vErrors;
      return errors === 0;
    }
    validate20.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
  }
});
var validator_default = require_stdin();

// packages/schema/src/types.ts
var PROMISE_NAMES = ["dataLocation", "retention", "aiTraining", "breachNotice"];

// packages/schema/src/index.ts
function validatePromises(data) {
  if (validator_default(data)) return { ok: true, file: data };
  const errors = (validator_default.errors ?? []).filter((error) => error.keyword !== "if").map((error) => `${error.instancePath || "/"} ${error.message}`);
  return { ok: false, errors };
}

// packages/checker/src/chain.ts
var MAX_PATHS = 1e4;
function siteKey(site) {
  try {
    const url = new URL(site);
    return `${url.origin}${url.pathname}`.replace(/\/+$/, "");
  } catch {
    return site.trim();
  }
}
function indexFiles(files, warnings) {
  const bySite = /* @__PURE__ */ new Map();
  files.forEach((data, index) => {
    const checked = validatePromises(data);
    if (!checked.ok) {
      warnings.push({
        code: "file_invalid",
        message: `File ${index + 1} does not match the promises.json format and was skipped: ${checked.errors.join("; ")}`
      });
      return;
    }
    const key = siteKey(checked.file.site);
    const known = bySite.get(key);
    if (known) {
      warnings.push({ code: "file_duplicate", message: `More than one file for ${key}. The most recently updated one was used.` });
    }
    if (!known || checked.file.lastUpdated > known.lastUpdated) bySite.set(key, checked.file);
  });
  return bySite;
}
var normal = (text) => text.trim().toLowerCase();
function listed(list, wanted) {
  return list.some((item) => normal(item) === normal(wanted));
}
function step(from, supplier, nameOf, customer) {
  const site = siteKey(supplier.site);
  const parent = from.sites.at(-1);
  const next = (dataTypes2, outOfScope, unclear = from.unclear) => ({
    sites: [...from.sites, site],
    dataTypes: dataTypes2,
    plan: supplier.supplierPlan ?? null,
    unclear,
    outOfScope
  });
  if (from.outOfScope) {
    return next([], `This customer's data does not reach ${nameOf(parent)}, so it does not reach ${nameOf(site)} through it.`);
  }
  const plans = `${nameOf(parent)} uses ${nameOf(site)} for these plans: ${supplier.plans.join(", ")}.`;
  if (from.plan !== null && !listed(supplier.plans, from.plan)) {
    const whose = from.sites.length === 1 ? "The customer's plan" : `The plan ${nameOf(from.sites.at(-2))} buys`;
    return next([], `${plans} ${whose} is ${from.plan}.`);
  }
  const dataTypes = from.dataTypes.filter((type) => listed(supplier.dataTypes, type));
  if (dataTypes.length === 0) {
    return next([], `${nameOf(site)} handles ${supplier.dataTypes.join(", ")} for ${nameOf(parent)}. The customer's data that reaches ${nameOf(parent)} is ${from.dataTypes.join(", ")}.`);
  }
  if (from.plan === null && !listed(supplier.plans, customer.plan)) {
    return next(dataTypes, null, from.unclear ?? `${plans} ${nameOf(from.sites.at(-2))} does not state which plan it buys from ${nameOf(parent)}.`);
  }
  return next(dataTypes, null);
}
function walkChain(root, files, nameOf, customer, warnings) {
  const suppliersOf = (site) => files.get(site)?.suppliers ?? [];
  const pathsBySupplier = /* @__PURE__ */ new Map();
  const pending = [root];
  for (const site of pending) {
    for (const supplier of suppliersOf(site)) {
      const key = siteKey(supplier.site);
      if (key === root || pathsBySupplier.has(key)) continue;
      pathsBySupplier.set(key, []);
      pending.push(key);
    }
  }
  const loops = /* @__PURE__ */ new Set();
  const queue = [{ sites: [root], dataTypes: customer.dataTypes, plan: customer.plan, unclear: null, outOfScope: null }];
  let complete = true;
  search: for (const path of queue) {
    for (const supplier of suppliersOf(path.sites.at(-1))) {
      const key = siteKey(supplier.site);
      const start = path.sites.indexOf(key);
      if (start >= 0) {
        const loop = path.sites.slice(start);
        const first = loop.indexOf([...loop].sort()[0]);
        const ordered = [...loop.slice(first), ...loop.slice(0, first)];
        loops.add([...ordered, ordered[0]].join(" -> "));
        continue;
      }
      if (queue.length > MAX_PATHS) {
        complete = false;
        break search;
      }
      const next = step(path, supplier, nameOf, customer);
      queue.push(next);
      pathsBySupplier.get(key).push(next);
    }
  }
  for (const loop of loops) warnings.push({ code: "loop", message: `Supplier loop: ${loop}. Each company was visited once per path.` });
  if (!complete) {
    warnings.push({ code: "too_many_paths", message: `The chain has more than ${MAX_PATHS} paths, so not all were checked. Only broken verdicts are final.` });
  }
  return { pathsBySupplier, complete };
}

// packages/checker/src/regions.ts
var EU = [
  "AT",
  "BE",
  "BG",
  "HR",
  "CY",
  "CZ",
  "DK",
  "EE",
  "FI",
  "FR",
  "DE",
  "GR",
  "HU",
  "IE",
  "IT",
  "LV",
  "LT",
  "LU",
  "MT",
  "NL",
  "PL",
  "PT",
  "RO",
  "SK",
  "SI",
  "ES",
  "SE"
];
var GROUPS = {
  EU,
  EEA: [...EU, "IS", "LI", "NO"]
};
function countries(region) {
  if (region === "UK") return ["GB"];
  return GROUPS[region] ?? [region];
}
function regionsNotCovered(promised, used) {
  const allowed = new Set(promised.flatMap(countries));
  return used.filter((region) => !countries(region).every((country) => allowed.has(country)));
}

// packages/checker/src/rules.ts
function outcome(verdict, reason, notes = [], breachDelay = null) {
  return { verdict, reason, notes, breachDelay };
}
function checkDataLocation(promised, used, names) {
  const extra = regionsNotCovered(promised, used);
  return extra.length > 0 ? outcome("broken", `${names.supplier} uses ${extra.join(", ")}. ${names.root} promises only ${promised.join(", ")}.`) : outcome("kept", `${names.supplier} stays within the promised regions.`);
}
function checkRetention(promised, kept, names) {
  return kept > promised ? outcome("broken", `${names.supplier} keeps data for ${kept} days. ${names.root} promises deletion within ${promised}.`) : outcome("kept", `${names.supplier} deletes data within ${kept} days, inside the promised ${promised}.`);
}
var AI_ORDER = ["never", "opt_in", "opt_out", "yes"];
var AI_TEXT = {
  never: "never trains AI on customer data",
  opt_in: "trains AI on customer data only after opt-in",
  opt_out: "trains AI on customer data unless someone opts out",
  yes: "trains AI on customer data"
};
function checkAiTraining(promised, practice, names) {
  const fits = practice === "opt_in" || AI_ORDER.indexOf(practice) <= AI_ORDER.indexOf(promised);
  const reason = `${names.supplier} ${AI_TEXT[practice]}. ${names.root} says it ${AI_TEXT[promised]}.`;
  if (!fits) return outcome("broken", reason);
  const notes = promised === "never" && practice === "opt_in" ? [`This holds only while nobody in the chain opts in at ${names.supplier}. Ask for confirmation.`] : [];
  return outcome("kept", reason, notes);
}
function checkBreachNotice(promised, stops, names) {
  if (promised.clockStart === "not_stated") {
    return outcome("not_stated", `${names.root} promises notice within ${promised.hours} hours, but does not say when the clock starts.`);
  }
  let supplierHours = 0;
  const unknown = [];
  const overlapping = [];
  stops.forEach((stop, index) => {
    const notice = stop.file?.promises.breachNotice.value ?? "not_stated";
    if (notice === "not_stated") {
      unknown.push(`${stop.name} does not state its breach notice time`);
      return;
    }
    if (notice.clockStart === "not_stated") {
      unknown.push(`${stop.name} does not say when its clock starts`);
      return;
    }
    supplierHours += notice.hours;
    if (notice.clockStart === "supplier_awareness" && index < stops.length - 1) overlapping.push(stop.name);
  });
  if (unknown.length > 0) {
    return outcome("not_stated", `The total delay is unknown: ${unknown.join(", and ")}.`);
  }
  const notes = overlapping.map((name) => `${name} counts its hours from when its own supplier finds out, so the real total may be lower than this sum.`);
  if (promised.clockStart === "own_awareness") {
    const total = supplierHours + promised.hours;
    return outcome(
      "kept",
      `${names.root}'s ${promised.hours} hours start when it finds out itself, so supplier delays do not break the promise. The customer may wait up to ${total} hours in total.`,
      notes,
      { supplierHours, worstCaseTotalHours: total }
    );
  }
  const delay = { supplierHours, worstCaseTotalHours: null };
  const facts = `${names.root}'s ${promised.hours} hours start when its supplier finds out, and the suppliers on this path can take ${supplierHours} hours.`;
  return supplierHours > promised.hours ? outcome("broken", facts, notes, delay) : outcome("kept", facts, notes, delay);
}

// packages/checker/src/format.ts
var PROMISE_LABELS = {
  dataLocation: "Data location",
  retention: "Retention",
  aiTraining: "AI training",
  breachNotice: "Breach notice"
};
function formatValue(value) {
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "number") return `${value} days`;
  if (typeof value === "object") return `${value.hours}h, ${value.clockStart}`;
  return value;
}

// packages/checker/src/repair.ts
function suggestRepair(report, result) {
  const label = PROMISE_LABELS[result.promise].replace(/^[A-Z](?=[a-z])/, (letter) => letter.toLowerCase());
  const root = report.rootName;
  const supplier = result.supplier.name;
  if (result.verdict === "not_stated") {
    const silent = result.rootValue === "not_stated" ? root : supplier;
    return {
      askSupplier: result.rootValue !== "not_stated" && result.supplierValue !== "not_stated" ? `Get the missing facts. ${result.reason}` : `Ask ${silent} to publish its ${label} terms.`,
      supplierValue: null,
      changePromise: null,
      rootValue: null,
      question: `We could not confirm your ${label} promise for the data ${supplier} handles. ${result.reason} Can you tell us, with a link to the published terms?`
    };
  }
  if (result.verdict !== "broken") return null;
  const { ask, supplierValue, rootValue } = settle(result);
  const buyer = result.path.at(-2);
  const buyerName = report.results.find((other) => other.supplier.site === buyer)?.supplier.name;
  return {
    askSupplier: `${ask}${buyerName ? ` ${buyerName} buys from ${supplier}, so the request goes through ${buyerName}.` : ""}`,
    supplierValue,
    changePromise: `Or ${root} changes its ${label} promise to: ${inWords(rootValue)}.`,
    rootValue,
    question: `You promise this on ${label}: ${inWords(result.rootValue)}. ${supplier}, in your supply chain, publishes this: ${inWords(result.supplierValue)}. How do you keep your promise for our data?`
  };
}
var IN_WORDS = {
  never: "no training on customer data",
  opt_in: "training only after opt-in",
  opt_out: "training unless someone opts out",
  yes: "training on customer data",
  own_awareness: "from when the company itself finds out",
  supplier_awareness: "from when its supplier finds out"
};
function inWords(value) {
  if (typeof value === "string") return IN_WORDS[value] ?? value;
  if (typeof value === "object" && !Array.isArray(value)) return `${value.hours} hours, ${IN_WORDS[value.clockStart] ?? value.clockStart}`;
  return formatValue(value);
}
function settle(result) {
  const supplier = result.supplier.name;
  switch (result.promise) {
    case "dataLocation": {
      const promised = result.rootValue;
      const extra = regionsNotCovered(promised, result.supplierValue);
      return {
        ask: `Ask ${supplier} to keep this data only in ${promised.join(", ")}.`,
        supplierValue: promised,
        rootValue: [...promised, ...extra]
      };
    }
    case "retention":
      return {
        ask: `Ask ${supplier} to delete this data within ${result.rootValue} days.`,
        supplierValue: result.rootValue,
        rootValue: result.supplierValue
      };
    case "aiTraining": {
      const practice = result.supplierValue;
      return {
        ask: practice === "opt_out" ? `Opt out of AI training at ${supplier} and get it in writing, or ask it to train only after opt-in.` : `Ask ${supplier} to exclude this data from AI training, in writing.`,
        supplierValue: "never",
        rootValue: practice
      };
    }
    case "breachNotice": {
      const promised = result.rootValue;
      const notice = result.supplierValue;
      const total = result.breachDelay.supplierHours;
      const over = total - promised.hours;
      const needed = notice.hours - over;
      return {
        ask: needed >= 0 ? `Ask ${supplier} to give notice within ${needed} hours instead of ${notice.hours}.` : `The suppliers on this path have to save ${over} hours together. ${supplier} cannot do it alone.`,
        supplierValue: needed >= 0 ? { ...notice, hours: needed } : null,
        rootValue: { ...promised, hours: total }
      };
    }
  }
}

// packages/checker/src/change.ts
var WEAKEST_LAST = ["never", "opt_in", "opt_out", "yes"];
function loosest(promise, values) {
  switch (promise) {
    case "dataLocation":
      return [...new Set(values.flat())];
    case "retention":
      return Math.max(...values);
    case "aiTraining":
      return values.reduce((a, b) => WEAKEST_LAST.indexOf(b) > WEAKEST_LAST.indexOf(a) ? b : a);
    case "breachNotice":
      return values.reduce((a, b) => b.hours > a.hours ? b : a);
  }
}
function plansAndData(file) {
  return {
    plans: [...new Set(file.suppliers.flatMap((supplier) => supplier.plans))],
    dataTypes: [...new Set(file.suppliers.flatMap((supplier) => supplier.dataTypes))]
  };
}
function keepablePromises(root, files) {
  const file = files.map(validatePromises).flatMap((checked) => checked.ok && siteKey(checked.file.site) === siteKey(root) ? [checked.file] : []).sort((a, b) => a.lastUpdated < b.lastUpdated ? 1 : -1)[0];
  if (!file) return [];
  const { plans, dataTypes } = plansAndData(file);
  const reports = plans.map((plan) => checkChain({ root, files, customer: { plan, dataTypes } }));
  return PROMISE_NAMES.map((promise) => {
    const current = file.promises[promise].value;
    const names = { broken: /* @__PURE__ */ new Set(), unknown: /* @__PURE__ */ new Set() };
    const values = current === "not_stated" ? [] : [current];
    for (const report of reports) {
      for (const result of report.results.filter((other) => other.promise === promise)) {
        if (result.verdict === "not_stated") names.unknown.add(result.supplier.name);
        if (result.verdict !== "broken") continue;
        names.broken.add(result.supplier.name);
        values.push(suggestRepair(report, result).rootValue);
      }
    }
    return {
      promise,
      current,
      value: values.length > 0 ? loosest(promise, values) : "not_stated",
      brokenBy: [...names.broken],
      unknown: current === "not_stated" ? [] : [...names.unknown]
    };
  });
}

// packages/checker/src/index.ts
var MOST_SERIOUS_FIRST = ["broken", "not_stated", "kept", "out_of_scope"];
function moreSerious(a, b) {
  const rank = MOST_SERIOUS_FIRST.indexOf(a.verdict) - MOST_SERIOUS_FIRST.indexOf(b.verdict);
  if (rank !== 0) return rank < 0;
  return (a.breachDelay?.supplierHours ?? 0) > (b.breachDelay?.supplierHours ?? 0);
}
function linksOf(paths) {
  const links = /* @__PURE__ */ new Map();
  for (const { sites, outOfScope } of paths) {
    const [from, to] = sites.slice(-2);
    const key = `${from} ${to}`;
    links.set(key, { from, to, inScope: links.get(key)?.inScope || !outOfScope });
  }
  return [...links.values()];
}
function sourceOf(file, promise) {
  const stated = file?.promises[promise];
  return stated?.sourceUrl !== void 0 && stated.sourceQuote !== void 0 ? { url: stated.sourceUrl, quote: stated.sourceQuote } : null;
}
function checkChain({ root, files, customer }) {
  if (!customer.plan.trim() || customer.dataTypes.length === 0) {
    throw new TypeError("The customer needs a plan and at least one data type.");
  }
  const warnings = [];
  const bySite = indexFiles(files, warnings);
  const rootSite = siteKey(root);
  const rootFile = bySite.get(rootSite);
  if (!rootFile) {
    warnings.push({ code: "root_missing", message: `No valid promises.json for ${rootSite}, so nothing was checked.` });
    return { root: rootSite, rootName: rootSite, links: [], results: [], warnings };
  }
  const nameOf = (site) => bySite.get(site)?.company ?? site;
  const { pathsBySupplier, complete } = walkChain(rootSite, bySite, nameOf, customer, warnings);
  const results = [];
  for (const [site, paths] of pathsBySupplier) {
    const file = bySite.get(site);
    if (!file) warnings.push({ code: "file_missing", message: `No valid promises.json for ${site}. Its own suppliers are unknown.` });
    for (const promise of PROMISE_NAMES) {
      let worst = null;
      for (const path of paths) {
        const found = checkPath(promise, path);
        if (!worst || moreSerious(found, worst.outcome)) worst = { path, outcome: found };
      }
      let final = worst?.outcome ?? outcome("not_stated", "The chain is too large to check fully.");
      if (!complete && (final.verdict === "kept" || final.verdict === "out_of_scope")) {
        final = outcome("not_stated", `The chain is too large to check fully. On the paths checked: ${final.verdict}. ${final.reason}`);
      }
      const inScope = paths.filter((path) => !path.outOfScope).length;
      const notes = inScope > 1 ? [...final.notes, `The customer's data reaches this supplier in ${inScope} ways. This is the most serious result.`] : final.notes;
      results.push({
        promise,
        supplier: { site, name: nameOf(site) },
        verdict: final.verdict,
        reason: final.reason,
        notes,
        rootValue: rootFile.promises[promise].value,
        supplierValue: file?.promises[promise].value ?? "not_stated",
        rootSource: sourceOf(rootFile, promise),
        supplierSource: sourceOf(file, promise),
        path: worst?.path.sites ?? [],
        breachDelay: final.breachDelay
      });
    }
  }
  return { root: rootSite, rootName: rootFile.company, links: linksOf([...pathsBySupplier.values()].flat()), results, warnings };
  function checkPath(promise, path) {
    if (path.outOfScope) return outcome("out_of_scope", path.outOfScope);
    if (path.unclear) return outcome("not_stated", path.unclear);
    const site = path.sites.at(-1);
    const names = { root: rootFile.company, supplier: nameOf(site) };
    const ours = rootFile.promises;
    const theirs = bySite.get(site)?.promises;
    if (!theirs) return outcome("not_stated", `${names.supplier} has no valid promises.json.`);
    const rootSilent = outcome("not_stated", `${names.root} does not state this promise.`);
    const supplierSilent = outcome("not_stated", `${names.supplier} does not state this.`);
    switch (promise) {
      case "dataLocation":
        if (ours.dataLocation.value === "not_stated") return rootSilent;
        if (theirs.dataLocation.value === "not_stated") return supplierSilent;
        return checkDataLocation(ours.dataLocation.value, theirs.dataLocation.value, names);
      case "retention":
        if (ours.retention.value === "not_stated") return rootSilent;
        if (theirs.retention.value === "not_stated") return supplierSilent;
        return checkRetention(ours.retention.value, theirs.retention.value, names);
      case "aiTraining":
        if (ours.aiTraining.value === "not_stated") return rootSilent;
        if (theirs.aiTraining.value === "not_stated") return supplierSilent;
        return checkAiTraining(ours.aiTraining.value, theirs.aiTraining.value, names);
      case "breachNotice":
        if (ours.breachNotice.value === "not_stated") return rootSilent;
        return checkBreachNotice(
          ours.breachNotice.value,
          path.sites.slice(1).map((stop) => ({ name: nameOf(stop), file: bySite.get(stop) ?? null })),
          names
        );
    }
  }
}

// app/src/follow.ts
var LIMITS = { companies: 25, depth: 5, bytes: 1e5, milliseconds: 8e3 };
function readAddress(typed, book) {
  const text = typed.trim().replace(/\/promises\.json$/, "");
  const full = /^[a-z]+:\/\//i.test(text) ? text : `https://${text}`;
  if (!text || !URL.canParse(full)) throw new Error("That is not a web address. Try one like https://your-company.com.");
  const site = siteKey(full);
  for (const [known, page] of book) if (site === known || site === siteKey(page)) return known;
  const problem = unsafe(site);
  if (problem) throw new Error(problem);
  return site;
}
function unsafe(site) {
  const url = new URL(site);
  if (url.protocol !== "https:") return "The address must start with https://.";
  const host = url.hostname;
  if (host.startsWith("[") || /^[\d.]+$/.test(host) || !host.includes(".") || /\.(localhost|local|internal|lan|home\.arpa)$/.test(host)) {
    return "The address must be a public website, not a computer on a private network.";
  }
  return null;
}
async function readFile(site, book) {
  const problem = book.has(site) ? null : unsafe(site);
  if (problem) throw new Error(problem);
  const page = book.get(site) ?? site;
  let response;
  let text;
  try {
    response = await fetch(new URL("promises.json", page.endsWith("/") ? page : `${page}/`), {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
      cache: "no-cache",
      signal: AbortSignal.timeout(LIMITS.milliseconds)
    });
    if (!response.ok) throw new Error(`its promises.json answered ${response.status}`);
    if (Number(response.headers.get("content-length")) > LIMITS.bytes) throw new Error("its promises.json is too large");
    text = await response.text();
  } catch (error) {
    if (error instanceof TypeError) throw new Error("it has no promises.json that other sites may read (see how to publish one)");
    if (error instanceof DOMException) throw new Error("it did not answer in time");
    throw error;
  }
  if (text.length > LIMITS.bytes) throw new Error("its promises.json is too large");
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("its promises.json is not JSON");
  }
  const checked = validatePromises(data);
  if (!checked.ok) throw new Error(`its promises.json does not match the format: ${checked.errors[0]}`);
  if (siteKey(checked.file.site) !== site) throw new Error(`its promises.json is for ${checked.file.site}`);
  return checked.file;
}
async function followChain(start, agree, read) {
  const files = [...start];
  const notRead = [];
  const seen = new Set(start.map((file) => siteKey(file.site)));
  let latest = start;
  for (let depth = 1; latest.length > 0; depth += 1) {
    const hops = /* @__PURE__ */ new Map();
    for (const file of latest) {
      for (const supplier of file.suppliers) {
        const site = siteKey(supplier.site);
        if (!seen.has(site) && !hops.has(site)) hops.set(site, { site, usedBy: file.company, purpose: supplier.purpose });
      }
    }
    const next = [...hops.values()];
    if (next.length === 0) break;
    next.forEach((hop) => seen.add(hop.site));
    const skip = (reason) => notRead.push(...next.map(({ site }) => ({ site, reason })));
    if (depth > LIMITS.depth || files.length + next.length > LIMITS.companies) {
      skip("the chain is too long to follow");
      break;
    }
    if (!await agree(next)) {
      skip("you chose not to read it");
      break;
    }
    const answers = await Promise.allSettled(next.map((hop) => read(hop.site)));
    latest = answers.flatMap((answer) => answer.status === "fulfilled" ? [answer.value] : []);
    files.push(...latest);
    answers.forEach((answer, index) => {
      if (answer.status === "rejected") notRead.push({ site: next[index].site, reason: answer.reason.message });
    });
  }
  return { files, notRead };
}

// app/src/words.ts
var VERDICT_LABELS = {
  broken: "Broken",
  not_stated: "Not stated",
  kept: "Kept",
  out_of_scope: "Out of scope"
};
var WORDS = {
  not_stated: "Not stated",
  never: "Never",
  opt_in: "Only after opt-in",
  opt_out: "Unless you opt out",
  yes: "Yes"
};
var regions = new Intl.DisplayNames("en", { type: "region" });
function regionName(code) {
  try {
    return regions.of(code) ?? code;
  } catch {
    return code;
  }
}
function plainValue(value) {
  if (typeof value === "number") return value === 1 ? "1 day" : `${value} days`;
  if (typeof value === "string") return WORDS[value] ?? value;
  if (Array.isArray(value)) return value.map(regionName).join(", ");
  return value.hours === 1 ? "1 hour" : `${value.hours} hours`;
}

// cli/src/main.ts
var HELP = `Check a company's privacy promises against its suppliers', and theirs.

  node flowdown.mjs https://your-company.com
  node flowdown.mjs --file promises.json      check a file before you publish it

Options
  --strict        also fail when a promise cannot be confirmed
  --json          print the results as JSON
  --at A=B        read site A from address B, for trying it on one computer
  --help          show this text

Reads only the public promises.json of the company and its suppliers. Checks every plan
and data type in the company's file.

Exit codes: 0 nothing broken, 1 a promise is broken (or not confirmed, with --strict),
2 the check could not run`;
var CannotRun = class extends Error {
};
async function firstFile(target, file, book) {
  if (!target === !file) throw new CannotRun("Give one web address, or --file with a promises.json. See --help.");
  try {
    if (!file) return await readFile(readAddress(target, book), book);
    const checked = validatePromises(JSON.parse(readFileSync(file, "utf8")));
    if (!checked.ok) throw new Error(`it does not match the format:
  ${checked.errors.join("\n  ")}`);
    return checked.file;
  } catch (error) {
    throw new CannotRun(`Cannot check ${file ?? target}: ${error.message}`);
  }
}
function findings(root, files, first) {
  const { plans, dataTypes } = plansAndData(first);
  const found = /* @__PURE__ */ new Map();
  for (const plan of plans) {
    const report = checkChain({ root, files, customer: { plan, dataTypes } });
    for (const result of report.results) {
      if (result.verdict !== "broken" && result.verdict !== "not_stated") continue;
      const key = `${result.verdict} ${result.promise} ${result.supplier.site}`;
      const known = found.get(key);
      if (known) known.plans.push(plan);
      else found.set(key, { result, plans: [plan], fix: suggestRepair(report, result).askSupplier });
    }
  }
  return [...found.values()].sort((a, b) => Number(b.result.verdict === "broken") - Number(a.result.verdict === "broken"));
}
async function run() {
  let options;
  try {
    options = parseArgs({
      allowPositionals: true,
      options: { file: { type: "string" }, strict: { type: "boolean" }, json: { type: "boolean" }, help: { type: "boolean" }, at: { type: "string", multiple: true } }
    });
  } catch (error) {
    throw new CannotRun(`${error.message} See --help.`);
  }
  const { values, positionals } = options;
  if (values.help) {
    console.log(HELP);
    return 0;
  }
  const book = new Map((values.at ?? []).map((pair) => {
    const cut = pair.indexOf("=");
    if (cut < 1) throw new CannotRun("--at needs two addresses, such as https://a.example=http://localhost:8080.");
    return [siteKey(pair.slice(0, cut)), pair.slice(cut + 1)];
  }));
  if (positionals.length > 1) throw new CannotRun("Give one web address at a time.");
  const first = await firstFile(positionals[0], values.file, book);
  const root = siteKey(first.site);
  const { files, notRead } = await followChain([first], async () => true, (site) => readFile(site, book));
  const found = findings(root, files, first);
  const broken = found.filter(({ result }) => result.verdict === "broken");
  const failed = broken.length > 0 || values.strict === true && (found.length > 0 || notRead.length > 0);
  if (values.json) {
    console.log(JSON.stringify({
      company: first.company,
      site: root,
      passed: !failed,
      filesRead: files.map((file) => file.site),
      notRead,
      findings: found.map(({ result, plans, fix }) => ({
        verdict: result.verdict,
        promise: result.promise,
        supplier: result.supplier.name,
        supplierSite: result.supplier.site,
        plans,
        reason: result.reason,
        path: result.path,
        fix,
        sources: [result.rootSource, result.supplierSource]
      })),
      canKeep: keepablePromises(root, files)
    }, null, 2));
    return failed ? 1 : 0;
  }
  console.log(`${first.company}: read ${files.length} ${files.length === 1 ? "file" : "files"}.`);
  for (const { site, reason } of notRead) console.log(`Not read: ${site} (${reason})`);
  for (const { result, plans, fix } of found) {
    console.log(`
${VERDICT_LABELS[result.verdict]}: ${PROMISE_LABELS[result.promise]}, ${result.supplier.name} (${plans.join(", ")})`);
    console.log(`  ${result.reason}`);
    console.log(`  Path: ${result.path.join(" > ")}`);
    console.log(`  Fix: ${fix}`);
  }
  const keep = keepablePromises(root, files).filter((one) => one.brokenBy.length > 0);
  if (keep.length > 0) {
    console.log("\nThe closest promises that no supplier breaks:");
    for (const { promise, current, value } of keep) console.log(`  ${PROMISE_LABELS[promise]}: ${plainValue(value)} (now ${plainValue(current)})`);
  }
  const count = (number, word) => `${number} ${word}`;
  console.log(`
${failed ? "FAIL" : "PASS"}: ${count(broken.length, "broken")}, ${count(found.length - broken.length, "not stated")}.`);
  return failed ? 1 : 0;
}
process.exitCode = await run().catch((error) => {
  console.error(error instanceof CannotRun ? error.message : error);
  return 2;
});
