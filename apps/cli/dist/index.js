import { createRequire } from "node:module";
var __create = Object.create;
var __getProtoOf = Object.getPrototypeOf;
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
function __accessProp(key) {
  return this[key];
}
var __toESMCache_node;
var __toESMCache_esm;
var __toESM = (mod, isNodeMode, target) => {
  var canCache = mod != null && typeof mod === "object";
  if (canCache) {
    var cache = isNodeMode ? __toESMCache_node ??= new WeakMap : __toESMCache_esm ??= new WeakMap;
    var cached = cache.get(mod);
    if (cached)
      return cached;
  }
  target = mod != null ? __create(__getProtoOf(mod)) : {};
  const to = isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target;
  for (let key of __getOwnPropNames(mod))
    if (!__hasOwnProp.call(to, key))
      __defProp(to, key, {
        get: __accessProp.bind(mod, key),
        enumerable: true
      });
  if (canCache)
    cache.set(mod, to);
  return to;
};
var __commonJS = (cb, mod) => () => (mod || cb((mod = { exports: {} }).exports, mod), mod.exports);
var __returnValue = (v) => v;
function __exportSetter(name, newValue) {
  this[name] = __returnValue.bind(null, newValue);
}
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, {
      get: all[name],
      enumerable: true,
      configurable: true,
      set: __exportSetter.bind(all, name)
    });
};
var __esm = (fn, res) => () => (fn && (res = fn(fn = 0)), res);
var __require = /* @__PURE__ */ createRequire(import.meta.url);

// ../../node_modules/.pnpm/consola@3.4.2/node_modules/consola/dist/chunks/prompt.mjs
var exports_prompt = {};
__export(exports_prompt, {
  prompt: () => prompt,
  kCancel: () => kCancel
});
import g, { stdin, stdout } from "node:process";
import f from "node:readline";
import { WriteStream } from "node:tty";
function getDefaultExportFromCjs(x) {
  return x && x.__esModule && Object.prototype.hasOwnProperty.call(x, "default") ? x["default"] : x;
}
function requireSrc() {
  if (hasRequiredSrc)
    return src;
  hasRequiredSrc = 1;
  const ESC = "\x1B";
  const CSI = `${ESC}[`;
  const beep = "\x07";
  const cursor = {
    to(x, y) {
      if (!y)
        return `${CSI}${x + 1}G`;
      return `${CSI}${y + 1};${x + 1}H`;
    },
    move(x, y) {
      let ret = "";
      if (x < 0)
        ret += `${CSI}${-x}D`;
      else if (x > 0)
        ret += `${CSI}${x}C`;
      if (y < 0)
        ret += `${CSI}${-y}A`;
      else if (y > 0)
        ret += `${CSI}${y}B`;
      return ret;
    },
    up: (count = 1) => `${CSI}${count}A`,
    down: (count = 1) => `${CSI}${count}B`,
    forward: (count = 1) => `${CSI}${count}C`,
    backward: (count = 1) => `${CSI}${count}D`,
    nextLine: (count = 1) => `${CSI}E`.repeat(count),
    prevLine: (count = 1) => `${CSI}F`.repeat(count),
    left: `${CSI}G`,
    hide: `${CSI}?25l`,
    show: `${CSI}?25h`,
    save: `${ESC}7`,
    restore: `${ESC}8`
  };
  const scroll = {
    up: (count = 1) => `${CSI}S`.repeat(count),
    down: (count = 1) => `${CSI}T`.repeat(count)
  };
  const erase = {
    screen: `${CSI}2J`,
    up: (count = 1) => `${CSI}1J`.repeat(count),
    down: (count = 1) => `${CSI}J`.repeat(count),
    line: `${CSI}2K`,
    lineEnd: `${CSI}K`,
    lineStart: `${CSI}1K`,
    lines(count) {
      let clear = "";
      for (let i = 0;i < count; i++)
        clear += this.line + (i < count - 1 ? cursor.up() : "");
      if (count)
        clear += cursor.left;
      return clear;
    }
  };
  src = { cursor, scroll, erase, beep };
  return src;
}
function requirePicocolors() {
  if (hasRequiredPicocolors)
    return picocolors.exports;
  hasRequiredPicocolors = 1;
  let p = process || {}, argv2 = p.argv || [], env2 = p.env || {};
  let isColorSupported2 = !(!!env2.NO_COLOR || argv2.includes("--no-color")) && (!!env2.FORCE_COLOR || argv2.includes("--color") || p.platform === "win32" || (p.stdout || {}).isTTY && env2.TERM !== "dumb" || !!env2.CI);
  let formatter = (open, close, replace = open) => (input) => {
    let string = "" + input, index = string.indexOf(close, open.length);
    return ~index ? open + replaceClose2(string, close, replace, index) + close : open + string + close;
  };
  let replaceClose2 = (string, close, replace, index) => {
    let result = "", cursor = 0;
    do {
      result += string.substring(cursor, index) + replace;
      cursor = index + close.length;
      index = string.indexOf(close, cursor);
    } while (~index);
    return result + string.substring(cursor);
  };
  let createColors2 = (enabled = isColorSupported2) => {
    let f2 = enabled ? formatter : () => String;
    return {
      isColorSupported: enabled,
      reset: f2("\x1B[0m", "\x1B[0m"),
      bold: f2("\x1B[1m", "\x1B[22m", "\x1B[22m\x1B[1m"),
      dim: f2("\x1B[2m", "\x1B[22m", "\x1B[22m\x1B[2m"),
      italic: f2("\x1B[3m", "\x1B[23m"),
      underline: f2("\x1B[4m", "\x1B[24m"),
      inverse: f2("\x1B[7m", "\x1B[27m"),
      hidden: f2("\x1B[8m", "\x1B[28m"),
      strikethrough: f2("\x1B[9m", "\x1B[29m"),
      black: f2("\x1B[30m", "\x1B[39m"),
      red: f2("\x1B[31m", "\x1B[39m"),
      green: f2("\x1B[32m", "\x1B[39m"),
      yellow: f2("\x1B[33m", "\x1B[39m"),
      blue: f2("\x1B[34m", "\x1B[39m"),
      magenta: f2("\x1B[35m", "\x1B[39m"),
      cyan: f2("\x1B[36m", "\x1B[39m"),
      white: f2("\x1B[37m", "\x1B[39m"),
      gray: f2("\x1B[90m", "\x1B[39m"),
      bgBlack: f2("\x1B[40m", "\x1B[49m"),
      bgRed: f2("\x1B[41m", "\x1B[49m"),
      bgGreen: f2("\x1B[42m", "\x1B[49m"),
      bgYellow: f2("\x1B[43m", "\x1B[49m"),
      bgBlue: f2("\x1B[44m", "\x1B[49m"),
      bgMagenta: f2("\x1B[45m", "\x1B[49m"),
      bgCyan: f2("\x1B[46m", "\x1B[49m"),
      bgWhite: f2("\x1B[47m", "\x1B[49m"),
      blackBright: f2("\x1B[90m", "\x1B[39m"),
      redBright: f2("\x1B[91m", "\x1B[39m"),
      greenBright: f2("\x1B[92m", "\x1B[39m"),
      yellowBright: f2("\x1B[93m", "\x1B[39m"),
      blueBright: f2("\x1B[94m", "\x1B[39m"),
      magentaBright: f2("\x1B[95m", "\x1B[39m"),
      cyanBright: f2("\x1B[96m", "\x1B[39m"),
      whiteBright: f2("\x1B[97m", "\x1B[39m"),
      bgBlackBright: f2("\x1B[100m", "\x1B[49m"),
      bgRedBright: f2("\x1B[101m", "\x1B[49m"),
      bgGreenBright: f2("\x1B[102m", "\x1B[49m"),
      bgYellowBright: f2("\x1B[103m", "\x1B[49m"),
      bgBlueBright: f2("\x1B[104m", "\x1B[49m"),
      bgMagentaBright: f2("\x1B[105m", "\x1B[49m"),
      bgCyanBright: f2("\x1B[106m", "\x1B[49m"),
      bgWhiteBright: f2("\x1B[107m", "\x1B[49m")
    };
  };
  picocolors.exports = createColors2();
  picocolors.exports.createColors = createColors2;
  return picocolors.exports;
}
function J({ onlyFirst: t = false } = {}) {
  const F = ["[\\u001B\\u009B][[\\]()#;?]*(?:(?:(?:(?:;[-a-zA-Z\\d\\/#&.:=?%@~_]+)*|[a-zA-Z\\d]+(?:;[-a-zA-Z\\d\\/#&.:=?%@~_]*)*)?(?:\\u0007|\\u001B\\u005C|\\u009C))", "(?:(?:\\d{1,4}(?:;\\d{0,4})*)?[\\dA-PR-TZcf-nq-uy=><~]))"].join("|");
  return new RegExp(F, t ? undefined : "g");
}
function T$1(t) {
  if (typeof t != "string")
    throw new TypeError(`Expected a \`string\`, got \`${typeof t}\``);
  return t.replace(Q, "");
}
function O(t) {
  return t && t.__esModule && Object.prototype.hasOwnProperty.call(t, "default") ? t.default : t;
}
function A$1(t, u = {}) {
  if (typeof t != "string" || t.length === 0 || (u = { ambiguousIsNarrow: true, ...u }, t = T$1(t), t.length === 0))
    return 0;
  t = t.replace(FD(), "  ");
  const F = u.ambiguousIsNarrow ? 1 : 2;
  let e2 = 0;
  for (const s of t) {
    const i = s.codePointAt(0);
    if (i <= 31 || i >= 127 && i <= 159 || i >= 768 && i <= 879)
      continue;
    switch (DD.eastAsianWidth(s)) {
      case "F":
      case "W":
        e2 += 2;
        break;
      case "A":
        e2 += F;
        break;
      default:
        e2 += 1;
    }
  }
  return e2;
}
function sD() {
  const t = new Map;
  for (const [u, F] of Object.entries(r)) {
    for (const [e2, s] of Object.entries(F))
      r[e2] = { open: `\x1B[${s[0]}m`, close: `\x1B[${s[1]}m` }, F[e2] = r[e2], t.set(s[0], s[1]);
    Object.defineProperty(r, u, { value: F, enumerable: false });
  }
  return Object.defineProperty(r, "codes", { value: t, enumerable: false }), r.color.close = "\x1B[39m", r.bgColor.close = "\x1B[49m", r.color.ansi = L$1(), r.color.ansi256 = N(), r.color.ansi16m = I(), r.bgColor.ansi = L$1(m), r.bgColor.ansi256 = N(m), r.bgColor.ansi16m = I(m), Object.defineProperties(r, { rgbToAnsi256: { value: (u, F, e2) => u === F && F === e2 ? u < 8 ? 16 : u > 248 ? 231 : Math.round((u - 8) / 247 * 24) + 232 : 16 + 36 * Math.round(u / 255 * 5) + 6 * Math.round(F / 255 * 5) + Math.round(e2 / 255 * 5), enumerable: false }, hexToRgb: { value: (u) => {
    const F = /[a-f\d]{6}|[a-f\d]{3}/i.exec(u.toString(16));
    if (!F)
      return [0, 0, 0];
    let [e2] = F;
    e2.length === 3 && (e2 = [...e2].map((i) => i + i).join(""));
    const s = Number.parseInt(e2, 16);
    return [s >> 16 & 255, s >> 8 & 255, s & 255];
  }, enumerable: false }, hexToAnsi256: { value: (u) => r.rgbToAnsi256(...r.hexToRgb(u)), enumerable: false }, ansi256ToAnsi: { value: (u) => {
    if (u < 8)
      return 30 + u;
    if (u < 16)
      return 90 + (u - 8);
    let F, e2, s;
    if (u >= 232)
      F = ((u - 232) * 10 + 8) / 255, e2 = F, s = F;
    else {
      u -= 16;
      const C = u % 36;
      F = Math.floor(u / 36) / 5, e2 = Math.floor(C / 6) / 5, s = C % 6 / 5;
    }
    const i = Math.max(F, e2, s) * 2;
    if (i === 0)
      return 30;
    let D = 30 + (Math.round(s) << 2 | Math.round(e2) << 1 | Math.round(F));
    return i === 2 && (D += 60), D;
  }, enumerable: false }, rgbToAnsi: { value: (u, F, e2) => r.ansi256ToAnsi(r.rgbToAnsi256(u, F, e2)), enumerable: false }, hexToAnsi: { value: (u) => r.ansi256ToAnsi(r.hexToAnsi256(u)), enumerable: false } }), r;
}
function G(t, u, F) {
  return String(t).normalize().replace(/\r\n/g, `
`).split(`
`).map((e2) => oD(e2, u, F)).join(`
`);
}
function k$1(t, u) {
  if (typeof t == "string")
    return c.aliases.get(t) === u;
  for (const F of t)
    if (F !== undefined && k$1(F, u))
      return true;
  return false;
}
function lD(t, u) {
  if (t === u)
    return;
  const F = t.split(`
`), e2 = u.split(`
`), s = [];
  for (let i = 0;i < Math.max(F.length, e2.length); i++)
    F[i] !== e2[i] && s.push(i);
  return s;
}
function d$1(t, u) {
  const F = t;
  F.isTTY && F.setRawMode(u);
}

class x {
  constructor(u, F = true) {
    h(this, "input"), h(this, "output"), h(this, "_abortSignal"), h(this, "rl"), h(this, "opts"), h(this, "_render"), h(this, "_track", false), h(this, "_prevFrame", ""), h(this, "_subscribers", new Map), h(this, "_cursor", 0), h(this, "state", "initial"), h(this, "error", ""), h(this, "value");
    const { input: e2 = stdin, output: s = stdout, render: i, signal: D, ...C } = u;
    this.opts = C, this.onKeypress = this.onKeypress.bind(this), this.close = this.close.bind(this), this.render = this.render.bind(this), this._render = i.bind(this), this._track = F, this._abortSignal = D, this.input = e2, this.output = s;
  }
  unsubscribe() {
    this._subscribers.clear();
  }
  setSubscriber(u, F) {
    const e2 = this._subscribers.get(u) ?? [];
    e2.push(F), this._subscribers.set(u, e2);
  }
  on(u, F) {
    this.setSubscriber(u, { cb: F });
  }
  once(u, F) {
    this.setSubscriber(u, { cb: F, once: true });
  }
  emit(u, ...F) {
    const e2 = this._subscribers.get(u) ?? [], s = [];
    for (const i of e2)
      i.cb(...F), i.once && s.push(() => e2.splice(e2.indexOf(i), 1));
    for (const i of s)
      i();
  }
  prompt() {
    return new Promise((u, F) => {
      if (this._abortSignal) {
        if (this._abortSignal.aborted)
          return this.state = "cancel", this.close(), u(S);
        this._abortSignal.addEventListener("abort", () => {
          this.state = "cancel", this.close();
        }, { once: true });
      }
      const e2 = new WriteStream(0);
      e2._write = (s, i, D) => {
        this._track && (this.value = this.rl?.line.replace(/\t/g, ""), this._cursor = this.rl?.cursor ?? 0, this.emit("value", this.value)), D();
      }, this.input.pipe(e2), this.rl = f.createInterface({ input: this.input, output: e2, tabSize: 2, prompt: "", escapeCodeTimeout: 50 }), f.emitKeypressEvents(this.input, this.rl), this.rl.prompt(), this.opts.initialValue !== undefined && this._track && this.rl.write(this.opts.initialValue), this.input.on("keypress", this.onKeypress), d$1(this.input, true), this.output.on("resize", this.render), this.render(), this.once("submit", () => {
        this.output.write(srcExports.cursor.show), this.output.off("resize", this.render), d$1(this.input, false), u(this.value);
      }), this.once("cancel", () => {
        this.output.write(srcExports.cursor.show), this.output.off("resize", this.render), d$1(this.input, false), u(S);
      });
    });
  }
  onKeypress(u, F) {
    if (this.state === "error" && (this.state = "active"), F?.name && (!this._track && c.aliases.has(F.name) && this.emit("cursor", c.aliases.get(F.name)), c.actions.has(F.name) && this.emit("cursor", F.name)), u && (u.toLowerCase() === "y" || u.toLowerCase() === "n") && this.emit("confirm", u.toLowerCase() === "y"), u === "\t" && this.opts.placeholder && (this.value || (this.rl?.write(this.opts.placeholder), this.emit("value", this.opts.placeholder))), u && this.emit("key", u.toLowerCase()), F?.name === "return") {
      if (this.opts.validate) {
        const e2 = this.opts.validate(this.value);
        e2 && (this.error = e2 instanceof Error ? e2.message : e2, this.state = "error", this.rl?.write(this.value));
      }
      this.state !== "error" && (this.state = "submit");
    }
    k$1([u, F?.name, F?.sequence], "cancel") && (this.state = "cancel"), (this.state === "submit" || this.state === "cancel") && this.emit("finalize"), this.render(), (this.state === "submit" || this.state === "cancel") && this.close();
  }
  close() {
    this.input.unpipe(), this.input.removeListener("keypress", this.onKeypress), this.output.write(`
`), d$1(this.input, false), this.rl?.close(), this.rl = undefined, this.emit(`${this.state}`, this.value), this.unsubscribe();
  }
  restoreCursor() {
    const u = G(this._prevFrame, process.stdout.columns, { hard: true }).split(`
`).length - 1;
    this.output.write(srcExports.cursor.move(-999, u * -1));
  }
  render() {
    const u = G(this._render(this) ?? "", process.stdout.columns, { hard: true });
    if (u !== this._prevFrame) {
      if (this.state === "initial")
        this.output.write(srcExports.cursor.hide);
      else {
        const F = lD(this._prevFrame, u);
        if (this.restoreCursor(), F && F?.length === 1) {
          const e2 = F[0];
          this.output.write(srcExports.cursor.move(0, e2)), this.output.write(srcExports.erase.lines(1));
          const s = u.split(`
`);
          this.output.write(s[e2]), this._prevFrame = u, this.output.write(srcExports.cursor.move(0, s.length - e2 - 1));
          return;
        }
        if (F && F?.length > 1) {
          const e2 = F[0];
          this.output.write(srcExports.cursor.move(0, e2)), this.output.write(srcExports.erase.down());
          const s = u.split(`
`).slice(e2);
          this.output.write(s.join(`
`)), this._prevFrame = u;
          return;
        }
        this.output.write(srcExports.erase.down());
      }
      this.output.write(u), this.state === "initial" && (this.state = "active"), this._prevFrame = u;
    }
  }
}
function ce() {
  return g.platform !== "win32" ? g.env.TERM !== "linux" : !!g.env.CI || !!g.env.WT_SESSION || !!g.env.TERMINUS_SUBLIME || g.env.ConEmuTask === "{cmd::Cmder}" || g.env.TERM_PROGRAM === "Terminus-Sublime" || g.env.TERM_PROGRAM === "vscode" || g.env.TERM === "xterm-256color" || g.env.TERM === "alacritty" || g.env.TERMINAL_EMULATOR === "JetBrains-JediTerm";
}
async function prompt(message, opts = {}) {
  const handleCancel = (value) => {
    if (typeof value !== "symbol" || value.toString() !== "Symbol(clack:cancel)") {
      return value;
    }
    switch (opts.cancel) {
      case "reject": {
        const error = new Error("Prompt cancelled.");
        error.name = "ConsolaPromptCancelledError";
        if (Error.captureStackTrace) {
          Error.captureStackTrace(error, prompt);
        }
        throw error;
      }
      case "undefined": {
        return;
      }
      case "null": {
        return null;
      }
      case "symbol": {
        return kCancel;
      }
      default:
      case "default": {
        return opts.default ?? opts.initial;
      }
    }
  };
  if (!opts.type || opts.type === "text") {
    return await he({
      message,
      defaultValue: opts.default,
      placeholder: opts.placeholder,
      initialValue: opts.initial
    }).then(handleCancel);
  }
  if (opts.type === "confirm") {
    return await ye({
      message,
      initialValue: opts.initial
    }).then(handleCancel);
  }
  if (opts.type === "select") {
    return await ve({
      message,
      options: opts.options.map((o2) => typeof o2 === "string" ? { value: o2, label: o2 } : o2),
      initialValue: opts.initial
    }).then(handleCancel);
  }
  if (opts.type === "multiselect") {
    return await fe({
      message,
      options: opts.options.map((o2) => typeof o2 === "string" ? { value: o2, label: o2 } : o2),
      required: opts.required,
      initialValues: opts.initial
    }).then(handleCancel);
  }
  throw new Error(`Unknown prompt type: ${opts.type}`);
}
var src, hasRequiredSrc, srcExports, picocolors, hasRequiredPicocolors, picocolorsExports, e, Q, P$1, X, DD, uD = function() {
  return /\uD83C\uDFF4\uDB40\uDC67\uDB40\uDC62(?:\uDB40\uDC77\uDB40\uDC6C\uDB40\uDC73|\uDB40\uDC73\uDB40\uDC63\uDB40\uDC74|\uDB40\uDC65\uDB40\uDC6E\uDB40\uDC67)\uDB40\uDC7F|(?:\uD83E\uDDD1\uD83C\uDFFF\u200D\u2764\uFE0F\u200D(?:\uD83D\uDC8B\u200D)?\uD83E\uDDD1|\uD83D\uDC69\uD83C\uDFFF\u200D\uD83E\uDD1D\u200D(?:\uD83D[\uDC68\uDC69]))(?:\uD83C[\uDFFB-\uDFFE])|(?:\uD83E\uDDD1\uD83C\uDFFE\u200D\u2764\uFE0F\u200D(?:\uD83D\uDC8B\u200D)?\uD83E\uDDD1|\uD83D\uDC69\uD83C\uDFFE\u200D\uD83E\uDD1D\u200D(?:\uD83D[\uDC68\uDC69]))(?:\uD83C[\uDFFB-\uDFFD\uDFFF])|(?:\uD83E\uDDD1\uD83C\uDFFD\u200D\u2764\uFE0F\u200D(?:\uD83D\uDC8B\u200D)?\uD83E\uDDD1|\uD83D\uDC69\uD83C\uDFFD\u200D\uD83E\uDD1D\u200D(?:\uD83D[\uDC68\uDC69]))(?:\uD83C[\uDFFB\uDFFC\uDFFE\uDFFF])|(?:\uD83E\uDDD1\uD83C\uDFFC\u200D\u2764\uFE0F\u200D(?:\uD83D\uDC8B\u200D)?\uD83E\uDDD1|\uD83D\uDC69\uD83C\uDFFC\u200D\uD83E\uDD1D\u200D(?:\uD83D[\uDC68\uDC69]))(?:\uD83C[\uDFFB\uDFFD-\uDFFF])|(?:\uD83E\uDDD1\uD83C\uDFFB\u200D\u2764\uFE0F\u200D(?:\uD83D\uDC8B\u200D)?\uD83E\uDDD1|\uD83D\uDC69\uD83C\uDFFB\u200D\uD83E\uDD1D\u200D(?:\uD83D[\uDC68\uDC69]))(?:\uD83C[\uDFFC-\uDFFF])|\uD83D\uDC68(?:\uD83C\uDFFB(?:\u200D(?:\u2764\uFE0F\u200D(?:\uD83D\uDC8B\u200D\uD83D\uDC68(?:\uD83C[\uDFFB-\uDFFF])|\uD83D\uDC68(?:\uD83C[\uDFFB-\uDFFF]))|\uD83E\uDD1D\u200D\uD83D\uDC68(?:\uD83C[\uDFFC-\uDFFF])|[\u2695\u2696\u2708]\uFE0F|\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E[\uDDAF-\uDDB3\uDDBC\uDDBD]))?|(?:\uD83C[\uDFFC-\uDFFF])\u200D\u2764\uFE0F\u200D(?:\uD83D\uDC8B\u200D\uD83D\uDC68(?:\uD83C[\uDFFB-\uDFFF])|\uD83D\uDC68(?:\uD83C[\uDFFB-\uDFFF]))|\u200D(?:\u2764\uFE0F\u200D(?:\uD83D\uDC8B\u200D)?\uD83D\uDC68|(?:\uD83D[\uDC68\uDC69])\u200D(?:\uD83D\uDC66\u200D\uD83D\uDC66|\uD83D\uDC67\u200D(?:\uD83D[\uDC66\uDC67]))|\uD83D\uDC66\u200D\uD83D\uDC66|\uD83D\uDC67\u200D(?:\uD83D[\uDC66\uDC67])|\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E[\uDDAF-\uDDB3\uDDBC\uDDBD])|\uD83C\uDFFF\u200D(?:\uD83E\uDD1D\u200D\uD83D\uDC68(?:\uD83C[\uDFFB-\uDFFE])|\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E[\uDDAF-\uDDB3\uDDBC\uDDBD])|\uD83C\uDFFE\u200D(?:\uD83E\uDD1D\u200D\uD83D\uDC68(?:\uD83C[\uDFFB-\uDFFD\uDFFF])|\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E[\uDDAF-\uDDB3\uDDBC\uDDBD])|\uD83C\uDFFD\u200D(?:\uD83E\uDD1D\u200D\uD83D\uDC68(?:\uD83C[\uDFFB\uDFFC\uDFFE\uDFFF])|\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E[\uDDAF-\uDDB3\uDDBC\uDDBD])|\uD83C\uDFFC\u200D(?:\uD83E\uDD1D\u200D\uD83D\uDC68(?:\uD83C[\uDFFB\uDFFD-\uDFFF])|\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E[\uDDAF-\uDDB3\uDDBC\uDDBD])|(?:\uD83C\uDFFF\u200D[\u2695\u2696\u2708]|\uD83C\uDFFE\u200D[\u2695\u2696\u2708]|\uD83C\uDFFD\u200D[\u2695\u2696\u2708]|\uD83C\uDFFC\u200D[\u2695\u2696\u2708]|\u200D[\u2695\u2696\u2708])\uFE0F|\u200D(?:(?:\uD83D[\uDC68\uDC69])\u200D(?:\uD83D[\uDC66\uDC67])|\uD83D[\uDC66\uDC67])|\uD83C\uDFFF|\uD83C\uDFFE|\uD83C\uDFFD|\uD83C\uDFFC)?|(?:\uD83D\uDC69(?:\uD83C\uDFFB\u200D\u2764\uFE0F\u200D(?:\uD83D\uDC8B\u200D(?:\uD83D[\uDC68\uDC69])|\uD83D[\uDC68\uDC69])|(?:\uD83C[\uDFFC-\uDFFF])\u200D\u2764\uFE0F\u200D(?:\uD83D\uDC8B\u200D(?:\uD83D[\uDC68\uDC69])|\uD83D[\uDC68\uDC69]))|\uD83E\uDDD1(?:\uD83C[\uDFFB-\uDFFF])\u200D\uD83E\uDD1D\u200D\uD83E\uDDD1)(?:\uD83C[\uDFFB-\uDFFF])|\uD83D\uDC69\u200D\uD83D\uDC69\u200D(?:\uD83D\uDC66\u200D\uD83D\uDC66|\uD83D\uDC67\u200D(?:\uD83D[\uDC66\uDC67]))|\uD83D\uDC69(?:\u200D(?:\u2764\uFE0F\u200D(?:\uD83D\uDC8B\u200D(?:\uD83D[\uDC68\uDC69])|\uD83D[\uDC68\uDC69])|\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E[\uDDAF-\uDDB3\uDDBC\uDDBD])|\uD83C\uDFFF\u200D(?:\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E[\uDDAF-\uDDB3\uDDBC\uDDBD])|\uD83C\uDFFE\u200D(?:\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E[\uDDAF-\uDDB3\uDDBC\uDDBD])|\uD83C\uDFFD\u200D(?:\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E[\uDDAF-\uDDB3\uDDBC\uDDBD])|\uD83C\uDFFC\u200D(?:\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E[\uDDAF-\uDDB3\uDDBC\uDDBD])|\uD83C\uDFFB\u200D(?:\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E[\uDDAF-\uDDB3\uDDBC\uDDBD]))|\uD83E\uDDD1(?:\u200D(?:\uD83E\uDD1D\u200D\uD83E\uDDD1|\uD83C[\uDF3E\uDF73\uDF7C\uDF84\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E[\uDDAF-\uDDB3\uDDBC\uDDBD])|\uD83C\uDFFF\u200D(?:\uD83C[\uDF3E\uDF73\uDF7C\uDF84\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E[\uDDAF-\uDDB3\uDDBC\uDDBD])|\uD83C\uDFFE\u200D(?:\uD83C[\uDF3E\uDF73\uDF7C\uDF84\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E[\uDDAF-\uDDB3\uDDBC\uDDBD])|\uD83C\uDFFD\u200D(?:\uD83C[\uDF3E\uDF73\uDF7C\uDF84\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E[\uDDAF-\uDDB3\uDDBC\uDDBD])|\uD83C\uDFFC\u200D(?:\uD83C[\uDF3E\uDF73\uDF7C\uDF84\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E[\uDDAF-\uDDB3\uDDBC\uDDBD])|\uD83C\uDFFB\u200D(?:\uD83C[\uDF3E\uDF73\uDF7C\uDF84\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E[\uDDAF-\uDDB3\uDDBC\uDDBD]))|\uD83D\uDC69\u200D\uD83D\uDC66\u200D\uD83D\uDC66|\uD83D\uDC69\u200D\uD83D\uDC69\u200D(?:\uD83D[\uDC66\uDC67])|\uD83D\uDC69\u200D\uD83D\uDC67\u200D(?:\uD83D[\uDC66\uDC67])|(?:\uD83D\uDC41\uFE0F\u200D\uD83D\uDDE8|\uD83E\uDDD1(?:\uD83C\uDFFF\u200D[\u2695\u2696\u2708]|\uD83C\uDFFE\u200D[\u2695\u2696\u2708]|\uD83C\uDFFD\u200D[\u2695\u2696\u2708]|\uD83C\uDFFC\u200D[\u2695\u2696\u2708]|\uD83C\uDFFB\u200D[\u2695\u2696\u2708]|\u200D[\u2695\u2696\u2708])|\uD83D\uDC69(?:\uD83C\uDFFF\u200D[\u2695\u2696\u2708]|\uD83C\uDFFE\u200D[\u2695\u2696\u2708]|\uD83C\uDFFD\u200D[\u2695\u2696\u2708]|\uD83C\uDFFC\u200D[\u2695\u2696\u2708]|\uD83C\uDFFB\u200D[\u2695\u2696\u2708]|\u200D[\u2695\u2696\u2708])|\uD83D\uDE36\u200D\uD83C\uDF2B|\uD83C\uDFF3\uFE0F\u200D\u26A7|\uD83D\uDC3B\u200D\u2744|(?:(?:\uD83C[\uDFC3\uDFC4\uDFCA]|\uD83D[\uDC6E\uDC70\uDC71\uDC73\uDC77\uDC81\uDC82\uDC86\uDC87\uDE45-\uDE47\uDE4B\uDE4D\uDE4E\uDEA3\uDEB4-\uDEB6]|\uD83E[\uDD26\uDD35\uDD37-\uDD39\uDD3D\uDD3E\uDDB8\uDDB9\uDDCD-\uDDCF\uDDD4\uDDD6-\uDDDD])(?:\uD83C[\uDFFB-\uDFFF])|\uD83D\uDC6F|\uD83E[\uDD3C\uDDDE\uDDDF])\u200D[\u2640\u2642]|(?:\u26F9|\uD83C[\uDFCB\uDFCC]|\uD83D\uDD75)(?:\uFE0F|\uD83C[\uDFFB-\uDFFF])\u200D[\u2640\u2642]|\uD83C\uDFF4\u200D\u2620|(?:\uD83C[\uDFC3\uDFC4\uDFCA]|\uD83D[\uDC6E\uDC70\uDC71\uDC73\uDC77\uDC81\uDC82\uDC86\uDC87\uDE45-\uDE47\uDE4B\uDE4D\uDE4E\uDEA3\uDEB4-\uDEB6]|\uD83E[\uDD26\uDD35\uDD37-\uDD39\uDD3D\uDD3E\uDDB8\uDDB9\uDDCD-\uDDCF\uDDD4\uDDD6-\uDDDD])\u200D[\u2640\u2642]|[\xA9\xAE\u203C\u2049\u2122\u2139\u2194-\u2199\u21A9\u21AA\u2328\u23CF\u23ED-\u23EF\u23F1\u23F2\u23F8-\u23FA\u24C2\u25AA\u25AB\u25B6\u25C0\u25FB\u25FC\u2600-\u2604\u260E\u2611\u2618\u2620\u2622\u2623\u2626\u262A\u262E\u262F\u2638-\u263A\u2640\u2642\u265F\u2660\u2663\u2665\u2666\u2668\u267B\u267E\u2692\u2694-\u2697\u2699\u269B\u269C\u26A0\u26A7\u26B0\u26B1\u26C8\u26CF\u26D1\u26D3\u26E9\u26F0\u26F1\u26F4\u26F7\u26F8\u2702\u2708\u2709\u270F\u2712\u2714\u2716\u271D\u2721\u2733\u2734\u2744\u2747\u2763\u27A1\u2934\u2935\u2B05-\u2B07\u3030\u303D\u3297\u3299]|\uD83C[\uDD70\uDD71\uDD7E\uDD7F\uDE02\uDE37\uDF21\uDF24-\uDF2C\uDF36\uDF7D\uDF96\uDF97\uDF99-\uDF9B\uDF9E\uDF9F\uDFCD\uDFCE\uDFD4-\uDFDF\uDFF5\uDFF7]|\uD83D[\uDC3F\uDCFD\uDD49\uDD4A\uDD6F\uDD70\uDD73\uDD76-\uDD79\uDD87\uDD8A-\uDD8D\uDDA5\uDDA8\uDDB1\uDDB2\uDDBC\uDDC2-\uDDC4\uDDD1-\uDDD3\uDDDC-\uDDDE\uDDE1\uDDE3\uDDE8\uDDEF\uDDF3\uDDFA\uDECB\uDECD-\uDECF\uDEE0-\uDEE5\uDEE9\uDEF0\uDEF3])\uFE0F|\uD83C\uDFF3\uFE0F\u200D\uD83C\uDF08|\uD83D\uDC69\u200D\uD83D\uDC67|\uD83D\uDC69\u200D\uD83D\uDC66|\uD83D\uDE35\u200D\uD83D\uDCAB|\uD83D\uDE2E\u200D\uD83D\uDCA8|\uD83D\uDC15\u200D\uD83E\uDDBA|\uD83E\uDDD1(?:\uD83C\uDFFF|\uD83C\uDFFE|\uD83C\uDFFD|\uD83C\uDFFC|\uD83C\uDFFB)?|\uD83D\uDC69(?:\uD83C\uDFFF|\uD83C\uDFFE|\uD83C\uDFFD|\uD83C\uDFFC|\uD83C\uDFFB)?|\uD83C\uDDFD\uD83C\uDDF0|\uD83C\uDDF6\uD83C\uDDE6|\uD83C\uDDF4\uD83C\uDDF2|\uD83D\uDC08\u200D\u2B1B|\u2764\uFE0F\u200D(?:\uD83D\uDD25|\uD83E\uDE79)|\uD83D\uDC41\uFE0F|\uD83C\uDFF3\uFE0F|\uD83C\uDDFF(?:\uD83C[\uDDE6\uDDF2\uDDFC])|\uD83C\uDDFE(?:\uD83C[\uDDEA\uDDF9])|\uD83C\uDDFC(?:\uD83C[\uDDEB\uDDF8])|\uD83C\uDDFB(?:\uD83C[\uDDE6\uDDE8\uDDEA\uDDEC\uDDEE\uDDF3\uDDFA])|\uD83C\uDDFA(?:\uD83C[\uDDE6\uDDEC\uDDF2\uDDF3\uDDF8\uDDFE\uDDFF])|\uD83C\uDDF9(?:\uD83C[\uDDE6\uDDE8\uDDE9\uDDEB-\uDDED\uDDEF-\uDDF4\uDDF7\uDDF9\uDDFB\uDDFC\uDDFF])|\uD83C\uDDF8(?:\uD83C[\uDDE6-\uDDEA\uDDEC-\uDDF4\uDDF7-\uDDF9\uDDFB\uDDFD-\uDDFF])|\uD83C\uDDF7(?:\uD83C[\uDDEA\uDDF4\uDDF8\uDDFA\uDDFC])|\uD83C\uDDF5(?:\uD83C[\uDDE6\uDDEA-\uDDED\uDDF0-\uDDF3\uDDF7-\uDDF9\uDDFC\uDDFE])|\uD83C\uDDF3(?:\uD83C[\uDDE6\uDDE8\uDDEA-\uDDEC\uDDEE\uDDF1\uDDF4\uDDF5\uDDF7\uDDFA\uDDFF])|\uD83C\uDDF2(?:\uD83C[\uDDE6\uDDE8-\uDDED\uDDF0-\uDDFF])|\uD83C\uDDF1(?:\uD83C[\uDDE6-\uDDE8\uDDEE\uDDF0\uDDF7-\uDDFB\uDDFE])|\uD83C\uDDF0(?:\uD83C[\uDDEA\uDDEC-\uDDEE\uDDF2\uDDF3\uDDF5\uDDF7\uDDFC\uDDFE\uDDFF])|\uD83C\uDDEF(?:\uD83C[\uDDEA\uDDF2\uDDF4\uDDF5])|\uD83C\uDDEE(?:\uD83C[\uDDE8-\uDDEA\uDDF1-\uDDF4\uDDF6-\uDDF9])|\uD83C\uDDED(?:\uD83C[\uDDF0\uDDF2\uDDF3\uDDF7\uDDF9\uDDFA])|\uD83C\uDDEC(?:\uD83C[\uDDE6\uDDE7\uDDE9-\uDDEE\uDDF1-\uDDF3\uDDF5-\uDDFA\uDDFC\uDDFE])|\uD83C\uDDEB(?:\uD83C[\uDDEE-\uDDF0\uDDF2\uDDF4\uDDF7])|\uD83C\uDDEA(?:\uD83C[\uDDE6\uDDE8\uDDEA\uDDEC\uDDED\uDDF7-\uDDFA])|\uD83C\uDDE9(?:\uD83C[\uDDEA\uDDEC\uDDEF\uDDF0\uDDF2\uDDF4\uDDFF])|\uD83C\uDDE8(?:\uD83C[\uDDE6\uDDE8\uDDE9\uDDEB-\uDDEE\uDDF0-\uDDF5\uDDF7\uDDFA-\uDDFF])|\uD83C\uDDE7(?:\uD83C[\uDDE6\uDDE7\uDDE9-\uDDEF\uDDF1-\uDDF4\uDDF6-\uDDF9\uDDFB\uDDFC\uDDFE\uDDFF])|\uD83C\uDDE6(?:\uD83C[\uDDE8-\uDDEC\uDDEE\uDDF1\uDDF2\uDDF4\uDDF6-\uDDFA\uDDFC\uDDFD\uDDFF])|[#\*0-9]\uFE0F\u20E3|\u2764\uFE0F|(?:\uD83C[\uDFC3\uDFC4\uDFCA]|\uD83D[\uDC6E\uDC70\uDC71\uDC73\uDC77\uDC81\uDC82\uDC86\uDC87\uDE45-\uDE47\uDE4B\uDE4D\uDE4E\uDEA3\uDEB4-\uDEB6]|\uD83E[\uDD26\uDD35\uDD37-\uDD39\uDD3D\uDD3E\uDDB8\uDDB9\uDDCD-\uDDCF\uDDD4\uDDD6-\uDDDD])(?:\uD83C[\uDFFB-\uDFFF])|(?:\u26F9|\uD83C[\uDFCB\uDFCC]|\uD83D\uDD75)(?:\uFE0F|\uD83C[\uDFFB-\uDFFF])|\uD83C\uDFF4|(?:[\u270A\u270B]|\uD83C[\uDF85\uDFC2\uDFC7]|\uD83D[\uDC42\uDC43\uDC46-\uDC50\uDC66\uDC67\uDC6B-\uDC6D\uDC72\uDC74-\uDC76\uDC78\uDC7C\uDC83\uDC85\uDC8F\uDC91\uDCAA\uDD7A\uDD95\uDD96\uDE4C\uDE4F\uDEC0\uDECC]|\uD83E[\uDD0C\uDD0F\uDD18-\uDD1C\uDD1E\uDD1F\uDD30-\uDD34\uDD36\uDD77\uDDB5\uDDB6\uDDBB\uDDD2\uDDD3\uDDD5])(?:\uD83C[\uDFFB-\uDFFF])|(?:[\u261D\u270C\u270D]|\uD83D[\uDD74\uDD90])(?:\uFE0F|\uD83C[\uDFFB-\uDFFF])|[\u270A\u270B]|\uD83C[\uDF85\uDFC2\uDFC7]|\uD83D[\uDC08\uDC15\uDC3B\uDC42\uDC43\uDC46-\uDC50\uDC66\uDC67\uDC6B-\uDC6D\uDC72\uDC74-\uDC76\uDC78\uDC7C\uDC83\uDC85\uDC8F\uDC91\uDCAA\uDD7A\uDD95\uDD96\uDE2E\uDE35\uDE36\uDE4C\uDE4F\uDEC0\uDECC]|\uD83E[\uDD0C\uDD0F\uDD18-\uDD1C\uDD1E\uDD1F\uDD30-\uDD34\uDD36\uDD77\uDDB5\uDDB6\uDDBB\uDDD2\uDDD3\uDDD5]|\uD83C[\uDFC3\uDFC4\uDFCA]|\uD83D[\uDC6E\uDC70\uDC71\uDC73\uDC77\uDC81\uDC82\uDC86\uDC87\uDE45-\uDE47\uDE4B\uDE4D\uDE4E\uDEA3\uDEB4-\uDEB6]|\uD83E[\uDD26\uDD35\uDD37-\uDD39\uDD3D\uDD3E\uDDB8\uDDB9\uDDCD-\uDDCF\uDDD4\uDDD6-\uDDDD]|\uD83D\uDC6F|\uD83E[\uDD3C\uDDDE\uDDDF]|[\u231A\u231B\u23E9-\u23EC\u23F0\u23F3\u25FD\u25FE\u2614\u2615\u2648-\u2653\u267F\u2693\u26A1\u26AA\u26AB\u26BD\u26BE\u26C4\u26C5\u26CE\u26D4\u26EA\u26F2\u26F3\u26F5\u26FA\u26FD\u2705\u2728\u274C\u274E\u2753-\u2755\u2757\u2795-\u2797\u27B0\u27BF\u2B1B\u2B1C\u2B50\u2B55]|\uD83C[\uDC04\uDCCF\uDD8E\uDD91-\uDD9A\uDE01\uDE1A\uDE2F\uDE32-\uDE36\uDE38-\uDE3A\uDE50\uDE51\uDF00-\uDF20\uDF2D-\uDF35\uDF37-\uDF7C\uDF7E-\uDF84\uDF86-\uDF93\uDFA0-\uDFC1\uDFC5\uDFC6\uDFC8\uDFC9\uDFCF-\uDFD3\uDFE0-\uDFF0\uDFF8-\uDFFF]|\uD83D[\uDC00-\uDC07\uDC09-\uDC14\uDC16-\uDC3A\uDC3C-\uDC3E\uDC40\uDC44\uDC45\uDC51-\uDC65\uDC6A\uDC79-\uDC7B\uDC7D-\uDC80\uDC84\uDC88-\uDC8E\uDC90\uDC92-\uDCA9\uDCAB-\uDCFC\uDCFF-\uDD3D\uDD4B-\uDD4E\uDD50-\uDD67\uDDA4\uDDFB-\uDE2D\uDE2F-\uDE34\uDE37-\uDE44\uDE48-\uDE4A\uDE80-\uDEA2\uDEA4-\uDEB3\uDEB7-\uDEBF\uDEC1-\uDEC5\uDED0-\uDED2\uDED5-\uDED7\uDEEB\uDEEC\uDEF4-\uDEFC\uDFE0-\uDFEB]|\uD83E[\uDD0D\uDD0E\uDD10-\uDD17\uDD1D\uDD20-\uDD25\uDD27-\uDD2F\uDD3A\uDD3F-\uDD45\uDD47-\uDD76\uDD78\uDD7A-\uDDB4\uDDB7\uDDBA\uDDBC-\uDDCB\uDDD0\uDDE0-\uDDFF\uDE70-\uDE74\uDE78-\uDE7A\uDE80-\uDE86\uDE90-\uDEA8\uDEB0-\uDEB6\uDEC0-\uDEC2\uDED0-\uDED6]|(?:[\u231A\u231B\u23E9-\u23EC\u23F0\u23F3\u25FD\u25FE\u2614\u2615\u2648-\u2653\u267F\u2693\u26A1\u26AA\u26AB\u26BD\u26BE\u26C4\u26C5\u26CE\u26D4\u26EA\u26F2\u26F3\u26F5\u26FA\u26FD\u2705\u270A\u270B\u2728\u274C\u274E\u2753-\u2755\u2757\u2795-\u2797\u27B0\u27BF\u2B1B\u2B1C\u2B50\u2B55]|\uD83C[\uDC04\uDCCF\uDD8E\uDD91-\uDD9A\uDDE6-\uDDFF\uDE01\uDE1A\uDE2F\uDE32-\uDE36\uDE38-\uDE3A\uDE50\uDE51\uDF00-\uDF20\uDF2D-\uDF35\uDF37-\uDF7C\uDF7E-\uDF93\uDFA0-\uDFCA\uDFCF-\uDFD3\uDFE0-\uDFF0\uDFF4\uDFF8-\uDFFF]|\uD83D[\uDC00-\uDC3E\uDC40\uDC42-\uDCFC\uDCFF-\uDD3D\uDD4B-\uDD4E\uDD50-\uDD67\uDD7A\uDD95\uDD96\uDDA4\uDDFB-\uDE4F\uDE80-\uDEC5\uDECC\uDED0-\uDED2\uDED5-\uDED7\uDEEB\uDEEC\uDEF4-\uDEFC\uDFE0-\uDFEB]|\uD83E[\uDD0C-\uDD3A\uDD3C-\uDD45\uDD47-\uDD78\uDD7A-\uDDCB\uDDCD-\uDDFF\uDE70-\uDE74\uDE78-\uDE7A\uDE80-\uDE86\uDE90-\uDEA8\uDEB0-\uDEB6\uDEC0-\uDEC2\uDED0-\uDED6])|(?:[#\*0-9\xA9\xAE\u203C\u2049\u2122\u2139\u2194-\u2199\u21A9\u21AA\u231A\u231B\u2328\u23CF\u23E9-\u23F3\u23F8-\u23FA\u24C2\u25AA\u25AB\u25B6\u25C0\u25FB-\u25FE\u2600-\u2604\u260E\u2611\u2614\u2615\u2618\u261D\u2620\u2622\u2623\u2626\u262A\u262E\u262F\u2638-\u263A\u2640\u2642\u2648-\u2653\u265F\u2660\u2663\u2665\u2666\u2668\u267B\u267E\u267F\u2692-\u2697\u2699\u269B\u269C\u26A0\u26A1\u26A7\u26AA\u26AB\u26B0\u26B1\u26BD\u26BE\u26C4\u26C5\u26C8\u26CE\u26CF\u26D1\u26D3\u26D4\u26E9\u26EA\u26F0-\u26F5\u26F7-\u26FA\u26FD\u2702\u2705\u2708-\u270D\u270F\u2712\u2714\u2716\u271D\u2721\u2728\u2733\u2734\u2744\u2747\u274C\u274E\u2753-\u2755\u2757\u2763\u2764\u2795-\u2797\u27A1\u27B0\u27BF\u2934\u2935\u2B05-\u2B07\u2B1B\u2B1C\u2B50\u2B55\u3030\u303D\u3297\u3299]|\uD83C[\uDC04\uDCCF\uDD70\uDD71\uDD7E\uDD7F\uDD8E\uDD91-\uDD9A\uDDE6-\uDDFF\uDE01\uDE02\uDE1A\uDE2F\uDE32-\uDE3A\uDE50\uDE51\uDF00-\uDF21\uDF24-\uDF93\uDF96\uDF97\uDF99-\uDF9B\uDF9E-\uDFF0\uDFF3-\uDFF5\uDFF7-\uDFFF]|\uD83D[\uDC00-\uDCFD\uDCFF-\uDD3D\uDD49-\uDD4E\uDD50-\uDD67\uDD6F\uDD70\uDD73-\uDD7A\uDD87\uDD8A-\uDD8D\uDD90\uDD95\uDD96\uDDA4\uDDA5\uDDA8\uDDB1\uDDB2\uDDBC\uDDC2-\uDDC4\uDDD1-\uDDD3\uDDDC-\uDDDE\uDDE1\uDDE3\uDDE8\uDDEF\uDDF3\uDDFA-\uDE4F\uDE80-\uDEC5\uDECB-\uDED2\uDED5-\uDED7\uDEE0-\uDEE5\uDEE9\uDEEB\uDEEC\uDEF0\uDEF3-\uDEFC\uDFE0-\uDFEB]|\uD83E[\uDD0C-\uDD3A\uDD3C-\uDD45\uDD47-\uDD78\uDD7A-\uDDCB\uDDCD-\uDDFF\uDE70-\uDE74\uDE78-\uDE7A\uDE80-\uDE86\uDE90-\uDEA8\uDEB0-\uDEB6\uDEC0-\uDEC2\uDED0-\uDED6])\uFE0F|(?:[\u261D\u26F9\u270A-\u270D]|\uD83C[\uDF85\uDFC2-\uDFC4\uDFC7\uDFCA-\uDFCC]|\uD83D[\uDC42\uDC43\uDC46-\uDC50\uDC66-\uDC78\uDC7C\uDC81-\uDC83\uDC85-\uDC87\uDC8F\uDC91\uDCAA\uDD74\uDD75\uDD7A\uDD90\uDD95\uDD96\uDE45-\uDE47\uDE4B-\uDE4F\uDEA3\uDEB4-\uDEB6\uDEC0\uDECC]|\uD83E[\uDD0C\uDD0F\uDD18-\uDD1F\uDD26\uDD30-\uDD39\uDD3C-\uDD3E\uDD77\uDDB5\uDDB6\uDDB8\uDDB9\uDDBB\uDDCD-\uDDCF\uDDD1-\uDDDD])/g;
}, FD, m = 10, L$1 = (t = 0) => (u) => `\x1B[${u + t}m`, N = (t = 0) => (u) => `\x1B[${38 + t};5;${u}m`, I = (t = 0) => (u, F, e2) => `\x1B[${38 + t};2;${u};${F};${e2}m`, r, tD, eD, iD, v, CD = 39, w$1 = "\x07", W$1 = "[", rD = "]", R = "m", y, V$1 = (t) => `${v.values().next().value}${W$1}${t}${R}`, z = (t) => `${v.values().next().value}${y}${t}${w$1}`, ED = (t) => t.split(" ").map((u) => A$1(u)), _ = (t, u, F) => {
  const e2 = [...u];
  let s = false, i = false, D = A$1(T$1(t[t.length - 1]));
  for (const [C, o] of e2.entries()) {
    const E = A$1(o);
    if (D + E <= F ? t[t.length - 1] += o : (t.push(o), D = 0), v.has(o) && (s = true, i = e2.slice(C + 1).join("").startsWith(y)), s) {
      i ? o === w$1 && (s = false, i = false) : o === R && (s = false);
      continue;
    }
    D += E, D === F && C < e2.length - 1 && (t.push(""), D = 0);
  }
  !D && t[t.length - 1].length > 0 && t.length > 1 && (t[t.length - 2] += t.pop());
}, nD = (t) => {
  const u = t.split(" ");
  let F = u.length;
  for (;F > 0 && !(A$1(u[F - 1]) > 0); )
    F--;
  return F === u.length ? t : u.slice(0, F).join(" ") + u.slice(F).join("");
}, oD = (t, u, F = {}) => {
  if (F.trim !== false && t.trim() === "")
    return "";
  let e2 = "", s, i;
  const D = ED(t);
  let C = [""];
  for (const [E, a] of t.split(" ").entries()) {
    F.trim !== false && (C[C.length - 1] = C[C.length - 1].trimStart());
    let n = A$1(C[C.length - 1]);
    if (E !== 0 && (n >= u && (F.wordWrap === false || F.trim === false) && (C.push(""), n = 0), (n > 0 || F.trim === false) && (C[C.length - 1] += " ", n++)), F.hard && D[E] > u) {
      const B = u - n, p = 1 + Math.floor((D[E] - B - 1) / u);
      Math.floor((D[E] - 1) / u) < p && C.push(""), _(C, a, u);
      continue;
    }
    if (n + D[E] > u && n > 0 && D[E] > 0) {
      if (F.wordWrap === false && n < u) {
        _(C, a, u);
        continue;
      }
      C.push("");
    }
    if (n + D[E] > u && F.wordWrap === false) {
      _(C, a, u);
      continue;
    }
    C[C.length - 1] += a;
  }
  F.trim !== false && (C = C.map((E) => nD(E)));
  const o = [...C.join(`
`)];
  for (const [E, a] of o.entries()) {
    if (e2 += a, v.has(a)) {
      const { groups: B } = new RegExp(`(?:\\${W$1}(?<code>\\d+)m|\\${y}(?<uri>.*)${w$1})`).exec(o.slice(E).join("")) || { groups: {} };
      if (B.code !== undefined) {
        const p = Number.parseFloat(B.code);
        s = p === CD ? undefined : p;
      } else
        B.uri !== undefined && (i = B.uri.length === 0 ? undefined : B.uri);
    }
    const n = iD.codes.get(Number(s));
    o[E + 1] === `
` ? (i && (e2 += z("")), s && n && (e2 += V$1(n))) : a === `
` && (s && n && (e2 += V$1(s)), i && (e2 += z(i)));
  }
  return e2;
}, aD, c, S, AD, pD = (t, u, F) => (u in t) ? AD(t, u, { enumerable: true, configurable: true, writable: true, value: F }) : t[u] = F, h = (t, u, F) => (pD(t, typeof u != "symbol" ? u + "" : u, F), F), fD, bD, mD = (t, u, F) => (u in t) ? bD(t, u, { enumerable: true, configurable: true, writable: true, value: F }) : t[u] = F, Y = (t, u, F) => (mD(t, typeof u != "symbol" ? u + "" : u, F), F), wD, SD, $D = (t, u, F) => (u in t) ? SD(t, u, { enumerable: true, configurable: true, writable: true, value: F }) : t[u] = F, q = (t, u, F) => ($D(t, typeof u != "symbol" ? u + "" : u, F), F), jD, PD, V, u = (t, n) => V ? t : n, le, L, W, C, o, d, k, P, A, T, F, w = (t) => {
  switch (t) {
    case "initial":
    case "active":
      return e.cyan(le);
    case "cancel":
      return e.red(L);
    case "error":
      return e.yellow(W);
    case "submit":
      return e.green(C);
  }
}, B = (t) => {
  const { cursor: n, options: s, style: r2 } = t, i = t.maxItems ?? Number.POSITIVE_INFINITY, a = Math.max(process.stdout.rows - 4, 0), c2 = Math.min(a, Math.max(i, 5));
  let l = 0;
  n >= l + c2 - 3 ? l = Math.max(Math.min(n - c2 + 3, s.length - c2), 0) : n < l + 2 && (l = Math.max(n - 2, 0));
  const $ = c2 < s.length && l > 0, p = c2 < s.length && l + c2 < s.length;
  return s.slice(l, l + c2).map((M, v2, x2) => {
    const j = v2 === 0 && $, E = v2 === x2.length - 1 && p;
    return j || E ? e.dim("...") : r2(M, v2 + l === n);
  });
}, he = (t) => new PD({ validate: t.validate, placeholder: t.placeholder, defaultValue: t.defaultValue, initialValue: t.initialValue, render() {
  const n = `${e.gray(o)}
${w(this.state)} ${t.message}
`, s = t.placeholder ? e.inverse(t.placeholder[0]) + e.dim(t.placeholder.slice(1)) : e.inverse(e.hidden("_")), r2 = this.value ? this.valueWithCursor : s;
  switch (this.state) {
    case "error":
      return `${n.trim()}
${e.yellow(o)} ${r2}
${e.yellow(d)} ${e.yellow(this.error)}
`;
    case "submit":
      return `${n}${e.gray(o)} ${e.dim(this.value || t.placeholder)}`;
    case "cancel":
      return `${n}${e.gray(o)} ${e.strikethrough(e.dim(this.value ?? ""))}${this.value?.trim() ? `
${e.gray(o)}` : ""}`;
    default:
      return `${n}${e.cyan(o)} ${r2}
${e.cyan(d)}
`;
  }
} }).prompt(), ye = (t) => {
  const n = t.active ?? "Yes", s = t.inactive ?? "No";
  return new fD({ active: n, inactive: s, initialValue: t.initialValue ?? true, render() {
    const r2 = `${e.gray(o)}
${w(this.state)} ${t.message}
`, i = this.value ? n : s;
    switch (this.state) {
      case "submit":
        return `${r2}${e.gray(o)} ${e.dim(i)}`;
      case "cancel":
        return `${r2}${e.gray(o)} ${e.strikethrough(e.dim(i))}
${e.gray(o)}`;
      default:
        return `${r2}${e.cyan(o)} ${this.value ? `${e.green(k)} ${n}` : `${e.dim(P)} ${e.dim(n)}`} ${e.dim("/")} ${this.value ? `${e.dim(P)} ${e.dim(s)}` : `${e.green(k)} ${s}`}
${e.cyan(d)}
`;
    }
  } }).prompt();
}, ve = (t) => {
  const n = (s, r2) => {
    const i = s.label ?? String(s.value);
    switch (r2) {
      case "selected":
        return `${e.dim(i)}`;
      case "active":
        return `${e.green(k)} ${i} ${s.hint ? e.dim(`(${s.hint})`) : ""}`;
      case "cancelled":
        return `${e.strikethrough(e.dim(i))}`;
      default:
        return `${e.dim(P)} ${e.dim(i)}`;
    }
  };
  return new jD({ options: t.options, initialValue: t.initialValue, render() {
    const s = `${e.gray(o)}
${w(this.state)} ${t.message}
`;
    switch (this.state) {
      case "submit":
        return `${s}${e.gray(o)} ${n(this.options[this.cursor], "selected")}`;
      case "cancel":
        return `${s}${e.gray(o)} ${n(this.options[this.cursor], "cancelled")}
${e.gray(o)}`;
      default:
        return `${s}${e.cyan(o)} ${B({ cursor: this.cursor, options: this.options, maxItems: t.maxItems, style: (r2, i) => n(r2, i ? "active" : "inactive") }).join(`
${e.cyan(o)}  `)}
${e.cyan(d)}
`;
    }
  } }).prompt();
}, fe = (t) => {
  const n = (s, r2) => {
    const i = s.label ?? String(s.value);
    return r2 === "active" ? `${e.cyan(A)} ${i} ${s.hint ? e.dim(`(${s.hint})`) : ""}` : r2 === "selected" ? `${e.green(T)} ${e.dim(i)}` : r2 === "cancelled" ? `${e.strikethrough(e.dim(i))}` : r2 === "active-selected" ? `${e.green(T)} ${i} ${s.hint ? e.dim(`(${s.hint})`) : ""}` : r2 === "submitted" ? `${e.dim(i)}` : `${e.dim(F)} ${e.dim(i)}`;
  };
  return new wD({ options: t.options, initialValues: t.initialValues, required: t.required ?? true, cursorAt: t.cursorAt, validate(s) {
    if (this.required && s.length === 0)
      return `Please select at least one option.
${e.reset(e.dim(`Press ${e.gray(e.bgWhite(e.inverse(" space ")))} to select, ${e.gray(e.bgWhite(e.inverse(" enter ")))} to submit`))}`;
  }, render() {
    const s = `${e.gray(o)}
${w(this.state)} ${t.message}
`, r2 = (i, a) => {
      const c2 = this.value.includes(i.value);
      return a && c2 ? n(i, "active-selected") : c2 ? n(i, "selected") : n(i, a ? "active" : "inactive");
    };
    switch (this.state) {
      case "submit":
        return `${s}${e.gray(o)} ${this.options.filter(({ value: i }) => this.value.includes(i)).map((i) => n(i, "submitted")).join(e.dim(", ")) || e.dim("none")}`;
      case "cancel": {
        const i = this.options.filter(({ value: a }) => this.value.includes(a)).map((a) => n(a, "cancelled")).join(e.dim(", "));
        return `${s}${e.gray(o)} ${i.trim() ? `${i}
${e.gray(o)}` : ""}`;
      }
      case "error": {
        const i = this.error.split(`
`).map((a, c2) => c2 === 0 ? `${e.yellow(d)} ${e.yellow(a)}` : `   ${a}`).join(`
`);
        return `${s + e.yellow(o)} ${B({ options: this.options, cursor: this.cursor, maxItems: t.maxItems, style: r2 }).join(`
${e.yellow(o)}  `)}
${i}
`;
      }
      default:
        return `${s}${e.cyan(o)} ${B({ options: this.options, cursor: this.cursor, maxItems: t.maxItems, style: r2 }).join(`
${e.cyan(o)}  `)}
${e.cyan(d)}
`;
    }
  } }).prompt();
}, kCancel;
var init_prompt = __esm(() => {
  srcExports = requireSrc();
  picocolors = { exports: {} };
  picocolorsExports = /* @__PURE__ */ requirePicocolors();
  e = /* @__PURE__ */ getDefaultExportFromCjs(picocolorsExports);
  Q = J();
  P$1 = { exports: {} };
  (function(t) {
    var u = {};
    t.exports = u, u.eastAsianWidth = function(e2) {
      var s = e2.charCodeAt(0), i = e2.length == 2 ? e2.charCodeAt(1) : 0, D = s;
      return 55296 <= s && s <= 56319 && 56320 <= i && i <= 57343 && (s &= 1023, i &= 1023, D = s << 10 | i, D += 65536), D == 12288 || 65281 <= D && D <= 65376 || 65504 <= D && D <= 65510 ? "F" : D == 8361 || 65377 <= D && D <= 65470 || 65474 <= D && D <= 65479 || 65482 <= D && D <= 65487 || 65490 <= D && D <= 65495 || 65498 <= D && D <= 65500 || 65512 <= D && D <= 65518 ? "H" : 4352 <= D && D <= 4447 || 4515 <= D && D <= 4519 || 4602 <= D && D <= 4607 || 9001 <= D && D <= 9002 || 11904 <= D && D <= 11929 || 11931 <= D && D <= 12019 || 12032 <= D && D <= 12245 || 12272 <= D && D <= 12283 || 12289 <= D && D <= 12350 || 12353 <= D && D <= 12438 || 12441 <= D && D <= 12543 || 12549 <= D && D <= 12589 || 12593 <= D && D <= 12686 || 12688 <= D && D <= 12730 || 12736 <= D && D <= 12771 || 12784 <= D && D <= 12830 || 12832 <= D && D <= 12871 || 12880 <= D && D <= 13054 || 13056 <= D && D <= 19903 || 19968 <= D && D <= 42124 || 42128 <= D && D <= 42182 || 43360 <= D && D <= 43388 || 44032 <= D && D <= 55203 || 55216 <= D && D <= 55238 || 55243 <= D && D <= 55291 || 63744 <= D && D <= 64255 || 65040 <= D && D <= 65049 || 65072 <= D && D <= 65106 || 65108 <= D && D <= 65126 || 65128 <= D && D <= 65131 || 110592 <= D && D <= 110593 || 127488 <= D && D <= 127490 || 127504 <= D && D <= 127546 || 127552 <= D && D <= 127560 || 127568 <= D && D <= 127569 || 131072 <= D && D <= 194367 || 177984 <= D && D <= 196605 || 196608 <= D && D <= 262141 ? "W" : 32 <= D && D <= 126 || 162 <= D && D <= 163 || 165 <= D && D <= 166 || D == 172 || D == 175 || 10214 <= D && D <= 10221 || 10629 <= D && D <= 10630 ? "Na" : D == 161 || D == 164 || 167 <= D && D <= 168 || D == 170 || 173 <= D && D <= 174 || 176 <= D && D <= 180 || 182 <= D && D <= 186 || 188 <= D && D <= 191 || D == 198 || D == 208 || 215 <= D && D <= 216 || 222 <= D && D <= 225 || D == 230 || 232 <= D && D <= 234 || 236 <= D && D <= 237 || D == 240 || 242 <= D && D <= 243 || 247 <= D && D <= 250 || D == 252 || D == 254 || D == 257 || D == 273 || D == 275 || D == 283 || 294 <= D && D <= 295 || D == 299 || 305 <= D && D <= 307 || D == 312 || 319 <= D && D <= 322 || D == 324 || 328 <= D && D <= 331 || D == 333 || 338 <= D && D <= 339 || 358 <= D && D <= 359 || D == 363 || D == 462 || D == 464 || D == 466 || D == 468 || D == 470 || D == 472 || D == 474 || D == 476 || D == 593 || D == 609 || D == 708 || D == 711 || 713 <= D && D <= 715 || D == 717 || D == 720 || 728 <= D && D <= 731 || D == 733 || D == 735 || 768 <= D && D <= 879 || 913 <= D && D <= 929 || 931 <= D && D <= 937 || 945 <= D && D <= 961 || 963 <= D && D <= 969 || D == 1025 || 1040 <= D && D <= 1103 || D == 1105 || D == 8208 || 8211 <= D && D <= 8214 || 8216 <= D && D <= 8217 || 8220 <= D && D <= 8221 || 8224 <= D && D <= 8226 || 8228 <= D && D <= 8231 || D == 8240 || 8242 <= D && D <= 8243 || D == 8245 || D == 8251 || D == 8254 || D == 8308 || D == 8319 || 8321 <= D && D <= 8324 || D == 8364 || D == 8451 || D == 8453 || D == 8457 || D == 8467 || D == 8470 || 8481 <= D && D <= 8482 || D == 8486 || D == 8491 || 8531 <= D && D <= 8532 || 8539 <= D && D <= 8542 || 8544 <= D && D <= 8555 || 8560 <= D && D <= 8569 || D == 8585 || 8592 <= D && D <= 8601 || 8632 <= D && D <= 8633 || D == 8658 || D == 8660 || D == 8679 || D == 8704 || 8706 <= D && D <= 8707 || 8711 <= D && D <= 8712 || D == 8715 || D == 8719 || D == 8721 || D == 8725 || D == 8730 || 8733 <= D && D <= 8736 || D == 8739 || D == 8741 || 8743 <= D && D <= 8748 || D == 8750 || 8756 <= D && D <= 8759 || 8764 <= D && D <= 8765 || D == 8776 || D == 8780 || D == 8786 || 8800 <= D && D <= 8801 || 8804 <= D && D <= 8807 || 8810 <= D && D <= 8811 || 8814 <= D && D <= 8815 || 8834 <= D && D <= 8835 || 8838 <= D && D <= 8839 || D == 8853 || D == 8857 || D == 8869 || D == 8895 || D == 8978 || 9312 <= D && D <= 9449 || 9451 <= D && D <= 9547 || 9552 <= D && D <= 9587 || 9600 <= D && D <= 9615 || 9618 <= D && D <= 9621 || 9632 <= D && D <= 9633 || 9635 <= D && D <= 9641 || 9650 <= D && D <= 9651 || 9654 <= D && D <= 9655 || 9660 <= D && D <= 9661 || 9664 <= D && D <= 9665 || 9670 <= D && D <= 9672 || D == 9675 || 9678 <= D && D <= 9681 || 9698 <= D && D <= 9701 || D == 9711 || 9733 <= D && D <= 9734 || D == 9737 || 9742 <= D && D <= 9743 || 9748 <= D && D <= 9749 || D == 9756 || D == 9758 || D == 9792 || D == 9794 || 9824 <= D && D <= 9825 || 9827 <= D && D <= 9829 || 9831 <= D && D <= 9834 || 9836 <= D && D <= 9837 || D == 9839 || 9886 <= D && D <= 9887 || 9918 <= D && D <= 9919 || 9924 <= D && D <= 9933 || 9935 <= D && D <= 9953 || D == 9955 || 9960 <= D && D <= 9983 || D == 10045 || D == 10071 || 10102 <= D && D <= 10111 || 11093 <= D && D <= 11097 || 12872 <= D && D <= 12879 || 57344 <= D && D <= 63743 || 65024 <= D && D <= 65039 || D == 65533 || 127232 <= D && D <= 127242 || 127248 <= D && D <= 127277 || 127280 <= D && D <= 127337 || 127344 <= D && D <= 127386 || 917760 <= D && D <= 917999 || 983040 <= D && D <= 1048573 || 1048576 <= D && D <= 1114109 ? "A" : "N";
    }, u.characterLength = function(e2) {
      var s = this.eastAsianWidth(e2);
      return s == "F" || s == "W" || s == "A" ? 2 : 1;
    };
    function F(e2) {
      return e2.match(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[^\uD800-\uDFFF]/g) || [];
    }
    u.length = function(e2) {
      for (var s = F(e2), i = 0, D = 0;D < s.length; D++)
        i = i + this.characterLength(s[D]);
      return i;
    }, u.slice = function(e2, s, i) {
      textLen = u.length(e2), s = s || 0, i = i || 1, s < 0 && (s = textLen + s), i < 0 && (i = textLen + i);
      for (var D = "", C = 0, o = F(e2), E = 0;E < o.length; E++) {
        var a = o[E], n = u.length(a);
        if (C >= s - (n == 2 ? 1 : 0))
          if (C + n <= i)
            D += a;
          else
            break;
        C += n;
      }
      return D;
    };
  })(P$1);
  X = P$1.exports;
  DD = O(X);
  FD = O(uD);
  r = { modifier: { reset: [0, 0], bold: [1, 22], dim: [2, 22], italic: [3, 23], underline: [4, 24], overline: [53, 55], inverse: [7, 27], hidden: [8, 28], strikethrough: [9, 29] }, color: { black: [30, 39], red: [31, 39], green: [32, 39], yellow: [33, 39], blue: [34, 39], magenta: [35, 39], cyan: [36, 39], white: [37, 39], blackBright: [90, 39], gray: [90, 39], grey: [90, 39], redBright: [91, 39], greenBright: [92, 39], yellowBright: [93, 39], blueBright: [94, 39], magentaBright: [95, 39], cyanBright: [96, 39], whiteBright: [97, 39] }, bgColor: { bgBlack: [40, 49], bgRed: [41, 49], bgGreen: [42, 49], bgYellow: [43, 49], bgBlue: [44, 49], bgMagenta: [45, 49], bgCyan: [46, 49], bgWhite: [47, 49], bgBlackBright: [100, 49], bgGray: [100, 49], bgGrey: [100, 49], bgRedBright: [101, 49], bgGreenBright: [102, 49], bgYellowBright: [103, 49], bgBlueBright: [104, 49], bgMagentaBright: [105, 49], bgCyanBright: [106, 49], bgWhiteBright: [107, 49] } };
  Object.keys(r.modifier);
  tD = Object.keys(r.color);
  eD = Object.keys(r.bgColor);
  [...tD, ...eD];
  iD = sD();
  v = new Set(["\x1B", ""]);
  y = `${rD}8;;`;
  aD = ["up", "down", "left", "right", "space", "enter", "cancel"];
  c = { actions: new Set(aD), aliases: new Map([["k", "up"], ["j", "down"], ["h", "left"], ["l", "right"], ["\x03", "cancel"], ["escape", "cancel"]]) };
  globalThis.process.platform.startsWith("win");
  S = Symbol("clack:cancel");
  AD = Object.defineProperty;
  fD = class fD extends x {
    get cursor() {
      return this.value ? 0 : 1;
    }
    get _value() {
      return this.cursor === 0;
    }
    constructor(u) {
      super(u, false), this.value = !!u.initialValue, this.on("value", () => {
        this.value = this._value;
      }), this.on("confirm", (F) => {
        this.output.write(srcExports.cursor.move(0, -1)), this.value = F, this.state = "submit", this.close();
      }), this.on("cursor", () => {
        this.value = !this.value;
      });
    }
  };
  bD = Object.defineProperty;
  wD = class extends x {
    constructor(u) {
      super(u, false), Y(this, "options"), Y(this, "cursor", 0), this.options = u.options, this.value = [...u.initialValues ?? []], this.cursor = Math.max(this.options.findIndex(({ value: F }) => F === u.cursorAt), 0), this.on("key", (F) => {
        F === "a" && this.toggleAll();
      }), this.on("cursor", (F) => {
        switch (F) {
          case "left":
          case "up":
            this.cursor = this.cursor === 0 ? this.options.length - 1 : this.cursor - 1;
            break;
          case "down":
          case "right":
            this.cursor = this.cursor === this.options.length - 1 ? 0 : this.cursor + 1;
            break;
          case "space":
            this.toggleValue();
            break;
        }
      });
    }
    get _value() {
      return this.options[this.cursor].value;
    }
    toggleAll() {
      const u = this.value.length === this.options.length;
      this.value = u ? [] : this.options.map((F) => F.value);
    }
    toggleValue() {
      const u = this.value.includes(this._value);
      this.value = u ? this.value.filter((F) => F !== this._value) : [...this.value, this._value];
    }
  };
  SD = Object.defineProperty;
  jD = class jD extends x {
    constructor(u) {
      super(u, false), q(this, "options"), q(this, "cursor", 0), this.options = u.options, this.cursor = this.options.findIndex(({ value: F }) => F === u.initialValue), this.cursor === -1 && (this.cursor = 0), this.changeValue(), this.on("cursor", (F) => {
        switch (F) {
          case "left":
          case "up":
            this.cursor = this.cursor === 0 ? this.options.length - 1 : this.cursor - 1;
            break;
          case "down":
          case "right":
            this.cursor = this.cursor === this.options.length - 1 ? 0 : this.cursor + 1;
            break;
        }
        this.changeValue();
      });
    }
    get _value() {
      return this.options[this.cursor];
    }
    changeValue() {
      this.value = this._value.value;
    }
  };
  PD = class PD extends x {
    get valueWithCursor() {
      if (this.state === "submit")
        return this.value;
      if (this.cursor >= this.value.length)
        return `${this.value}█`;
      const u = this.value.slice(0, this.cursor), [F, ...e$1] = this.value.slice(this.cursor);
      return `${u}${e.inverse(F)}${e$1.join("")}`;
    }
    get cursor() {
      return this._cursor;
    }
    constructor(u) {
      super(u), this.on("finalize", () => {
        this.value || (this.value = u.defaultValue);
      });
    }
  };
  V = ce();
  le = u("❯", ">");
  L = u("■", "x");
  W = u("▲", "x");
  C = u("✔", "√");
  o = u("");
  d = u("");
  k = u("●", ">");
  P = u("○", " ");
  A = u("◻", "[•]");
  T = u("◼", "[+]");
  F = u("◻", "[ ]");
  `${e.gray(o)}  `;
  kCancel = Symbol.for("cancel");
});

// ../../node_modules/.pnpm/picocolors@1.1.1/node_modules/picocolors/picocolors.js
var require_picocolors = __commonJS((exports, module) => {
  var p = process || {};
  var argv2 = p.argv || [];
  var env2 = p.env || {};
  var isColorSupported2 = !(!!env2.NO_COLOR || argv2.includes("--no-color")) && (!!env2.FORCE_COLOR || argv2.includes("--color") || p.platform === "win32" || (p.stdout || {}).isTTY && env2.TERM !== "dumb" || !!env2.CI);
  var formatter = (open, close, replace = open) => (input) => {
    let string = "" + input, index = string.indexOf(close, open.length);
    return ~index ? open + replaceClose2(string, close, replace, index) + close : open + string + close;
  };
  var replaceClose2 = (string, close, replace, index) => {
    let result = "", cursor = 0;
    do {
      result += string.substring(cursor, index) + replace;
      cursor = index + close.length;
      index = string.indexOf(close, cursor);
    } while (~index);
    return result + string.substring(cursor);
  };
  var createColors2 = (enabled = isColorSupported2) => {
    let f3 = enabled ? formatter : () => String;
    return {
      isColorSupported: enabled,
      reset: f3("\x1B[0m", "\x1B[0m"),
      bold: f3("\x1B[1m", "\x1B[22m", "\x1B[22m\x1B[1m"),
      dim: f3("\x1B[2m", "\x1B[22m", "\x1B[22m\x1B[2m"),
      italic: f3("\x1B[3m", "\x1B[23m"),
      underline: f3("\x1B[4m", "\x1B[24m"),
      inverse: f3("\x1B[7m", "\x1B[27m"),
      hidden: f3("\x1B[8m", "\x1B[28m"),
      strikethrough: f3("\x1B[9m", "\x1B[29m"),
      black: f3("\x1B[30m", "\x1B[39m"),
      red: f3("\x1B[31m", "\x1B[39m"),
      green: f3("\x1B[32m", "\x1B[39m"),
      yellow: f3("\x1B[33m", "\x1B[39m"),
      blue: f3("\x1B[34m", "\x1B[39m"),
      magenta: f3("\x1B[35m", "\x1B[39m"),
      cyan: f3("\x1B[36m", "\x1B[39m"),
      white: f3("\x1B[37m", "\x1B[39m"),
      gray: f3("\x1B[90m", "\x1B[39m"),
      bgBlack: f3("\x1B[40m", "\x1B[49m"),
      bgRed: f3("\x1B[41m", "\x1B[49m"),
      bgGreen: f3("\x1B[42m", "\x1B[49m"),
      bgYellow: f3("\x1B[43m", "\x1B[49m"),
      bgBlue: f3("\x1B[44m", "\x1B[49m"),
      bgMagenta: f3("\x1B[45m", "\x1B[49m"),
      bgCyan: f3("\x1B[46m", "\x1B[49m"),
      bgWhite: f3("\x1B[47m", "\x1B[49m"),
      blackBright: f3("\x1B[90m", "\x1B[39m"),
      redBright: f3("\x1B[91m", "\x1B[39m"),
      greenBright: f3("\x1B[92m", "\x1B[39m"),
      yellowBright: f3("\x1B[93m", "\x1B[39m"),
      blueBright: f3("\x1B[94m", "\x1B[39m"),
      magentaBright: f3("\x1B[95m", "\x1B[39m"),
      cyanBright: f3("\x1B[96m", "\x1B[39m"),
      whiteBright: f3("\x1B[97m", "\x1B[39m"),
      bgBlackBright: f3("\x1B[100m", "\x1B[49m"),
      bgRedBright: f3("\x1B[101m", "\x1B[49m"),
      bgGreenBright: f3("\x1B[102m", "\x1B[49m"),
      bgYellowBright: f3("\x1B[103m", "\x1B[49m"),
      bgBlueBright: f3("\x1B[104m", "\x1B[49m"),
      bgMagentaBright: f3("\x1B[105m", "\x1B[49m"),
      bgCyanBright: f3("\x1B[106m", "\x1B[49m"),
      bgWhiteBright: f3("\x1B[107m", "\x1B[49m")
    };
  };
  module.exports = createColors2();
  module.exports.createColors = createColors2;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/nodes/identity.js
var require_identity = __commonJS((exports) => {
  var ALIAS = Symbol.for("yaml.alias");
  var DOC = Symbol.for("yaml.document");
  var MAP = Symbol.for("yaml.map");
  var PAIR = Symbol.for("yaml.pair");
  var SCALAR = Symbol.for("yaml.scalar");
  var SEQ = Symbol.for("yaml.seq");
  var NODE_TYPE = Symbol.for("yaml.node.type");
  var isAlias = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === ALIAS;
  var isDocument = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === DOC;
  var isMap = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === MAP;
  var isPair = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === PAIR;
  var isScalar = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SCALAR;
  var isSeq = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SEQ;
  function isCollection(node) {
    if (node && typeof node === "object")
      switch (node[NODE_TYPE]) {
        case MAP:
        case SEQ:
          return true;
      }
    return false;
  }
  function isNode(node) {
    if (node && typeof node === "object")
      switch (node[NODE_TYPE]) {
        case ALIAS:
        case MAP:
        case SCALAR:
        case SEQ:
          return true;
      }
    return false;
  }
  var hasAnchor = (node) => (isScalar(node) || isCollection(node)) && !!node.anchor;
  exports.ALIAS = ALIAS;
  exports.DOC = DOC;
  exports.MAP = MAP;
  exports.NODE_TYPE = NODE_TYPE;
  exports.PAIR = PAIR;
  exports.SCALAR = SCALAR;
  exports.SEQ = SEQ;
  exports.hasAnchor = hasAnchor;
  exports.isAlias = isAlias;
  exports.isCollection = isCollection;
  exports.isDocument = isDocument;
  exports.isMap = isMap;
  exports.isNode = isNode;
  exports.isPair = isPair;
  exports.isScalar = isScalar;
  exports.isSeq = isSeq;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/visit.js
var require_visit = __commonJS((exports) => {
  var identity = require_identity();
  var BREAK = Symbol("break visit");
  var SKIP = Symbol("skip children");
  var REMOVE = Symbol("remove node");
  function visit(node, visitor) {
    const visitor_ = initVisitor(visitor);
    if (identity.isDocument(node)) {
      const cd = visit_(null, node.contents, visitor_, Object.freeze([node]));
      if (cd === REMOVE)
        node.contents = null;
    } else
      visit_(null, node, visitor_, Object.freeze([]));
  }
  visit.BREAK = BREAK;
  visit.SKIP = SKIP;
  visit.REMOVE = REMOVE;
  function visit_(key, node, visitor, path) {
    const ctrl = callVisitor(key, node, visitor, path);
    if (identity.isNode(ctrl) || identity.isPair(ctrl)) {
      replaceNode(key, path, ctrl);
      return visit_(key, ctrl, visitor, path);
    }
    if (typeof ctrl !== "symbol") {
      if (identity.isCollection(node)) {
        path = Object.freeze(path.concat(node));
        for (let i2 = 0;i2 < node.items.length; ++i2) {
          const ci = visit_(i2, node.items[i2], visitor, path);
          if (typeof ci === "number")
            i2 = ci - 1;
          else if (ci === BREAK)
            return BREAK;
          else if (ci === REMOVE) {
            node.items.splice(i2, 1);
            i2 -= 1;
          }
        }
      } else if (identity.isPair(node)) {
        path = Object.freeze(path.concat(node));
        const ck = visit_("key", node.key, visitor, path);
        if (ck === BREAK)
          return BREAK;
        else if (ck === REMOVE)
          node.key = null;
        const cv = visit_("value", node.value, visitor, path);
        if (cv === BREAK)
          return BREAK;
        else if (cv === REMOVE)
          node.value = null;
      }
    }
    return ctrl;
  }
  async function visitAsync(node, visitor) {
    const visitor_ = initVisitor(visitor);
    if (identity.isDocument(node)) {
      const cd = await visitAsync_(null, node.contents, visitor_, Object.freeze([node]));
      if (cd === REMOVE)
        node.contents = null;
    } else
      await visitAsync_(null, node, visitor_, Object.freeze([]));
  }
  visitAsync.BREAK = BREAK;
  visitAsync.SKIP = SKIP;
  visitAsync.REMOVE = REMOVE;
  async function visitAsync_(key, node, visitor, path) {
    const ctrl = await callVisitor(key, node, visitor, path);
    if (identity.isNode(ctrl) || identity.isPair(ctrl)) {
      replaceNode(key, path, ctrl);
      return visitAsync_(key, ctrl, visitor, path);
    }
    if (typeof ctrl !== "symbol") {
      if (identity.isCollection(node)) {
        path = Object.freeze(path.concat(node));
        for (let i2 = 0;i2 < node.items.length; ++i2) {
          const ci = await visitAsync_(i2, node.items[i2], visitor, path);
          if (typeof ci === "number")
            i2 = ci - 1;
          else if (ci === BREAK)
            return BREAK;
          else if (ci === REMOVE) {
            node.items.splice(i2, 1);
            i2 -= 1;
          }
        }
      } else if (identity.isPair(node)) {
        path = Object.freeze(path.concat(node));
        const ck = await visitAsync_("key", node.key, visitor, path);
        if (ck === BREAK)
          return BREAK;
        else if (ck === REMOVE)
          node.key = null;
        const cv = await visitAsync_("value", node.value, visitor, path);
        if (cv === BREAK)
          return BREAK;
        else if (cv === REMOVE)
          node.value = null;
      }
    }
    return ctrl;
  }
  function initVisitor(visitor) {
    if (typeof visitor === "object" && (visitor.Collection || visitor.Node || visitor.Value)) {
      return Object.assign({
        Alias: visitor.Node,
        Map: visitor.Node,
        Scalar: visitor.Node,
        Seq: visitor.Node
      }, visitor.Value && {
        Map: visitor.Value,
        Scalar: visitor.Value,
        Seq: visitor.Value
      }, visitor.Collection && {
        Map: visitor.Collection,
        Seq: visitor.Collection
      }, visitor);
    }
    return visitor;
  }
  function callVisitor(key, node, visitor, path) {
    if (typeof visitor === "function")
      return visitor(key, node, path);
    if (identity.isMap(node))
      return visitor.Map?.(key, node, path);
    if (identity.isSeq(node))
      return visitor.Seq?.(key, node, path);
    if (identity.isPair(node))
      return visitor.Pair?.(key, node, path);
    if (identity.isScalar(node))
      return visitor.Scalar?.(key, node, path);
    if (identity.isAlias(node))
      return visitor.Alias?.(key, node, path);
    return;
  }
  function replaceNode(key, path, node) {
    const parent = path[path.length - 1];
    if (identity.isCollection(parent)) {
      parent.items[key] = node;
    } else if (identity.isPair(parent)) {
      if (key === "key")
        parent.key = node;
      else
        parent.value = node;
    } else if (identity.isDocument(parent)) {
      parent.contents = node;
    } else {
      const pt = identity.isAlias(parent) ? "alias" : "scalar";
      throw new Error(`Cannot replace node with ${pt} parent`);
    }
  }
  exports.visit = visit;
  exports.visitAsync = visitAsync;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/doc/directives.js
var require_directives = __commonJS((exports) => {
  var identity = require_identity();
  var visit = require_visit();
  var escapeChars = {
    "!": "%21",
    ",": "%2C",
    "[": "%5B",
    "]": "%5D",
    "{": "%7B",
    "}": "%7D"
  };
  var escapeTagName = (tn) => tn.replace(/[!,[\]{}]/g, (ch) => escapeChars[ch]);

  class Directives {
    constructor(yaml, tags) {
      this.docStart = null;
      this.docEnd = false;
      this.yaml = Object.assign({}, Directives.defaultYaml, yaml);
      this.tags = Object.assign({}, Directives.defaultTags, tags);
    }
    clone() {
      const copy = new Directives(this.yaml, this.tags);
      copy.docStart = this.docStart;
      return copy;
    }
    atDocument() {
      const res = new Directives(this.yaml, this.tags);
      switch (this.yaml.version) {
        case "1.1":
          this.atNextDocument = true;
          break;
        case "1.2":
          this.atNextDocument = false;
          this.yaml = {
            explicit: Directives.defaultYaml.explicit,
            version: "1.2"
          };
          this.tags = Object.assign({}, Directives.defaultTags);
          break;
      }
      return res;
    }
    add(line, onError) {
      if (this.atNextDocument) {
        this.yaml = { explicit: Directives.defaultYaml.explicit, version: "1.1" };
        this.tags = Object.assign({}, Directives.defaultTags);
        this.atNextDocument = false;
      }
      const parts = line.trim().split(/[ \t]+/);
      const name = parts.shift();
      switch (name) {
        case "%TAG": {
          if (parts.length !== 2) {
            onError(0, "%TAG directive should contain exactly two parts");
            if (parts.length < 2)
              return false;
          }
          const [handle, prefix] = parts;
          this.tags[handle] = prefix;
          return true;
        }
        case "%YAML": {
          this.yaml.explicit = true;
          if (parts.length !== 1) {
            onError(0, "%YAML directive should contain exactly one part");
            return false;
          }
          const [version] = parts;
          if (version === "1.1" || version === "1.2") {
            this.yaml.version = version;
            return true;
          } else {
            const isValid = /^\d+\.\d+$/.test(version);
            onError(6, `Unsupported YAML version ${version}`, isValid);
            return false;
          }
        }
        default:
          onError(0, `Unknown directive ${name}`, true);
          return false;
      }
    }
    tagName(source, onError) {
      if (source === "!")
        return "!";
      if (source[0] !== "!") {
        onError(`Not a valid tag: ${source}`);
        return null;
      }
      if (source[1] === "<") {
        const verbatim = source.slice(2, -1);
        if (verbatim === "!" || verbatim === "!!") {
          onError(`Verbatim tags aren't resolved, so ${source} is invalid.`);
          return null;
        }
        if (source[source.length - 1] !== ">")
          onError("Verbatim tags must end with a >");
        return verbatim;
      }
      const [, handle, suffix] = source.match(/^(.*!)([^!]*)$/s);
      if (!suffix)
        onError(`The ${source} tag has no suffix`);
      const prefix = this.tags[handle];
      if (prefix) {
        try {
          return prefix + decodeURIComponent(suffix);
        } catch (error) {
          onError(String(error));
          return null;
        }
      }
      if (handle === "!")
        return source;
      onError(`Could not resolve tag: ${source}`);
      return null;
    }
    tagString(tag) {
      for (const [handle, prefix] of Object.entries(this.tags)) {
        if (tag.startsWith(prefix))
          return handle + escapeTagName(tag.substring(prefix.length));
      }
      return tag[0] === "!" ? tag : `!<${tag}>`;
    }
    toString(doc) {
      const lines = this.yaml.explicit ? [`%YAML ${this.yaml.version || "1.2"}`] : [];
      const tagEntries = Object.entries(this.tags);
      let tagNames;
      if (doc && tagEntries.length > 0 && identity.isNode(doc.contents)) {
        const tags = {};
        visit.visit(doc.contents, (_key, node) => {
          if (identity.isNode(node) && node.tag)
            tags[node.tag] = true;
        });
        tagNames = Object.keys(tags);
      } else
        tagNames = [];
      for (const [handle, prefix] of tagEntries) {
        if (handle === "!!" && prefix === "tag:yaml.org,2002:")
          continue;
        if (!doc || tagNames.some((tn) => tn.startsWith(prefix)))
          lines.push(`%TAG ${handle} ${prefix}`);
      }
      return lines.join(`
`);
    }
  }
  Directives.defaultYaml = { explicit: false, version: "1.2" };
  Directives.defaultTags = { "!!": "tag:yaml.org,2002:" };
  exports.Directives = Directives;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/doc/anchors.js
var require_anchors = __commonJS((exports) => {
  var identity = require_identity();
  var visit = require_visit();
  function anchorIsValid(anchor) {
    if (/[\x00-\x19\s,[\]{}]/.test(anchor)) {
      const sa = JSON.stringify(anchor);
      const msg = `Anchor must not contain whitespace or control characters: ${sa}`;
      throw new Error(msg);
    }
    return true;
  }
  function anchorNames(root) {
    const anchors = new Set;
    visit.visit(root, {
      Value(_key, node) {
        if (node.anchor)
          anchors.add(node.anchor);
      }
    });
    return anchors;
  }
  function findNewAnchor(prefix, exclude) {
    for (let i2 = 1;; ++i2) {
      const name = `${prefix}${i2}`;
      if (!exclude.has(name))
        return name;
    }
  }
  function createNodeAnchors(doc, prefix) {
    const aliasObjects = [];
    const sourceObjects = new Map;
    let prevAnchors = null;
    return {
      onAnchor: (source) => {
        aliasObjects.push(source);
        prevAnchors ?? (prevAnchors = anchorNames(doc));
        const anchor = findNewAnchor(prefix, prevAnchors);
        prevAnchors.add(anchor);
        return anchor;
      },
      setAnchors: () => {
        for (const source of aliasObjects) {
          const ref = sourceObjects.get(source);
          if (typeof ref === "object" && ref.anchor && (identity.isScalar(ref.node) || identity.isCollection(ref.node))) {
            ref.node.anchor = ref.anchor;
          } else {
            const error = new Error("Failed to resolve repeated object (this should not happen)");
            error.source = source;
            throw error;
          }
        }
      },
      sourceObjects
    };
  }
  exports.anchorIsValid = anchorIsValid;
  exports.anchorNames = anchorNames;
  exports.createNodeAnchors = createNodeAnchors;
  exports.findNewAnchor = findNewAnchor;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/doc/applyReviver.js
var require_applyReviver = __commonJS((exports) => {
  function applyReviver(reviver, obj, key, val) {
    if (val && typeof val === "object") {
      if (Array.isArray(val)) {
        for (let i2 = 0, len = val.length;i2 < len; ++i2) {
          const v0 = val[i2];
          const v1 = applyReviver(reviver, val, String(i2), v0);
          if (v1 === undefined)
            delete val[i2];
          else if (v1 !== v0)
            val[i2] = v1;
        }
      } else if (val instanceof Map) {
        for (const k2 of Array.from(val.keys())) {
          const v0 = val.get(k2);
          const v1 = applyReviver(reviver, val, k2, v0);
          if (v1 === undefined)
            val.delete(k2);
          else if (v1 !== v0)
            val.set(k2, v1);
        }
      } else if (val instanceof Set) {
        for (const v0 of Array.from(val)) {
          const v1 = applyReviver(reviver, val, v0, v0);
          if (v1 === undefined)
            val.delete(v0);
          else if (v1 !== v0) {
            val.delete(v0);
            val.add(v1);
          }
        }
      } else {
        for (const [k2, v0] of Object.entries(val)) {
          const v1 = applyReviver(reviver, val, k2, v0);
          if (v1 === undefined)
            delete val[k2];
          else if (v1 !== v0)
            val[k2] = v1;
        }
      }
    }
    return reviver.call(obj, key, val);
  }
  exports.applyReviver = applyReviver;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/nodes/toJS.js
var require_toJS = __commonJS((exports) => {
  var identity = require_identity();
  function toJS(value, arg, ctx) {
    if (Array.isArray(value))
      return value.map((v2, i2) => toJS(v2, String(i2), ctx));
    if (value && typeof value.toJSON === "function") {
      if (!ctx || !identity.hasAnchor(value))
        return value.toJSON(arg, ctx);
      const data = { aliasCount: 0, count: 1, res: undefined };
      ctx.anchors.set(value, data);
      ctx.onCreate = (res2) => {
        data.res = res2;
        delete ctx.onCreate;
      };
      const res = value.toJSON(arg, ctx);
      if (ctx.onCreate)
        ctx.onCreate(res);
      return res;
    }
    if (typeof value === "bigint" && !ctx?.keep)
      return Number(value);
    return value;
  }
  exports.toJS = toJS;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/nodes/Node.js
var require_Node = __commonJS((exports) => {
  var applyReviver = require_applyReviver();
  var identity = require_identity();
  var toJS = require_toJS();

  class NodeBase {
    constructor(type) {
      Object.defineProperty(this, identity.NODE_TYPE, { value: type });
    }
    clone() {
      const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
      if (this.range)
        copy.range = this.range.slice();
      return copy;
    }
    toJS(doc, { mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
      if (!identity.isDocument(doc))
        throw new TypeError("A document argument is required");
      const ctx = {
        anchors: new Map,
        doc,
        keep: true,
        mapAsMap: mapAsMap === true,
        mapKeyWarned: false,
        maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
      };
      const res = toJS.toJS(this, "", ctx);
      if (typeof onAnchor === "function")
        for (const { count, res: res2 } of ctx.anchors.values())
          onAnchor(res2, count);
      return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
    }
  }
  exports.NodeBase = NodeBase;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/nodes/Alias.js
var require_Alias = __commonJS((exports) => {
  var anchors = require_anchors();
  var visit = require_visit();
  var identity = require_identity();
  var Node = require_Node();
  var toJS = require_toJS();

  class Alias extends Node.NodeBase {
    constructor(source) {
      super(identity.ALIAS);
      this.source = source;
      Object.defineProperty(this, "tag", {
        set() {
          throw new Error("Alias nodes cannot have tags");
        }
      });
    }
    resolve(doc, ctx) {
      let nodes;
      if (ctx?.aliasResolveCache) {
        nodes = ctx.aliasResolveCache;
      } else {
        nodes = [];
        visit.visit(doc, {
          Node: (_key, node) => {
            if (identity.isAlias(node) || identity.hasAnchor(node))
              nodes.push(node);
          }
        });
        if (ctx)
          ctx.aliasResolveCache = nodes;
      }
      let found = undefined;
      for (const node of nodes) {
        if (node === this)
          break;
        if (node.anchor === this.source)
          found = node;
      }
      return found;
    }
    toJSON(_arg, ctx) {
      if (!ctx)
        return { source: this.source };
      const { anchors: anchors2, doc, maxAliasCount } = ctx;
      const source = this.resolve(doc, ctx);
      if (!source) {
        const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
        throw new ReferenceError(msg);
      }
      let data = anchors2.get(source);
      if (!data) {
        toJS.toJS(source, null, ctx);
        data = anchors2.get(source);
      }
      if (data?.res === undefined) {
        const msg = "This should not happen: Alias anchor was not resolved?";
        throw new ReferenceError(msg);
      }
      if (maxAliasCount >= 0) {
        data.count += 1;
        if (data.aliasCount === 0)
          data.aliasCount = getAliasCount(doc, source, anchors2);
        if (data.count * data.aliasCount > maxAliasCount) {
          const msg = "Excessive alias count indicates a resource exhaustion attack";
          throw new ReferenceError(msg);
        }
      }
      return data.res;
    }
    toString(ctx, _onComment, _onChompKeep) {
      const src2 = `*${this.source}`;
      if (ctx) {
        anchors.anchorIsValid(this.source);
        if (ctx.options.verifyAliasOrder && !ctx.anchors.has(this.source)) {
          const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
          throw new Error(msg);
        }
        if (ctx.implicitKey)
          return `${src2} `;
      }
      return src2;
    }
  }
  function getAliasCount(doc, node, anchors2) {
    if (identity.isAlias(node)) {
      const source = node.resolve(doc);
      const anchor = anchors2 && source && anchors2.get(source);
      return anchor ? anchor.count * anchor.aliasCount : 0;
    } else if (identity.isCollection(node)) {
      let count = 0;
      for (const item of node.items) {
        const c3 = getAliasCount(doc, item, anchors2);
        if (c3 > count)
          count = c3;
      }
      return count;
    } else if (identity.isPair(node)) {
      const kc = getAliasCount(doc, node.key, anchors2);
      const vc = getAliasCount(doc, node.value, anchors2);
      return Math.max(kc, vc);
    }
    return 1;
  }
  exports.Alias = Alias;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/nodes/Scalar.js
var require_Scalar = __commonJS((exports) => {
  var identity = require_identity();
  var Node = require_Node();
  var toJS = require_toJS();
  var isScalarValue = (value) => !value || typeof value !== "function" && typeof value !== "object";

  class Scalar extends Node.NodeBase {
    constructor(value) {
      super(identity.SCALAR);
      this.value = value;
    }
    toJSON(arg, ctx) {
      return ctx?.keep ? this.value : toJS.toJS(this.value, arg, ctx);
    }
    toString() {
      return String(this.value);
    }
  }
  Scalar.BLOCK_FOLDED = "BLOCK_FOLDED";
  Scalar.BLOCK_LITERAL = "BLOCK_LITERAL";
  Scalar.PLAIN = "PLAIN";
  Scalar.QUOTE_DOUBLE = "QUOTE_DOUBLE";
  Scalar.QUOTE_SINGLE = "QUOTE_SINGLE";
  exports.Scalar = Scalar;
  exports.isScalarValue = isScalarValue;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/doc/createNode.js
var require_createNode = __commonJS((exports) => {
  var Alias = require_Alias();
  var identity = require_identity();
  var Scalar = require_Scalar();
  var defaultTagPrefix = "tag:yaml.org,2002:";
  function findTagObject(value, tagName, tags) {
    if (tagName) {
      const match = tags.filter((t2) => t2.tag === tagName);
      const tagObj = match.find((t2) => !t2.format) ?? match[0];
      if (!tagObj)
        throw new Error(`Tag ${tagName} not found`);
      return tagObj;
    }
    return tags.find((t2) => t2.identify?.(value) && !t2.format);
  }
  function createNode(value, tagName, ctx) {
    if (identity.isDocument(value))
      value = value.contents;
    if (identity.isNode(value))
      return value;
    if (identity.isPair(value)) {
      const map = ctx.schema[identity.MAP].createNode?.(ctx.schema, null, ctx);
      map.items.push(value);
      return map;
    }
    if (value instanceof String || value instanceof Number || value instanceof Boolean || typeof BigInt !== "undefined" && value instanceof BigInt) {
      value = value.valueOf();
    }
    const { aliasDuplicateObjects, onAnchor, onTagObj, schema, sourceObjects } = ctx;
    let ref = undefined;
    if (aliasDuplicateObjects && value && typeof value === "object") {
      ref = sourceObjects.get(value);
      if (ref) {
        ref.anchor ?? (ref.anchor = onAnchor(value));
        return new Alias.Alias(ref.anchor);
      } else {
        ref = { anchor: null, node: null };
        sourceObjects.set(value, ref);
      }
    }
    if (tagName?.startsWith("!!"))
      tagName = defaultTagPrefix + tagName.slice(2);
    let tagObj = findTagObject(value, tagName, schema.tags);
    if (!tagObj) {
      if (value && typeof value.toJSON === "function") {
        value = value.toJSON();
      }
      if (!value || typeof value !== "object") {
        const node2 = new Scalar.Scalar(value);
        if (ref)
          ref.node = node2;
        return node2;
      }
      tagObj = value instanceof Map ? schema[identity.MAP] : (Symbol.iterator in Object(value)) ? schema[identity.SEQ] : schema[identity.MAP];
    }
    if (onTagObj) {
      onTagObj(tagObj);
      delete ctx.onTagObj;
    }
    const node = tagObj?.createNode ? tagObj.createNode(ctx.schema, value, ctx) : typeof tagObj?.nodeClass?.from === "function" ? tagObj.nodeClass.from(ctx.schema, value, ctx) : new Scalar.Scalar(value);
    if (tagName)
      node.tag = tagName;
    else if (!tagObj.default)
      node.tag = tagObj.tag;
    if (ref)
      ref.node = node;
    return node;
  }
  exports.createNode = createNode;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/nodes/Collection.js
var require_Collection = __commonJS((exports) => {
  var createNode = require_createNode();
  var identity = require_identity();
  var Node = require_Node();
  function collectionFromPath(schema, path, value) {
    let v2 = value;
    for (let i2 = path.length - 1;i2 >= 0; --i2) {
      const k2 = path[i2];
      if (typeof k2 === "number" && Number.isInteger(k2) && k2 >= 0) {
        const a2 = [];
        a2[k2] = v2;
        v2 = a2;
      } else {
        v2 = new Map([[k2, v2]]);
      }
    }
    return createNode.createNode(v2, undefined, {
      aliasDuplicateObjects: false,
      keepUndefined: false,
      onAnchor: () => {
        throw new Error("This should not happen, please report a bug.");
      },
      schema,
      sourceObjects: new Map
    });
  }
  var isEmptyPath = (path) => path == null || typeof path === "object" && !!path[Symbol.iterator]().next().done;

  class Collection extends Node.NodeBase {
    constructor(type, schema) {
      super(type);
      Object.defineProperty(this, "schema", {
        value: schema,
        configurable: true,
        enumerable: false,
        writable: true
      });
    }
    clone(schema) {
      const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
      if (schema)
        copy.schema = schema;
      copy.items = copy.items.map((it) => identity.isNode(it) || identity.isPair(it) ? it.clone(schema) : it);
      if (this.range)
        copy.range = this.range.slice();
      return copy;
    }
    addIn(path, value) {
      if (isEmptyPath(path))
        this.add(value);
      else {
        const [key, ...rest] = path;
        const node = this.get(key, true);
        if (identity.isCollection(node))
          node.addIn(rest, value);
        else if (node === undefined && this.schema)
          this.set(key, collectionFromPath(this.schema, rest, value));
        else
          throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
      }
    }
    deleteIn(path) {
      const [key, ...rest] = path;
      if (rest.length === 0)
        return this.delete(key);
      const node = this.get(key, true);
      if (identity.isCollection(node))
        return node.deleteIn(rest);
      else
        throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
    }
    getIn(path, keepScalar) {
      const [key, ...rest] = path;
      const node = this.get(key, true);
      if (rest.length === 0)
        return !keepScalar && identity.isScalar(node) ? node.value : node;
      else
        return identity.isCollection(node) ? node.getIn(rest, keepScalar) : undefined;
    }
    hasAllNullValues(allowScalar) {
      return this.items.every((node) => {
        if (!identity.isPair(node))
          return false;
        const n2 = node.value;
        return n2 == null || allowScalar && identity.isScalar(n2) && n2.value == null && !n2.commentBefore && !n2.comment && !n2.tag;
      });
    }
    hasIn(path) {
      const [key, ...rest] = path;
      if (rest.length === 0)
        return this.has(key);
      const node = this.get(key, true);
      return identity.isCollection(node) ? node.hasIn(rest) : false;
    }
    setIn(path, value) {
      const [key, ...rest] = path;
      if (rest.length === 0) {
        this.set(key, value);
      } else {
        const node = this.get(key, true);
        if (identity.isCollection(node))
          node.setIn(rest, value);
        else if (node === undefined && this.schema)
          this.set(key, collectionFromPath(this.schema, rest, value));
        else
          throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
      }
    }
  }
  exports.Collection = Collection;
  exports.collectionFromPath = collectionFromPath;
  exports.isEmptyPath = isEmptyPath;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/stringify/stringifyComment.js
var require_stringifyComment = __commonJS((exports) => {
  var stringifyComment = (str) => str.replace(/^(?!$)(?: $)?/gm, "#");
  function indentComment(comment, indent) {
    if (/^\n+$/.test(comment))
      return comment.substring(1);
    return indent ? comment.replace(/^(?! *$)/gm, indent) : comment;
  }
  var lineComment = (str, indent, comment) => str.endsWith(`
`) ? indentComment(comment, indent) : comment.includes(`
`) ? `
` + indentComment(comment, indent) : (str.endsWith(" ") ? "" : " ") + comment;
  exports.indentComment = indentComment;
  exports.lineComment = lineComment;
  exports.stringifyComment = stringifyComment;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/stringify/foldFlowLines.js
var require_foldFlowLines = __commonJS((exports) => {
  var FOLD_FLOW = "flow";
  var FOLD_BLOCK = "block";
  var FOLD_QUOTED = "quoted";
  function foldFlowLines(text, indent, mode = "flow", { indentAtStart, lineWidth = 80, minContentWidth = 20, onFold, onOverflow } = {}) {
    if (!lineWidth || lineWidth < 0)
      return text;
    if (lineWidth < minContentWidth)
      minContentWidth = 0;
    const endStep = Math.max(1 + minContentWidth, 1 + lineWidth - indent.length);
    if (text.length <= endStep)
      return text;
    const folds = [];
    const escapedFolds = {};
    let end = lineWidth - indent.length;
    if (typeof indentAtStart === "number") {
      if (indentAtStart > lineWidth - Math.max(2, minContentWidth))
        folds.push(0);
      else
        end = lineWidth - indentAtStart;
    }
    let split = undefined;
    let prev = undefined;
    let overflow = false;
    let i2 = -1;
    let escStart = -1;
    let escEnd = -1;
    if (mode === FOLD_BLOCK) {
      i2 = consumeMoreIndentedLines(text, i2, indent.length);
      if (i2 !== -1)
        end = i2 + endStep;
    }
    for (let ch;ch = text[i2 += 1]; ) {
      if (mode === FOLD_QUOTED && ch === "\\") {
        escStart = i2;
        switch (text[i2 + 1]) {
          case "x":
            i2 += 3;
            break;
          case "u":
            i2 += 5;
            break;
          case "U":
            i2 += 9;
            break;
          default:
            i2 += 1;
        }
        escEnd = i2;
      }
      if (ch === `
`) {
        if (mode === FOLD_BLOCK)
          i2 = consumeMoreIndentedLines(text, i2, indent.length);
        end = i2 + indent.length + endStep;
        split = undefined;
      } else {
        if (ch === " " && prev && prev !== " " && prev !== `
` && prev !== "\t") {
          const next = text[i2 + 1];
          if (next && next !== " " && next !== `
` && next !== "\t")
            split = i2;
        }
        if (i2 >= end) {
          if (split) {
            folds.push(split);
            end = split + endStep;
            split = undefined;
          } else if (mode === FOLD_QUOTED) {
            while (prev === " " || prev === "\t") {
              prev = ch;
              ch = text[i2 += 1];
              overflow = true;
            }
            const j = i2 > escEnd + 1 ? i2 - 2 : escStart - 1;
            if (escapedFolds[j])
              return text;
            folds.push(j);
            escapedFolds[j] = true;
            end = j + endStep;
            split = undefined;
          } else {
            overflow = true;
          }
        }
      }
      prev = ch;
    }
    if (overflow && onOverflow)
      onOverflow();
    if (folds.length === 0)
      return text;
    if (onFold)
      onFold();
    let res = text.slice(0, folds[0]);
    for (let i3 = 0;i3 < folds.length; ++i3) {
      const fold = folds[i3];
      const end2 = folds[i3 + 1] || text.length;
      if (fold === 0)
        res = `
${indent}${text.slice(0, end2)}`;
      else {
        if (mode === FOLD_QUOTED && escapedFolds[fold])
          res += `${text[fold]}\\`;
        res += `
${indent}${text.slice(fold + 1, end2)}`;
      }
    }
    return res;
  }
  function consumeMoreIndentedLines(text, i2, indent) {
    let end = i2;
    let start = i2 + 1;
    let ch = text[start];
    while (ch === " " || ch === "\t") {
      if (i2 < start + indent) {
        ch = text[++i2];
      } else {
        do {
          ch = text[++i2];
        } while (ch && ch !== `
`);
        end = i2;
        start = i2 + 1;
        ch = text[start];
      }
    }
    return end;
  }
  exports.FOLD_BLOCK = FOLD_BLOCK;
  exports.FOLD_FLOW = FOLD_FLOW;
  exports.FOLD_QUOTED = FOLD_QUOTED;
  exports.foldFlowLines = foldFlowLines;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/stringify/stringifyString.js
var require_stringifyString = __commonJS((exports) => {
  var Scalar = require_Scalar();
  var foldFlowLines = require_foldFlowLines();
  var getFoldOptions = (ctx, isBlock) => ({
    indentAtStart: isBlock ? ctx.indent.length : ctx.indentAtStart,
    lineWidth: ctx.options.lineWidth,
    minContentWidth: ctx.options.minContentWidth
  });
  var containsDocumentMarker = (str) => /^(%|---|\.\.\.)/m.test(str);
  function lineLengthOverLimit(str, lineWidth, indentLength) {
    if (!lineWidth || lineWidth < 0)
      return false;
    const limit = lineWidth - indentLength;
    const strLen = str.length;
    if (strLen <= limit)
      return false;
    for (let i2 = 0, start = 0;i2 < strLen; ++i2) {
      if (str[i2] === `
`) {
        if (i2 - start > limit)
          return true;
        start = i2 + 1;
        if (strLen - start <= limit)
          return false;
      }
    }
    return true;
  }
  function doubleQuotedString(value, ctx) {
    const json = JSON.stringify(value);
    if (ctx.options.doubleQuotedAsJSON)
      return json;
    const { implicitKey } = ctx;
    const minMultiLineLength = ctx.options.doubleQuotedMinMultiLineLength;
    const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
    let str = "";
    let start = 0;
    for (let i2 = 0, ch = json[i2];ch; ch = json[++i2]) {
      if (ch === " " && json[i2 + 1] === "\\" && json[i2 + 2] === "n") {
        str += json.slice(start, i2) + "\\ ";
        i2 += 1;
        start = i2;
        ch = "\\";
      }
      if (ch === "\\")
        switch (json[i2 + 1]) {
          case "u":
            {
              str += json.slice(start, i2);
              const code = json.substr(i2 + 2, 4);
              switch (code) {
                case "0000":
                  str += "\\0";
                  break;
                case "0007":
                  str += "\\a";
                  break;
                case "000b":
                  str += "\\v";
                  break;
                case "001b":
                  str += "\\e";
                  break;
                case "0085":
                  str += "\\N";
                  break;
                case "00a0":
                  str += "\\_";
                  break;
                case "2028":
                  str += "\\L";
                  break;
                case "2029":
                  str += "\\P";
                  break;
                default:
                  if (code.substr(0, 2) === "00")
                    str += "\\x" + code.substr(2);
                  else
                    str += json.substr(i2, 6);
              }
              i2 += 5;
              start = i2 + 1;
            }
            break;
          case "n":
            if (implicitKey || json[i2 + 2] === '"' || json.length < minMultiLineLength) {
              i2 += 1;
            } else {
              str += json.slice(start, i2) + `

`;
              while (json[i2 + 2] === "\\" && json[i2 + 3] === "n" && json[i2 + 4] !== '"') {
                str += `
`;
                i2 += 2;
              }
              str += indent;
              if (json[i2 + 2] === " ")
                str += "\\";
              i2 += 1;
              start = i2 + 1;
            }
            break;
          default:
            i2 += 1;
        }
    }
    str = start ? str + json.slice(start) : json;
    return implicitKey ? str : foldFlowLines.foldFlowLines(str, indent, foldFlowLines.FOLD_QUOTED, getFoldOptions(ctx, false));
  }
  function singleQuotedString(value, ctx) {
    if (ctx.options.singleQuote === false || ctx.implicitKey && value.includes(`
`) || /[ \t]\n|\n[ \t]/.test(value))
      return doubleQuotedString(value, ctx);
    const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
    const res = "'" + value.replace(/'/g, "''").replace(/\n+/g, `$&
${indent}`) + "'";
    return ctx.implicitKey ? res : foldFlowLines.foldFlowLines(res, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
  }
  function quotedString(value, ctx) {
    const { singleQuote } = ctx.options;
    let qs;
    if (singleQuote === false)
      qs = doubleQuotedString;
    else {
      const hasDouble = value.includes('"');
      const hasSingle = value.includes("'");
      if (hasDouble && !hasSingle)
        qs = singleQuotedString;
      else if (hasSingle && !hasDouble)
        qs = doubleQuotedString;
      else
        qs = singleQuote ? singleQuotedString : doubleQuotedString;
    }
    return qs(value, ctx);
  }
  var blockEndNewlines;
  try {
    blockEndNewlines = new RegExp(`(^|(?<!
))
+(?!
|$)`, "g");
  } catch {
    blockEndNewlines = /\n+(?!\n|$)/g;
  }
  function blockString({ comment, type, value }, ctx, onComment, onChompKeep) {
    const { blockQuote, commentString, lineWidth } = ctx.options;
    if (!blockQuote || /\n[\t ]+$/.test(value)) {
      return quotedString(value, ctx);
    }
    const indent = ctx.indent || (ctx.forceBlockIndent || containsDocumentMarker(value) ? "  " : "");
    const literal = blockQuote === "literal" ? true : blockQuote === "folded" || type === Scalar.Scalar.BLOCK_FOLDED ? false : type === Scalar.Scalar.BLOCK_LITERAL ? true : !lineLengthOverLimit(value, lineWidth, indent.length);
    if (!value)
      return literal ? `|
` : `>
`;
    let chomp;
    let endStart;
    for (endStart = value.length;endStart > 0; --endStart) {
      const ch = value[endStart - 1];
      if (ch !== `
` && ch !== "\t" && ch !== " ")
        break;
    }
    let end = value.substring(endStart);
    const endNlPos = end.indexOf(`
`);
    if (endNlPos === -1) {
      chomp = "-";
    } else if (value === end || endNlPos !== end.length - 1) {
      chomp = "+";
      if (onChompKeep)
        onChompKeep();
    } else {
      chomp = "";
    }
    if (end) {
      value = value.slice(0, -end.length);
      if (end[end.length - 1] === `
`)
        end = end.slice(0, -1);
      end = end.replace(blockEndNewlines, `$&${indent}`);
    }
    let startWithSpace = false;
    let startEnd;
    let startNlPos = -1;
    for (startEnd = 0;startEnd < value.length; ++startEnd) {
      const ch = value[startEnd];
      if (ch === " ")
        startWithSpace = true;
      else if (ch === `
`)
        startNlPos = startEnd;
      else
        break;
    }
    let start = value.substring(0, startNlPos < startEnd ? startNlPos + 1 : startEnd);
    if (start) {
      value = value.substring(start.length);
      start = start.replace(/\n+/g, `$&${indent}`);
    }
    const indentSize = indent ? "2" : "1";
    let header = (startWithSpace ? indentSize : "") + chomp;
    if (comment) {
      header += " " + commentString(comment.replace(/ ?[\r\n]+/g, " "));
      if (onComment)
        onComment();
    }
    if (!literal) {
      const foldedValue = value.replace(/\n+/g, `
$&`).replace(/(?:^|\n)([\t ].*)(?:([\n\t ]*)\n(?![\n\t ]))?/g, "$1$2").replace(/\n+/g, `$&${indent}`);
      let literalFallback = false;
      const foldOptions = getFoldOptions(ctx, true);
      if (blockQuote !== "folded" && type !== Scalar.Scalar.BLOCK_FOLDED) {
        foldOptions.onOverflow = () => {
          literalFallback = true;
        };
      }
      const body = foldFlowLines.foldFlowLines(`${start}${foldedValue}${end}`, indent, foldFlowLines.FOLD_BLOCK, foldOptions);
      if (!literalFallback)
        return `>${header}
${indent}${body}`;
    }
    value = value.replace(/\n+/g, `$&${indent}`);
    return `|${header}
${indent}${start}${value}${end}`;
  }
  function plainString(item, ctx, onComment, onChompKeep) {
    const { type, value } = item;
    const { actualString, implicitKey, indent, indentStep, inFlow } = ctx;
    if (implicitKey && value.includes(`
`) || inFlow && /[[\]{},]/.test(value)) {
      return quotedString(value, ctx);
    }
    if (/^[\n\t ,[\]{}#&*!|>'"%@`]|^[?-]$|^[?-][ \t]|[\n:][ \t]|[ \t]\n|[\n\t ]#|[\n\t :]$/.test(value)) {
      return implicitKey || inFlow || !value.includes(`
`) ? quotedString(value, ctx) : blockString(item, ctx, onComment, onChompKeep);
    }
    if (!implicitKey && !inFlow && type !== Scalar.Scalar.PLAIN && value.includes(`
`)) {
      return blockString(item, ctx, onComment, onChompKeep);
    }
    if (containsDocumentMarker(value)) {
      if (indent === "") {
        ctx.forceBlockIndent = true;
        return blockString(item, ctx, onComment, onChompKeep);
      } else if (implicitKey && indent === indentStep) {
        return quotedString(value, ctx);
      }
    }
    const str = value.replace(/\n+/g, `$&
${indent}`);
    if (actualString) {
      const test = (tag) => tag.default && tag.tag !== "tag:yaml.org,2002:str" && tag.test?.test(str);
      const { compat, tags } = ctx.doc.schema;
      if (tags.some(test) || compat?.some(test))
        return quotedString(value, ctx);
    }
    return implicitKey ? str : foldFlowLines.foldFlowLines(str, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
  }
  function stringifyString(item, ctx, onComment, onChompKeep) {
    const { implicitKey, inFlow } = ctx;
    const ss = typeof item.value === "string" ? item : Object.assign({}, item, { value: String(item.value) });
    let { type } = item;
    if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
      if (/[\x00-\x08\x0b-\x1f\x7f-\x9f\u{D800}-\u{DFFF}]/u.test(ss.value))
        type = Scalar.Scalar.QUOTE_DOUBLE;
    }
    const _stringify = (_type) => {
      switch (_type) {
        case Scalar.Scalar.BLOCK_FOLDED:
        case Scalar.Scalar.BLOCK_LITERAL:
          return implicitKey || inFlow ? quotedString(ss.value, ctx) : blockString(ss, ctx, onComment, onChompKeep);
        case Scalar.Scalar.QUOTE_DOUBLE:
          return doubleQuotedString(ss.value, ctx);
        case Scalar.Scalar.QUOTE_SINGLE:
          return singleQuotedString(ss.value, ctx);
        case Scalar.Scalar.PLAIN:
          return plainString(ss, ctx, onComment, onChompKeep);
        default:
          return null;
      }
    };
    let res = _stringify(type);
    if (res === null) {
      const { defaultKeyType, defaultStringType } = ctx.options;
      const t2 = implicitKey && defaultKeyType || defaultStringType;
      res = _stringify(t2);
      if (res === null)
        throw new Error(`Unsupported default string type ${t2}`);
    }
    return res;
  }
  exports.stringifyString = stringifyString;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/stringify/stringify.js
var require_stringify = __commonJS((exports) => {
  var anchors = require_anchors();
  var identity = require_identity();
  var stringifyComment = require_stringifyComment();
  var stringifyString = require_stringifyString();
  function createStringifyContext(doc, options) {
    const opt = Object.assign({
      blockQuote: true,
      commentString: stringifyComment.stringifyComment,
      defaultKeyType: null,
      defaultStringType: "PLAIN",
      directives: null,
      doubleQuotedAsJSON: false,
      doubleQuotedMinMultiLineLength: 40,
      falseStr: "false",
      flowCollectionPadding: true,
      indentSeq: true,
      lineWidth: 80,
      minContentWidth: 20,
      nullStr: "null",
      simpleKeys: false,
      singleQuote: null,
      trailingComma: false,
      trueStr: "true",
      verifyAliasOrder: true
    }, doc.schema.toStringOptions, options);
    let inFlow;
    switch (opt.collectionStyle) {
      case "block":
        inFlow = false;
        break;
      case "flow":
        inFlow = true;
        break;
      default:
        inFlow = null;
    }
    return {
      anchors: new Set,
      doc,
      flowCollectionPadding: opt.flowCollectionPadding ? " " : "",
      indent: "",
      indentStep: typeof opt.indent === "number" ? " ".repeat(opt.indent) : "  ",
      inFlow,
      options: opt
    };
  }
  function getTagObject(tags, item) {
    if (item.tag) {
      const match = tags.filter((t2) => t2.tag === item.tag);
      if (match.length > 0)
        return match.find((t2) => t2.format === item.format) ?? match[0];
    }
    let tagObj = undefined;
    let obj;
    if (identity.isScalar(item)) {
      obj = item.value;
      let match = tags.filter((t2) => t2.identify?.(obj));
      if (match.length > 1) {
        const testMatch = match.filter((t2) => t2.test);
        if (testMatch.length > 0)
          match = testMatch;
      }
      tagObj = match.find((t2) => t2.format === item.format) ?? match.find((t2) => !t2.format);
    } else {
      obj = item;
      tagObj = tags.find((t2) => t2.nodeClass && obj instanceof t2.nodeClass);
    }
    if (!tagObj) {
      const name = obj?.constructor?.name ?? (obj === null ? "null" : typeof obj);
      throw new Error(`Tag not resolved for ${name} value`);
    }
    return tagObj;
  }
  function stringifyProps(node, tagObj, { anchors: anchors$1, doc }) {
    if (!doc.directives)
      return "";
    const props = [];
    const anchor = (identity.isScalar(node) || identity.isCollection(node)) && node.anchor;
    if (anchor && anchors.anchorIsValid(anchor)) {
      anchors$1.add(anchor);
      props.push(`&${anchor}`);
    }
    const tag = node.tag ?? (tagObj.default ? null : tagObj.tag);
    if (tag)
      props.push(doc.directives.tagString(tag));
    return props.join(" ");
  }
  function stringify(item, ctx, onComment, onChompKeep) {
    if (identity.isPair(item))
      return item.toString(ctx, onComment, onChompKeep);
    if (identity.isAlias(item)) {
      if (ctx.doc.directives)
        return item.toString(ctx);
      if (ctx.resolvedAliases?.has(item)) {
        throw new TypeError(`Cannot stringify circular structure without alias nodes`);
      } else {
        if (ctx.resolvedAliases)
          ctx.resolvedAliases.add(item);
        else
          ctx.resolvedAliases = new Set([item]);
        item = item.resolve(ctx.doc);
      }
    }
    let tagObj = undefined;
    const node = identity.isNode(item) ? item : ctx.doc.createNode(item, { onTagObj: (o3) => tagObj = o3 });
    tagObj ?? (tagObj = getTagObject(ctx.doc.schema.tags, node));
    const props = stringifyProps(node, tagObj, ctx);
    if (props.length > 0)
      ctx.indentAtStart = (ctx.indentAtStart ?? 0) + props.length + 1;
    const str = typeof tagObj.stringify === "function" ? tagObj.stringify(node, ctx, onComment, onChompKeep) : identity.isScalar(node) ? stringifyString.stringifyString(node, ctx, onComment, onChompKeep) : node.toString(ctx, onComment, onChompKeep);
    if (!props)
      return str;
    return identity.isScalar(node) || str[0] === "{" || str[0] === "[" ? `${props} ${str}` : `${props}
${ctx.indent}${str}`;
  }
  exports.createStringifyContext = createStringifyContext;
  exports.stringify = stringify;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/stringify/stringifyPair.js
var require_stringifyPair = __commonJS((exports) => {
  var identity = require_identity();
  var Scalar = require_Scalar();
  var stringify = require_stringify();
  var stringifyComment = require_stringifyComment();
  function stringifyPair({ key, value }, ctx, onComment, onChompKeep) {
    const { allNullValues, doc, indent, indentStep, options: { commentString, indentSeq, simpleKeys } } = ctx;
    let keyComment = identity.isNode(key) && key.comment || null;
    if (simpleKeys) {
      if (keyComment) {
        throw new Error("With simple keys, key nodes cannot have comments");
      }
      if (identity.isCollection(key) || !identity.isNode(key) && typeof key === "object") {
        const msg = "With simple keys, collection cannot be used as a key value";
        throw new Error(msg);
      }
    }
    let explicitKey = !simpleKeys && (!key || keyComment && value == null && !ctx.inFlow || identity.isCollection(key) || (identity.isScalar(key) ? key.type === Scalar.Scalar.BLOCK_FOLDED || key.type === Scalar.Scalar.BLOCK_LITERAL : typeof key === "object"));
    ctx = Object.assign({}, ctx, {
      allNullValues: false,
      implicitKey: !explicitKey && (simpleKeys || !allNullValues),
      indent: indent + indentStep
    });
    let keyCommentDone = false;
    let chompKeep = false;
    let str = stringify.stringify(key, ctx, () => keyCommentDone = true, () => chompKeep = true);
    if (!explicitKey && !ctx.inFlow && str.length > 1024) {
      if (simpleKeys)
        throw new Error("With simple keys, single line scalar must not span more than 1024 characters");
      explicitKey = true;
    }
    if (ctx.inFlow) {
      if (allNullValues || value == null) {
        if (keyCommentDone && onComment)
          onComment();
        return str === "" ? "?" : explicitKey ? `? ${str}` : str;
      }
    } else if (allNullValues && !simpleKeys || value == null && explicitKey) {
      str = `? ${str}`;
      if (keyComment && !keyCommentDone) {
        str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
      } else if (chompKeep && onChompKeep)
        onChompKeep();
      return str;
    }
    if (keyCommentDone)
      keyComment = null;
    if (explicitKey) {
      if (keyComment)
        str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
      str = `? ${str}
${indent}:`;
    } else {
      str = `${str}:`;
      if (keyComment)
        str += stringifyComment.lineComment(str, ctx.indent, commentString(keyComment));
    }
    let vsb, vcb, valueComment;
    if (identity.isNode(value)) {
      vsb = !!value.spaceBefore;
      vcb = value.commentBefore;
      valueComment = value.comment;
    } else {
      vsb = false;
      vcb = null;
      valueComment = null;
      if (value && typeof value === "object")
        value = doc.createNode(value);
    }
    ctx.implicitKey = false;
    if (!explicitKey && !keyComment && identity.isScalar(value))
      ctx.indentAtStart = str.length + 1;
    chompKeep = false;
    if (!indentSeq && indentStep.length >= 2 && !ctx.inFlow && !explicitKey && identity.isSeq(value) && !value.flow && !value.tag && !value.anchor) {
      ctx.indent = ctx.indent.substring(2);
    }
    let valueCommentDone = false;
    const valueStr = stringify.stringify(value, ctx, () => valueCommentDone = true, () => chompKeep = true);
    let ws = " ";
    if (keyComment || vsb || vcb) {
      ws = vsb ? `
` : "";
      if (vcb) {
        const cs = commentString(vcb);
        ws += `
${stringifyComment.indentComment(cs, ctx.indent)}`;
      }
      if (valueStr === "" && !ctx.inFlow) {
        if (ws === `
` && valueComment)
          ws = `

`;
      } else {
        ws += `
${ctx.indent}`;
      }
    } else if (!explicitKey && identity.isCollection(value)) {
      const vs0 = valueStr[0];
      const nl0 = valueStr.indexOf(`
`);
      const hasNewline = nl0 !== -1;
      const flow = ctx.inFlow ?? value.flow ?? value.items.length === 0;
      if (hasNewline || !flow) {
        let hasPropsLine = false;
        if (hasNewline && (vs0 === "&" || vs0 === "!")) {
          let sp0 = valueStr.indexOf(" ");
          if (vs0 === "&" && sp0 !== -1 && sp0 < nl0 && valueStr[sp0 + 1] === "!") {
            sp0 = valueStr.indexOf(" ", sp0 + 1);
          }
          if (sp0 === -1 || nl0 < sp0)
            hasPropsLine = true;
        }
        if (!hasPropsLine)
          ws = `
${ctx.indent}`;
      }
    } else if (valueStr === "" || valueStr[0] === `
`) {
      ws = "";
    }
    str += ws + valueStr;
    if (ctx.inFlow) {
      if (valueCommentDone && onComment)
        onComment();
    } else if (valueComment && !valueCommentDone) {
      str += stringifyComment.lineComment(str, ctx.indent, commentString(valueComment));
    } else if (chompKeep && onChompKeep) {
      onChompKeep();
    }
    return str;
  }
  exports.stringifyPair = stringifyPair;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/log.js
var require_log = __commonJS((exports) => {
  var node_process = __require("process");
  function debug(logLevel, ...messages) {
    if (logLevel === "debug")
      console.log(...messages);
  }
  function warn(logLevel, warning) {
    if (logLevel === "debug" || logLevel === "warn") {
      if (typeof node_process.emitWarning === "function")
        node_process.emitWarning(warning);
      else
        console.warn(warning);
    }
  }
  exports.debug = debug;
  exports.warn = warn;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/schema/yaml-1.1/merge.js
var require_merge = __commonJS((exports) => {
  var identity = require_identity();
  var Scalar = require_Scalar();
  var MERGE_KEY = "<<";
  var merge = {
    identify: (value) => value === MERGE_KEY || typeof value === "symbol" && value.description === MERGE_KEY,
    default: "key",
    tag: "tag:yaml.org,2002:merge",
    test: /^<<$/,
    resolve: () => Object.assign(new Scalar.Scalar(Symbol(MERGE_KEY)), {
      addToJSMap: addMergeToJSMap
    }),
    stringify: () => MERGE_KEY
  };
  var isMergeKey = (ctx, key) => (merge.identify(key) || identity.isScalar(key) && (!key.type || key.type === Scalar.Scalar.PLAIN) && merge.identify(key.value)) && ctx?.doc.schema.tags.some((tag) => tag.tag === merge.tag && tag.default);
  function addMergeToJSMap(ctx, map, value) {
    value = ctx && identity.isAlias(value) ? value.resolve(ctx.doc) : value;
    if (identity.isSeq(value))
      for (const it of value.items)
        mergeValue(ctx, map, it);
    else if (Array.isArray(value))
      for (const it of value)
        mergeValue(ctx, map, it);
    else
      mergeValue(ctx, map, value);
  }
  function mergeValue(ctx, map, value) {
    const source = ctx && identity.isAlias(value) ? value.resolve(ctx.doc) : value;
    if (!identity.isMap(source))
      throw new Error("Merge sources must be maps or map aliases");
    const srcMap = source.toJSON(null, ctx, Map);
    for (const [key, value2] of srcMap) {
      if (map instanceof Map) {
        if (!map.has(key))
          map.set(key, value2);
      } else if (map instanceof Set) {
        map.add(key);
      } else if (!Object.prototype.hasOwnProperty.call(map, key)) {
        Object.defineProperty(map, key, {
          value: value2,
          writable: true,
          enumerable: true,
          configurable: true
        });
      }
    }
    return map;
  }
  exports.addMergeToJSMap = addMergeToJSMap;
  exports.isMergeKey = isMergeKey;
  exports.merge = merge;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/nodes/addPairToJSMap.js
var require_addPairToJSMap = __commonJS((exports) => {
  var log = require_log();
  var merge = require_merge();
  var stringify = require_stringify();
  var identity = require_identity();
  var toJS = require_toJS();
  function addPairToJSMap(ctx, map, { key, value }) {
    if (identity.isNode(key) && key.addToJSMap)
      key.addToJSMap(ctx, map, value);
    else if (merge.isMergeKey(ctx, key))
      merge.addMergeToJSMap(ctx, map, value);
    else {
      const jsKey = toJS.toJS(key, "", ctx);
      if (map instanceof Map) {
        map.set(jsKey, toJS.toJS(value, jsKey, ctx));
      } else if (map instanceof Set) {
        map.add(jsKey);
      } else {
        const stringKey = stringifyKey(key, jsKey, ctx);
        const jsValue = toJS.toJS(value, stringKey, ctx);
        if (stringKey in map)
          Object.defineProperty(map, stringKey, {
            value: jsValue,
            writable: true,
            enumerable: true,
            configurable: true
          });
        else
          map[stringKey] = jsValue;
      }
    }
    return map;
  }
  function stringifyKey(key, jsKey, ctx) {
    if (jsKey === null)
      return "";
    if (typeof jsKey !== "object")
      return String(jsKey);
    if (identity.isNode(key) && ctx?.doc) {
      const strCtx = stringify.createStringifyContext(ctx.doc, {});
      strCtx.anchors = new Set;
      for (const node of ctx.anchors.keys())
        strCtx.anchors.add(node.anchor);
      strCtx.inFlow = true;
      strCtx.inStringifyKey = true;
      const strKey = key.toString(strCtx);
      if (!ctx.mapKeyWarned) {
        let jsonStr = JSON.stringify(strKey);
        if (jsonStr.length > 40)
          jsonStr = jsonStr.substring(0, 36) + '..."';
        log.warn(ctx.doc.options.logLevel, `Keys with collection values will be stringified due to JS Object restrictions: ${jsonStr}. Set mapAsMap: true to use object keys.`);
        ctx.mapKeyWarned = true;
      }
      return strKey;
    }
    return JSON.stringify(jsKey);
  }
  exports.addPairToJSMap = addPairToJSMap;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/nodes/Pair.js
var require_Pair = __commonJS((exports) => {
  var createNode = require_createNode();
  var stringifyPair = require_stringifyPair();
  var addPairToJSMap = require_addPairToJSMap();
  var identity = require_identity();
  function createPair(key, value, ctx) {
    const k2 = createNode.createNode(key, undefined, ctx);
    const v2 = createNode.createNode(value, undefined, ctx);
    return new Pair(k2, v2);
  }

  class Pair {
    constructor(key, value = null) {
      Object.defineProperty(this, identity.NODE_TYPE, { value: identity.PAIR });
      this.key = key;
      this.value = value;
    }
    clone(schema) {
      let { key, value } = this;
      if (identity.isNode(key))
        key = key.clone(schema);
      if (identity.isNode(value))
        value = value.clone(schema);
      return new Pair(key, value);
    }
    toJSON(_3, ctx) {
      const pair = ctx?.mapAsMap ? new Map : {};
      return addPairToJSMap.addPairToJSMap(ctx, pair, this);
    }
    toString(ctx, onComment, onChompKeep) {
      return ctx?.doc ? stringifyPair.stringifyPair(this, ctx, onComment, onChompKeep) : JSON.stringify(this);
    }
  }
  exports.Pair = Pair;
  exports.createPair = createPair;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/stringify/stringifyCollection.js
var require_stringifyCollection = __commonJS((exports) => {
  var identity = require_identity();
  var stringify = require_stringify();
  var stringifyComment = require_stringifyComment();
  function stringifyCollection(collection, ctx, options) {
    const flow = ctx.inFlow ?? collection.flow;
    const stringify2 = flow ? stringifyFlowCollection : stringifyBlockCollection;
    return stringify2(collection, ctx, options);
  }
  function stringifyBlockCollection({ comment, items }, ctx, { blockItemPrefix, flowChars, itemIndent, onChompKeep, onComment }) {
    const { indent, options: { commentString } } = ctx;
    const itemCtx = Object.assign({}, ctx, { indent: itemIndent, type: null });
    let chompKeep = false;
    const lines = [];
    for (let i2 = 0;i2 < items.length; ++i2) {
      const item = items[i2];
      let comment2 = null;
      if (identity.isNode(item)) {
        if (!chompKeep && item.spaceBefore)
          lines.push("");
        addCommentBefore(ctx, lines, item.commentBefore, chompKeep);
        if (item.comment)
          comment2 = item.comment;
      } else if (identity.isPair(item)) {
        const ik = identity.isNode(item.key) ? item.key : null;
        if (ik) {
          if (!chompKeep && ik.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, ik.commentBefore, chompKeep);
        }
      }
      chompKeep = false;
      let str2 = stringify.stringify(item, itemCtx, () => comment2 = null, () => chompKeep = true);
      if (comment2)
        str2 += stringifyComment.lineComment(str2, itemIndent, commentString(comment2));
      if (chompKeep && comment2)
        chompKeep = false;
      lines.push(blockItemPrefix + str2);
    }
    let str;
    if (lines.length === 0) {
      str = flowChars.start + flowChars.end;
    } else {
      str = lines[0];
      for (let i2 = 1;i2 < lines.length; ++i2) {
        const line = lines[i2];
        str += line ? `
${indent}${line}` : `
`;
      }
    }
    if (comment) {
      str += `
` + stringifyComment.indentComment(commentString(comment), indent);
      if (onComment)
        onComment();
    } else if (chompKeep && onChompKeep)
      onChompKeep();
    return str;
  }
  function stringifyFlowCollection({ items }, ctx, { flowChars, itemIndent }) {
    const { indent, indentStep, flowCollectionPadding: fcPadding, options: { commentString } } = ctx;
    itemIndent += indentStep;
    const itemCtx = Object.assign({}, ctx, {
      indent: itemIndent,
      inFlow: true,
      type: null
    });
    let reqNewline = false;
    let linesAtValue = 0;
    const lines = [];
    for (let i2 = 0;i2 < items.length; ++i2) {
      const item = items[i2];
      let comment = null;
      if (identity.isNode(item)) {
        if (item.spaceBefore)
          lines.push("");
        addCommentBefore(ctx, lines, item.commentBefore, false);
        if (item.comment)
          comment = item.comment;
      } else if (identity.isPair(item)) {
        const ik = identity.isNode(item.key) ? item.key : null;
        if (ik) {
          if (ik.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, ik.commentBefore, false);
          if (ik.comment)
            reqNewline = true;
        }
        const iv = identity.isNode(item.value) ? item.value : null;
        if (iv) {
          if (iv.comment)
            comment = iv.comment;
          if (iv.commentBefore)
            reqNewline = true;
        } else if (item.value == null && ik?.comment) {
          comment = ik.comment;
        }
      }
      if (comment)
        reqNewline = true;
      let str = stringify.stringify(item, itemCtx, () => comment = null);
      reqNewline || (reqNewline = lines.length > linesAtValue || str.includes(`
`));
      if (i2 < items.length - 1) {
        str += ",";
      } else if (ctx.options.trailingComma) {
        if (ctx.options.lineWidth > 0) {
          reqNewline || (reqNewline = lines.reduce((sum, line) => sum + line.length + 2, 2) + (str.length + 2) > ctx.options.lineWidth);
        }
        if (reqNewline) {
          str += ",";
        }
      }
      if (comment)
        str += stringifyComment.lineComment(str, itemIndent, commentString(comment));
      lines.push(str);
      linesAtValue = lines.length;
    }
    const { start, end } = flowChars;
    if (lines.length === 0) {
      return start + end;
    } else {
      if (!reqNewline) {
        const len = lines.reduce((sum, line) => sum + line.length + 2, 2);
        reqNewline = ctx.options.lineWidth > 0 && len > ctx.options.lineWidth;
      }
      if (reqNewline) {
        let str = start;
        for (const line of lines)
          str += line ? `
${indentStep}${indent}${line}` : `
`;
        return `${str}
${indent}${end}`;
      } else {
        return `${start}${fcPadding}${lines.join(" ")}${fcPadding}${end}`;
      }
    }
  }
  function addCommentBefore({ indent, options: { commentString } }, lines, comment, chompKeep) {
    if (comment && chompKeep)
      comment = comment.replace(/^\n+/, "");
    if (comment) {
      const ic = stringifyComment.indentComment(commentString(comment), indent);
      lines.push(ic.trimStart());
    }
  }
  exports.stringifyCollection = stringifyCollection;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/nodes/YAMLMap.js
var require_YAMLMap = __commonJS((exports) => {
  var stringifyCollection = require_stringifyCollection();
  var addPairToJSMap = require_addPairToJSMap();
  var Collection = require_Collection();
  var identity = require_identity();
  var Pair = require_Pair();
  var Scalar = require_Scalar();
  function findPair(items, key) {
    const k2 = identity.isScalar(key) ? key.value : key;
    for (const it of items) {
      if (identity.isPair(it)) {
        if (it.key === key || it.key === k2)
          return it;
        if (identity.isScalar(it.key) && it.key.value === k2)
          return it;
      }
    }
    return;
  }

  class YAMLMap extends Collection.Collection {
    static get tagName() {
      return "tag:yaml.org,2002:map";
    }
    constructor(schema) {
      super(identity.MAP, schema);
      this.items = [];
    }
    static from(schema, obj, ctx) {
      const { keepUndefined, replacer } = ctx;
      const map = new this(schema);
      const add = (key, value) => {
        if (typeof replacer === "function")
          value = replacer.call(obj, key, value);
        else if (Array.isArray(replacer) && !replacer.includes(key))
          return;
        if (value !== undefined || keepUndefined)
          map.items.push(Pair.createPair(key, value, ctx));
      };
      if (obj instanceof Map) {
        for (const [key, value] of obj)
          add(key, value);
      } else if (obj && typeof obj === "object") {
        for (const key of Object.keys(obj))
          add(key, obj[key]);
      }
      if (typeof schema.sortMapEntries === "function") {
        map.items.sort(schema.sortMapEntries);
      }
      return map;
    }
    add(pair, overwrite) {
      let _pair;
      if (identity.isPair(pair))
        _pair = pair;
      else if (!pair || typeof pair !== "object" || !("key" in pair)) {
        _pair = new Pair.Pair(pair, pair?.value);
      } else
        _pair = new Pair.Pair(pair.key, pair.value);
      const prev = findPair(this.items, _pair.key);
      const sortEntries = this.schema?.sortMapEntries;
      if (prev) {
        if (!overwrite)
          throw new Error(`Key ${_pair.key} already set`);
        if (identity.isScalar(prev.value) && Scalar.isScalarValue(_pair.value))
          prev.value.value = _pair.value;
        else
          prev.value = _pair.value;
      } else if (sortEntries) {
        const i2 = this.items.findIndex((item) => sortEntries(_pair, item) < 0);
        if (i2 === -1)
          this.items.push(_pair);
        else
          this.items.splice(i2, 0, _pair);
      } else {
        this.items.push(_pair);
      }
    }
    delete(key) {
      const it = findPair(this.items, key);
      if (!it)
        return false;
      const del = this.items.splice(this.items.indexOf(it), 1);
      return del.length > 0;
    }
    get(key, keepScalar) {
      const it = findPair(this.items, key);
      const node = it?.value;
      return (!keepScalar && identity.isScalar(node) ? node.value : node) ?? undefined;
    }
    has(key) {
      return !!findPair(this.items, key);
    }
    set(key, value) {
      this.add(new Pair.Pair(key, value), true);
    }
    toJSON(_3, ctx, Type) {
      const map = Type ? new Type : ctx?.mapAsMap ? new Map : {};
      if (ctx?.onCreate)
        ctx.onCreate(map);
      for (const item of this.items)
        addPairToJSMap.addPairToJSMap(ctx, map, item);
      return map;
    }
    toString(ctx, onComment, onChompKeep) {
      if (!ctx)
        return JSON.stringify(this);
      for (const item of this.items) {
        if (!identity.isPair(item))
          throw new Error(`Map items must all be pairs; found ${JSON.stringify(item)} instead`);
      }
      if (!ctx.allNullValues && this.hasAllNullValues(false))
        ctx = Object.assign({}, ctx, { allNullValues: true });
      return stringifyCollection.stringifyCollection(this, ctx, {
        blockItemPrefix: "",
        flowChars: { start: "{", end: "}" },
        itemIndent: ctx.indent || "",
        onChompKeep,
        onComment
      });
    }
  }
  exports.YAMLMap = YAMLMap;
  exports.findPair = findPair;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/schema/common/map.js
var require_map = __commonJS((exports) => {
  var identity = require_identity();
  var YAMLMap = require_YAMLMap();
  var map = {
    collection: "map",
    default: true,
    nodeClass: YAMLMap.YAMLMap,
    tag: "tag:yaml.org,2002:map",
    resolve(map2, onError) {
      if (!identity.isMap(map2))
        onError("Expected a mapping for this tag");
      return map2;
    },
    createNode: (schema, obj, ctx) => YAMLMap.YAMLMap.from(schema, obj, ctx)
  };
  exports.map = map;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/nodes/YAMLSeq.js
var require_YAMLSeq = __commonJS((exports) => {
  var createNode = require_createNode();
  var stringifyCollection = require_stringifyCollection();
  var Collection = require_Collection();
  var identity = require_identity();
  var Scalar = require_Scalar();
  var toJS = require_toJS();

  class YAMLSeq extends Collection.Collection {
    static get tagName() {
      return "tag:yaml.org,2002:seq";
    }
    constructor(schema) {
      super(identity.SEQ, schema);
      this.items = [];
    }
    add(value) {
      this.items.push(value);
    }
    delete(key) {
      const idx = asItemIndex(key);
      if (typeof idx !== "number")
        return false;
      const del = this.items.splice(idx, 1);
      return del.length > 0;
    }
    get(key, keepScalar) {
      const idx = asItemIndex(key);
      if (typeof idx !== "number")
        return;
      const it = this.items[idx];
      return !keepScalar && identity.isScalar(it) ? it.value : it;
    }
    has(key) {
      const idx = asItemIndex(key);
      return typeof idx === "number" && idx < this.items.length;
    }
    set(key, value) {
      const idx = asItemIndex(key);
      if (typeof idx !== "number")
        throw new Error(`Expected a valid index, not ${key}.`);
      const prev = this.items[idx];
      if (identity.isScalar(prev) && Scalar.isScalarValue(value))
        prev.value = value;
      else
        this.items[idx] = value;
    }
    toJSON(_3, ctx) {
      const seq = [];
      if (ctx?.onCreate)
        ctx.onCreate(seq);
      let i2 = 0;
      for (const item of this.items)
        seq.push(toJS.toJS(item, String(i2++), ctx));
      return seq;
    }
    toString(ctx, onComment, onChompKeep) {
      if (!ctx)
        return JSON.stringify(this);
      return stringifyCollection.stringifyCollection(this, ctx, {
        blockItemPrefix: "- ",
        flowChars: { start: "[", end: "]" },
        itemIndent: (ctx.indent || "") + "  ",
        onChompKeep,
        onComment
      });
    }
    static from(schema, obj, ctx) {
      const { replacer } = ctx;
      const seq = new this(schema);
      if (obj && Symbol.iterator in Object(obj)) {
        let i2 = 0;
        for (let it of obj) {
          if (typeof replacer === "function") {
            const key = obj instanceof Set ? it : String(i2++);
            it = replacer.call(obj, key, it);
          }
          seq.items.push(createNode.createNode(it, undefined, ctx));
        }
      }
      return seq;
    }
  }
  function asItemIndex(key) {
    let idx = identity.isScalar(key) ? key.value : key;
    if (idx && typeof idx === "string")
      idx = Number(idx);
    return typeof idx === "number" && Number.isInteger(idx) && idx >= 0 ? idx : null;
  }
  exports.YAMLSeq = YAMLSeq;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/schema/common/seq.js
var require_seq = __commonJS((exports) => {
  var identity = require_identity();
  var YAMLSeq = require_YAMLSeq();
  var seq = {
    collection: "seq",
    default: true,
    nodeClass: YAMLSeq.YAMLSeq,
    tag: "tag:yaml.org,2002:seq",
    resolve(seq2, onError) {
      if (!identity.isSeq(seq2))
        onError("Expected a sequence for this tag");
      return seq2;
    },
    createNode: (schema, obj, ctx) => YAMLSeq.YAMLSeq.from(schema, obj, ctx)
  };
  exports.seq = seq;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/schema/common/string.js
var require_string = __commonJS((exports) => {
  var stringifyString = require_stringifyString();
  var string = {
    identify: (value) => typeof value === "string",
    default: true,
    tag: "tag:yaml.org,2002:str",
    resolve: (str) => str,
    stringify(item, ctx, onComment, onChompKeep) {
      ctx = Object.assign({ actualString: true }, ctx);
      return stringifyString.stringifyString(item, ctx, onComment, onChompKeep);
    }
  };
  exports.string = string;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/schema/common/null.js
var require_null = __commonJS((exports) => {
  var Scalar = require_Scalar();
  var nullTag = {
    identify: (value) => value == null,
    createNode: () => new Scalar.Scalar(null),
    default: true,
    tag: "tag:yaml.org,2002:null",
    test: /^(?:~|[Nn]ull|NULL)?$/,
    resolve: () => new Scalar.Scalar(null),
    stringify: ({ source }, ctx) => typeof source === "string" && nullTag.test.test(source) ? source : ctx.options.nullStr
  };
  exports.nullTag = nullTag;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/schema/core/bool.js
var require_bool = __commonJS((exports) => {
  var Scalar = require_Scalar();
  var boolTag = {
    identify: (value) => typeof value === "boolean",
    default: true,
    tag: "tag:yaml.org,2002:bool",
    test: /^(?:[Tt]rue|TRUE|[Ff]alse|FALSE)$/,
    resolve: (str) => new Scalar.Scalar(str[0] === "t" || str[0] === "T"),
    stringify({ source, value }, ctx) {
      if (source && boolTag.test.test(source)) {
        const sv = source[0] === "t" || source[0] === "T";
        if (value === sv)
          return source;
      }
      return value ? ctx.options.trueStr : ctx.options.falseStr;
    }
  };
  exports.boolTag = boolTag;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/stringify/stringifyNumber.js
var require_stringifyNumber = __commonJS((exports) => {
  function stringifyNumber({ format, minFractionDigits, tag, value }) {
    if (typeof value === "bigint")
      return String(value);
    const num = typeof value === "number" ? value : Number(value);
    if (!isFinite(num))
      return isNaN(num) ? ".nan" : num < 0 ? "-.inf" : ".inf";
    let n2 = Object.is(value, -0) ? "-0" : JSON.stringify(value);
    if (!format && minFractionDigits && (!tag || tag === "tag:yaml.org,2002:float") && /^\d/.test(n2)) {
      let i2 = n2.indexOf(".");
      if (i2 < 0) {
        i2 = n2.length;
        n2 += ".";
      }
      let d2 = minFractionDigits - (n2.length - i2 - 1);
      while (d2-- > 0)
        n2 += "0";
    }
    return n2;
  }
  exports.stringifyNumber = stringifyNumber;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/schema/core/float.js
var require_float = __commonJS((exports) => {
  var Scalar = require_Scalar();
  var stringifyNumber = require_stringifyNumber();
  var floatNaN = {
    identify: (value) => typeof value === "number",
    default: true,
    tag: "tag:yaml.org,2002:float",
    test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
    resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
    stringify: stringifyNumber.stringifyNumber
  };
  var floatExp = {
    identify: (value) => typeof value === "number",
    default: true,
    tag: "tag:yaml.org,2002:float",
    format: "EXP",
    test: /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)[eE][-+]?[0-9]+$/,
    resolve: (str) => parseFloat(str),
    stringify(node) {
      const num = Number(node.value);
      return isFinite(num) ? num.toExponential() : stringifyNumber.stringifyNumber(node);
    }
  };
  var float = {
    identify: (value) => typeof value === "number",
    default: true,
    tag: "tag:yaml.org,2002:float",
    test: /^[-+]?(?:\.[0-9]+|[0-9]+\.[0-9]*)$/,
    resolve(str) {
      const node = new Scalar.Scalar(parseFloat(str));
      const dot = str.indexOf(".");
      if (dot !== -1 && str[str.length - 1] === "0")
        node.minFractionDigits = str.length - dot - 1;
      return node;
    },
    stringify: stringifyNumber.stringifyNumber
  };
  exports.float = float;
  exports.floatExp = floatExp;
  exports.floatNaN = floatNaN;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/schema/core/int.js
var require_int = __commonJS((exports) => {
  var stringifyNumber = require_stringifyNumber();
  var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
  var intResolve = (str, offset, radix, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str.substring(offset), radix);
  function intStringify(node, radix, prefix) {
    const { value } = node;
    if (intIdentify(value) && value >= 0)
      return prefix + value.toString(radix);
    return stringifyNumber.stringifyNumber(node);
  }
  var intOct = {
    identify: (value) => intIdentify(value) && value >= 0,
    default: true,
    tag: "tag:yaml.org,2002:int",
    format: "OCT",
    test: /^0o[0-7]+$/,
    resolve: (str, _onError, opt) => intResolve(str, 2, 8, opt),
    stringify: (node) => intStringify(node, 8, "0o")
  };
  var int = {
    identify: intIdentify,
    default: true,
    tag: "tag:yaml.org,2002:int",
    test: /^[-+]?[0-9]+$/,
    resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
    stringify: stringifyNumber.stringifyNumber
  };
  var intHex = {
    identify: (value) => intIdentify(value) && value >= 0,
    default: true,
    tag: "tag:yaml.org,2002:int",
    format: "HEX",
    test: /^0x[0-9a-fA-F]+$/,
    resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
    stringify: (node) => intStringify(node, 16, "0x")
  };
  exports.int = int;
  exports.intHex = intHex;
  exports.intOct = intOct;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/schema/core/schema.js
var require_schema = __commonJS((exports) => {
  var map = require_map();
  var _null = require_null();
  var seq = require_seq();
  var string = require_string();
  var bool = require_bool();
  var float = require_float();
  var int = require_int();
  var schema = [
    map.map,
    seq.seq,
    string.string,
    _null.nullTag,
    bool.boolTag,
    int.intOct,
    int.int,
    int.intHex,
    float.floatNaN,
    float.floatExp,
    float.float
  ];
  exports.schema = schema;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/schema/json/schema.js
var require_schema2 = __commonJS((exports) => {
  var Scalar = require_Scalar();
  var map = require_map();
  var seq = require_seq();
  function intIdentify(value) {
    return typeof value === "bigint" || Number.isInteger(value);
  }
  var stringifyJSON = ({ value }) => JSON.stringify(value);
  var jsonScalars = [
    {
      identify: (value) => typeof value === "string",
      default: true,
      tag: "tag:yaml.org,2002:str",
      resolve: (str) => str,
      stringify: stringifyJSON
    },
    {
      identify: (value) => value == null,
      createNode: () => new Scalar.Scalar(null),
      default: true,
      tag: "tag:yaml.org,2002:null",
      test: /^null$/,
      resolve: () => null,
      stringify: stringifyJSON
    },
    {
      identify: (value) => typeof value === "boolean",
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^true$|^false$/,
      resolve: (str) => str === "true",
      stringify: stringifyJSON
    },
    {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^-?(?:0|[1-9][0-9]*)$/,
      resolve: (str, _onError, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str, 10),
      stringify: ({ value }) => intIdentify(value) ? value.toString() : JSON.stringify(value)
    },
    {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$/,
      resolve: (str) => parseFloat(str),
      stringify: stringifyJSON
    }
  ];
  var jsonError = {
    default: true,
    tag: "",
    test: /^/,
    resolve(str, onError) {
      onError(`Unresolved plain scalar ${JSON.stringify(str)}`);
      return str;
    }
  };
  var schema = [map.map, seq.seq].concat(jsonScalars, jsonError);
  exports.schema = schema;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/schema/yaml-1.1/binary.js
var require_binary = __commonJS((exports) => {
  var node_buffer = __require("buffer");
  var Scalar = require_Scalar();
  var stringifyString = require_stringifyString();
  var binary = {
    identify: (value) => value instanceof Uint8Array,
    default: false,
    tag: "tag:yaml.org,2002:binary",
    resolve(src2, onError) {
      if (typeof node_buffer.Buffer === "function") {
        return node_buffer.Buffer.from(src2, "base64");
      } else if (typeof atob === "function") {
        const str = atob(src2.replace(/[\n\r]/g, ""));
        const buffer = new Uint8Array(str.length);
        for (let i2 = 0;i2 < str.length; ++i2)
          buffer[i2] = str.charCodeAt(i2);
        return buffer;
      } else {
        onError("This environment does not support reading binary tags; either Buffer or atob is required");
        return src2;
      }
    },
    stringify({ comment, type, value }, ctx, onComment, onChompKeep) {
      if (!value)
        return "";
      const buf = value;
      let str;
      if (typeof node_buffer.Buffer === "function") {
        str = buf instanceof node_buffer.Buffer ? buf.toString("base64") : node_buffer.Buffer.from(buf.buffer).toString("base64");
      } else if (typeof btoa === "function") {
        let s2 = "";
        for (let i2 = 0;i2 < buf.length; ++i2)
          s2 += String.fromCharCode(buf[i2]);
        str = btoa(s2);
      } else {
        throw new Error("This environment does not support writing binary tags; either Buffer or btoa is required");
      }
      type ?? (type = Scalar.Scalar.BLOCK_LITERAL);
      if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
        const lineWidth = Math.max(ctx.options.lineWidth - ctx.indent.length, ctx.options.minContentWidth);
        const n2 = Math.ceil(str.length / lineWidth);
        const lines = new Array(n2);
        for (let i2 = 0, o3 = 0;i2 < n2; ++i2, o3 += lineWidth) {
          lines[i2] = str.substr(o3, lineWidth);
        }
        str = lines.join(type === Scalar.Scalar.BLOCK_LITERAL ? `
` : " ");
      }
      return stringifyString.stringifyString({ comment, type, value: str }, ctx, onComment, onChompKeep);
    }
  };
  exports.binary = binary;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/schema/yaml-1.1/pairs.js
var require_pairs = __commonJS((exports) => {
  var identity = require_identity();
  var Pair = require_Pair();
  var Scalar = require_Scalar();
  var YAMLSeq = require_YAMLSeq();
  function resolvePairs(seq, onError) {
    if (identity.isSeq(seq)) {
      for (let i2 = 0;i2 < seq.items.length; ++i2) {
        let item = seq.items[i2];
        if (identity.isPair(item))
          continue;
        else if (identity.isMap(item)) {
          if (item.items.length > 1)
            onError("Each pair must have its own sequence indicator");
          const pair = item.items[0] || new Pair.Pair(new Scalar.Scalar(null));
          if (item.commentBefore)
            pair.key.commentBefore = pair.key.commentBefore ? `${item.commentBefore}
${pair.key.commentBefore}` : item.commentBefore;
          if (item.comment) {
            const cn = pair.value ?? pair.key;
            cn.comment = cn.comment ? `${item.comment}
${cn.comment}` : item.comment;
          }
          item = pair;
        }
        seq.items[i2] = identity.isPair(item) ? item : new Pair.Pair(item);
      }
    } else
      onError("Expected a sequence for this tag");
    return seq;
  }
  function createPairs(schema, iterable, ctx) {
    const { replacer } = ctx;
    const pairs2 = new YAMLSeq.YAMLSeq(schema);
    pairs2.tag = "tag:yaml.org,2002:pairs";
    let i2 = 0;
    if (iterable && Symbol.iterator in Object(iterable))
      for (let it of iterable) {
        if (typeof replacer === "function")
          it = replacer.call(iterable, String(i2++), it);
        let key, value;
        if (Array.isArray(it)) {
          if (it.length === 2) {
            key = it[0];
            value = it[1];
          } else
            throw new TypeError(`Expected [key, value] tuple: ${it}`);
        } else if (it && it instanceof Object) {
          const keys = Object.keys(it);
          if (keys.length === 1) {
            key = keys[0];
            value = it[key];
          } else {
            throw new TypeError(`Expected tuple with one key, not ${keys.length} keys`);
          }
        } else {
          key = it;
        }
        pairs2.items.push(Pair.createPair(key, value, ctx));
      }
    return pairs2;
  }
  var pairs = {
    collection: "seq",
    default: false,
    tag: "tag:yaml.org,2002:pairs",
    resolve: resolvePairs,
    createNode: createPairs
  };
  exports.createPairs = createPairs;
  exports.pairs = pairs;
  exports.resolvePairs = resolvePairs;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/schema/yaml-1.1/omap.js
var require_omap = __commonJS((exports) => {
  var identity = require_identity();
  var toJS = require_toJS();
  var YAMLMap = require_YAMLMap();
  var YAMLSeq = require_YAMLSeq();
  var pairs = require_pairs();

  class YAMLOMap extends YAMLSeq.YAMLSeq {
    constructor() {
      super();
      this.add = YAMLMap.YAMLMap.prototype.add.bind(this);
      this.delete = YAMLMap.YAMLMap.prototype.delete.bind(this);
      this.get = YAMLMap.YAMLMap.prototype.get.bind(this);
      this.has = YAMLMap.YAMLMap.prototype.has.bind(this);
      this.set = YAMLMap.YAMLMap.prototype.set.bind(this);
      this.tag = YAMLOMap.tag;
    }
    toJSON(_3, ctx) {
      if (!ctx)
        return super.toJSON(_3);
      const map = new Map;
      if (ctx?.onCreate)
        ctx.onCreate(map);
      for (const pair of this.items) {
        let key, value;
        if (identity.isPair(pair)) {
          key = toJS.toJS(pair.key, "", ctx);
          value = toJS.toJS(pair.value, key, ctx);
        } else {
          key = toJS.toJS(pair, "", ctx);
        }
        if (map.has(key))
          throw new Error("Ordered maps must not include duplicate keys");
        map.set(key, value);
      }
      return map;
    }
    static from(schema, iterable, ctx) {
      const pairs$1 = pairs.createPairs(schema, iterable, ctx);
      const omap2 = new this;
      omap2.items = pairs$1.items;
      return omap2;
    }
  }
  YAMLOMap.tag = "tag:yaml.org,2002:omap";
  var omap = {
    collection: "seq",
    identify: (value) => value instanceof Map,
    nodeClass: YAMLOMap,
    default: false,
    tag: "tag:yaml.org,2002:omap",
    resolve(seq, onError) {
      const pairs$1 = pairs.resolvePairs(seq, onError);
      const seenKeys = [];
      for (const { key } of pairs$1.items) {
        if (identity.isScalar(key)) {
          if (seenKeys.includes(key.value)) {
            onError(`Ordered maps must not include duplicate keys: ${key.value}`);
          } else {
            seenKeys.push(key.value);
          }
        }
      }
      return Object.assign(new YAMLOMap, pairs$1);
    },
    createNode: (schema, iterable, ctx) => YAMLOMap.from(schema, iterable, ctx)
  };
  exports.YAMLOMap = YAMLOMap;
  exports.omap = omap;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/schema/yaml-1.1/bool.js
var require_bool2 = __commonJS((exports) => {
  var Scalar = require_Scalar();
  function boolStringify({ value, source }, ctx) {
    const boolObj = value ? trueTag : falseTag;
    if (source && boolObj.test.test(source))
      return source;
    return value ? ctx.options.trueStr : ctx.options.falseStr;
  }
  var trueTag = {
    identify: (value) => value === true,
    default: true,
    tag: "tag:yaml.org,2002:bool",
    test: /^(?:Y|y|[Yy]es|YES|[Tt]rue|TRUE|[Oo]n|ON)$/,
    resolve: () => new Scalar.Scalar(true),
    stringify: boolStringify
  };
  var falseTag = {
    identify: (value) => value === false,
    default: true,
    tag: "tag:yaml.org,2002:bool",
    test: /^(?:N|n|[Nn]o|NO|[Ff]alse|FALSE|[Oo]ff|OFF)$/,
    resolve: () => new Scalar.Scalar(false),
    stringify: boolStringify
  };
  exports.falseTag = falseTag;
  exports.trueTag = trueTag;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/schema/yaml-1.1/float.js
var require_float2 = __commonJS((exports) => {
  var Scalar = require_Scalar();
  var stringifyNumber = require_stringifyNumber();
  var floatNaN = {
    identify: (value) => typeof value === "number",
    default: true,
    tag: "tag:yaml.org,2002:float",
    test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
    resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
    stringify: stringifyNumber.stringifyNumber
  };
  var floatExp = {
    identify: (value) => typeof value === "number",
    default: true,
    tag: "tag:yaml.org,2002:float",
    format: "EXP",
    test: /^[-+]?(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?[eE][-+]?[0-9]+$/,
    resolve: (str) => parseFloat(str.replace(/_/g, "")),
    stringify(node) {
      const num = Number(node.value);
      return isFinite(num) ? num.toExponential() : stringifyNumber.stringifyNumber(node);
    }
  };
  var float = {
    identify: (value) => typeof value === "number",
    default: true,
    tag: "tag:yaml.org,2002:float",
    test: /^[-+]?(?:[0-9][0-9_]*)?\.[0-9_]*$/,
    resolve(str) {
      const node = new Scalar.Scalar(parseFloat(str.replace(/_/g, "")));
      const dot = str.indexOf(".");
      if (dot !== -1) {
        const f3 = str.substring(dot + 1).replace(/_/g, "");
        if (f3[f3.length - 1] === "0")
          node.minFractionDigits = f3.length;
      }
      return node;
    },
    stringify: stringifyNumber.stringifyNumber
  };
  exports.float = float;
  exports.floatExp = floatExp;
  exports.floatNaN = floatNaN;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/schema/yaml-1.1/int.js
var require_int2 = __commonJS((exports) => {
  var stringifyNumber = require_stringifyNumber();
  var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
  function intResolve(str, offset, radix, { intAsBigInt }) {
    const sign = str[0];
    if (sign === "-" || sign === "+")
      offset += 1;
    str = str.substring(offset).replace(/_/g, "");
    if (intAsBigInt) {
      switch (radix) {
        case 2:
          str = `0b${str}`;
          break;
        case 8:
          str = `0o${str}`;
          break;
        case 16:
          str = `0x${str}`;
          break;
      }
      const n3 = BigInt(str);
      return sign === "-" ? BigInt(-1) * n3 : n3;
    }
    const n2 = parseInt(str, radix);
    return sign === "-" ? -1 * n2 : n2;
  }
  function intStringify(node, radix, prefix) {
    const { value } = node;
    if (intIdentify(value)) {
      const str = value.toString(radix);
      return value < 0 ? "-" + prefix + str.substr(1) : prefix + str;
    }
    return stringifyNumber.stringifyNumber(node);
  }
  var intBin = {
    identify: intIdentify,
    default: true,
    tag: "tag:yaml.org,2002:int",
    format: "BIN",
    test: /^[-+]?0b[0-1_]+$/,
    resolve: (str, _onError, opt) => intResolve(str, 2, 2, opt),
    stringify: (node) => intStringify(node, 2, "0b")
  };
  var intOct = {
    identify: intIdentify,
    default: true,
    tag: "tag:yaml.org,2002:int",
    format: "OCT",
    test: /^[-+]?0[0-7_]+$/,
    resolve: (str, _onError, opt) => intResolve(str, 1, 8, opt),
    stringify: (node) => intStringify(node, 8, "0")
  };
  var int = {
    identify: intIdentify,
    default: true,
    tag: "tag:yaml.org,2002:int",
    test: /^[-+]?[0-9][0-9_]*$/,
    resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
    stringify: stringifyNumber.stringifyNumber
  };
  var intHex = {
    identify: intIdentify,
    default: true,
    tag: "tag:yaml.org,2002:int",
    format: "HEX",
    test: /^[-+]?0x[0-9a-fA-F_]+$/,
    resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
    stringify: (node) => intStringify(node, 16, "0x")
  };
  exports.int = int;
  exports.intBin = intBin;
  exports.intHex = intHex;
  exports.intOct = intOct;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/schema/yaml-1.1/set.js
var require_set = __commonJS((exports) => {
  var identity = require_identity();
  var Pair = require_Pair();
  var YAMLMap = require_YAMLMap();

  class YAMLSet extends YAMLMap.YAMLMap {
    constructor(schema) {
      super(schema);
      this.tag = YAMLSet.tag;
    }
    add(key) {
      let pair;
      if (identity.isPair(key))
        pair = key;
      else if (key && typeof key === "object" && "key" in key && "value" in key && key.value === null)
        pair = new Pair.Pair(key.key, null);
      else
        pair = new Pair.Pair(key, null);
      const prev = YAMLMap.findPair(this.items, pair.key);
      if (!prev)
        this.items.push(pair);
    }
    get(key, keepPair) {
      const pair = YAMLMap.findPair(this.items, key);
      return !keepPair && identity.isPair(pair) ? identity.isScalar(pair.key) ? pair.key.value : pair.key : pair;
    }
    set(key, value) {
      if (typeof value !== "boolean")
        throw new Error(`Expected boolean value for set(key, value) in a YAML set, not ${typeof value}`);
      const prev = YAMLMap.findPair(this.items, key);
      if (prev && !value) {
        this.items.splice(this.items.indexOf(prev), 1);
      } else if (!prev && value) {
        this.items.push(new Pair.Pair(key));
      }
    }
    toJSON(_3, ctx) {
      return super.toJSON(_3, ctx, Set);
    }
    toString(ctx, onComment, onChompKeep) {
      if (!ctx)
        return JSON.stringify(this);
      if (this.hasAllNullValues(true))
        return super.toString(Object.assign({}, ctx, { allNullValues: true }), onComment, onChompKeep);
      else
        throw new Error("Set items must all have null values");
    }
    static from(schema, iterable, ctx) {
      const { replacer } = ctx;
      const set2 = new this(schema);
      if (iterable && Symbol.iterator in Object(iterable))
        for (let value of iterable) {
          if (typeof replacer === "function")
            value = replacer.call(iterable, value, value);
          set2.items.push(Pair.createPair(value, null, ctx));
        }
      return set2;
    }
  }
  YAMLSet.tag = "tag:yaml.org,2002:set";
  var set = {
    collection: "map",
    identify: (value) => value instanceof Set,
    nodeClass: YAMLSet,
    default: false,
    tag: "tag:yaml.org,2002:set",
    createNode: (schema, iterable, ctx) => YAMLSet.from(schema, iterable, ctx),
    resolve(map, onError) {
      if (identity.isMap(map)) {
        if (map.hasAllNullValues(true))
          return Object.assign(new YAMLSet, map);
        else
          onError("Set items must all have null values");
      } else
        onError("Expected a mapping for this tag");
      return map;
    }
  };
  exports.YAMLSet = YAMLSet;
  exports.set = set;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/schema/yaml-1.1/timestamp.js
var require_timestamp = __commonJS((exports) => {
  var stringifyNumber = require_stringifyNumber();
  function parseSexagesimal(str, asBigInt) {
    const sign = str[0];
    const parts = sign === "-" || sign === "+" ? str.substring(1) : str;
    const num = (n2) => asBigInt ? BigInt(n2) : Number(n2);
    const res = parts.replace(/_/g, "").split(":").reduce((res2, p) => res2 * num(60) + num(p), num(0));
    return sign === "-" ? num(-1) * res : res;
  }
  function stringifySexagesimal(node) {
    let { value } = node;
    let num = (n2) => n2;
    if (typeof value === "bigint")
      num = (n2) => BigInt(n2);
    else if (isNaN(value) || !isFinite(value))
      return stringifyNumber.stringifyNumber(node);
    let sign = "";
    if (value < 0) {
      sign = "-";
      value *= num(-1);
    }
    const _60 = num(60);
    const parts = [value % _60];
    if (value < 60) {
      parts.unshift(0);
    } else {
      value = (value - parts[0]) / _60;
      parts.unshift(value % _60);
      if (value >= 60) {
        value = (value - parts[0]) / _60;
        parts.unshift(value);
      }
    }
    return sign + parts.map((n2) => String(n2).padStart(2, "0")).join(":").replace(/000000\d*$/, "");
  }
  var intTime = {
    identify: (value) => typeof value === "bigint" || Number.isInteger(value),
    default: true,
    tag: "tag:yaml.org,2002:int",
    format: "TIME",
    test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+$/,
    resolve: (str, _onError, { intAsBigInt }) => parseSexagesimal(str, intAsBigInt),
    stringify: stringifySexagesimal
  };
  var floatTime = {
    identify: (value) => typeof value === "number",
    default: true,
    tag: "tag:yaml.org,2002:float",
    format: "TIME",
    test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\.[0-9_]*$/,
    resolve: (str) => parseSexagesimal(str, false),
    stringify: stringifySexagesimal
  };
  var timestamp = {
    identify: (value) => value instanceof Date,
    default: true,
    tag: "tag:yaml.org,2002:timestamp",
    test: RegExp("^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})" + "(?:" + "(?:t|T|[ \\t]+)" + "([0-9]{1,2}):([0-9]{1,2}):([0-9]{1,2}(\\.[0-9]+)?)" + "(?:[ \\t]*(Z|[-+][012]?[0-9](?::[0-9]{2})?))?" + ")?$"),
    resolve(str) {
      const match = str.match(timestamp.test);
      if (!match)
        throw new Error("!!timestamp expects a date, starting with yyyy-mm-dd");
      const [, year, month, day, hour, minute, second] = match.map(Number);
      const millisec = match[7] ? Number((match[7] + "00").substr(1, 3)) : 0;
      let date = Date.UTC(year, month - 1, day, hour || 0, minute || 0, second || 0, millisec);
      const tz = match[8];
      if (tz && tz !== "Z") {
        let d2 = parseSexagesimal(tz, false);
        if (Math.abs(d2) < 30)
          d2 *= 60;
        date -= 60000 * d2;
      }
      return new Date(date);
    },
    stringify: ({ value }) => value?.toISOString().replace(/(T00:00:00)?\.000Z$/, "") ?? ""
  };
  exports.floatTime = floatTime;
  exports.intTime = intTime;
  exports.timestamp = timestamp;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/schema/yaml-1.1/schema.js
var require_schema3 = __commonJS((exports) => {
  var map = require_map();
  var _null = require_null();
  var seq = require_seq();
  var string = require_string();
  var binary = require_binary();
  var bool = require_bool2();
  var float = require_float2();
  var int = require_int2();
  var merge = require_merge();
  var omap = require_omap();
  var pairs = require_pairs();
  var set = require_set();
  var timestamp = require_timestamp();
  var schema = [
    map.map,
    seq.seq,
    string.string,
    _null.nullTag,
    bool.trueTag,
    bool.falseTag,
    int.intBin,
    int.intOct,
    int.int,
    int.intHex,
    float.floatNaN,
    float.floatExp,
    float.float,
    binary.binary,
    merge.merge,
    omap.omap,
    pairs.pairs,
    set.set,
    timestamp.intTime,
    timestamp.floatTime,
    timestamp.timestamp
  ];
  exports.schema = schema;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/schema/tags.js
var require_tags = __commonJS((exports) => {
  var map = require_map();
  var _null = require_null();
  var seq = require_seq();
  var string = require_string();
  var bool = require_bool();
  var float = require_float();
  var int = require_int();
  var schema = require_schema();
  var schema$1 = require_schema2();
  var binary = require_binary();
  var merge = require_merge();
  var omap = require_omap();
  var pairs = require_pairs();
  var schema$2 = require_schema3();
  var set = require_set();
  var timestamp = require_timestamp();
  var schemas = new Map([
    ["core", schema.schema],
    ["failsafe", [map.map, seq.seq, string.string]],
    ["json", schema$1.schema],
    ["yaml11", schema$2.schema],
    ["yaml-1.1", schema$2.schema]
  ]);
  var tagsByName = {
    binary: binary.binary,
    bool: bool.boolTag,
    float: float.float,
    floatExp: float.floatExp,
    floatNaN: float.floatNaN,
    floatTime: timestamp.floatTime,
    int: int.int,
    intHex: int.intHex,
    intOct: int.intOct,
    intTime: timestamp.intTime,
    map: map.map,
    merge: merge.merge,
    null: _null.nullTag,
    omap: omap.omap,
    pairs: pairs.pairs,
    seq: seq.seq,
    set: set.set,
    timestamp: timestamp.timestamp
  };
  var coreKnownTags = {
    "tag:yaml.org,2002:binary": binary.binary,
    "tag:yaml.org,2002:merge": merge.merge,
    "tag:yaml.org,2002:omap": omap.omap,
    "tag:yaml.org,2002:pairs": pairs.pairs,
    "tag:yaml.org,2002:set": set.set,
    "tag:yaml.org,2002:timestamp": timestamp.timestamp
  };
  function getTags(customTags, schemaName, addMergeTag) {
    const schemaTags = schemas.get(schemaName);
    if (schemaTags && !customTags) {
      return addMergeTag && !schemaTags.includes(merge.merge) ? schemaTags.concat(merge.merge) : schemaTags.slice();
    }
    let tags = schemaTags;
    if (!tags) {
      if (Array.isArray(customTags))
        tags = [];
      else {
        const keys = Array.from(schemas.keys()).filter((key) => key !== "yaml11").map((key) => JSON.stringify(key)).join(", ");
        throw new Error(`Unknown schema "${schemaName}"; use one of ${keys} or define customTags array`);
      }
    }
    if (Array.isArray(customTags)) {
      for (const tag of customTags)
        tags = tags.concat(tag);
    } else if (typeof customTags === "function") {
      tags = customTags(tags.slice());
    }
    if (addMergeTag)
      tags = tags.concat(merge.merge);
    return tags.reduce((tags2, tag) => {
      const tagObj = typeof tag === "string" ? tagsByName[tag] : tag;
      if (!tagObj) {
        const tagName = JSON.stringify(tag);
        const keys = Object.keys(tagsByName).map((key) => JSON.stringify(key)).join(", ");
        throw new Error(`Unknown custom tag ${tagName}; use one of ${keys}`);
      }
      if (!tags2.includes(tagObj))
        tags2.push(tagObj);
      return tags2;
    }, []);
  }
  exports.coreKnownTags = coreKnownTags;
  exports.getTags = getTags;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/schema/Schema.js
var require_Schema = __commonJS((exports) => {
  var identity = require_identity();
  var map = require_map();
  var seq = require_seq();
  var string = require_string();
  var tags = require_tags();
  var sortMapEntriesByKey = (a2, b2) => a2.key < b2.key ? -1 : a2.key > b2.key ? 1 : 0;

  class Schema {
    constructor({ compat, customTags, merge, resolveKnownTags, schema, sortMapEntries, toStringDefaults }) {
      this.compat = Array.isArray(compat) ? tags.getTags(compat, "compat") : compat ? tags.getTags(null, compat) : null;
      this.name = typeof schema === "string" && schema || "core";
      this.knownTags = resolveKnownTags ? tags.coreKnownTags : {};
      this.tags = tags.getTags(customTags, this.name, merge);
      this.toStringOptions = toStringDefaults ?? null;
      Object.defineProperty(this, identity.MAP, { value: map.map });
      Object.defineProperty(this, identity.SCALAR, { value: string.string });
      Object.defineProperty(this, identity.SEQ, { value: seq.seq });
      this.sortMapEntries = typeof sortMapEntries === "function" ? sortMapEntries : sortMapEntries === true ? sortMapEntriesByKey : null;
    }
    clone() {
      const copy = Object.create(Schema.prototype, Object.getOwnPropertyDescriptors(this));
      copy.tags = this.tags.slice();
      return copy;
    }
  }
  exports.Schema = Schema;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/stringify/stringifyDocument.js
var require_stringifyDocument = __commonJS((exports) => {
  var identity = require_identity();
  var stringify = require_stringify();
  var stringifyComment = require_stringifyComment();
  function stringifyDocument(doc, options) {
    const lines = [];
    let hasDirectives = options.directives === true;
    if (options.directives !== false && doc.directives) {
      const dir = doc.directives.toString(doc);
      if (dir) {
        lines.push(dir);
        hasDirectives = true;
      } else if (doc.directives.docStart)
        hasDirectives = true;
    }
    if (hasDirectives)
      lines.push("---");
    const ctx = stringify.createStringifyContext(doc, options);
    const { commentString } = ctx.options;
    if (doc.commentBefore) {
      if (lines.length !== 1)
        lines.unshift("");
      const cs = commentString(doc.commentBefore);
      lines.unshift(stringifyComment.indentComment(cs, ""));
    }
    let chompKeep = false;
    let contentComment = null;
    if (doc.contents) {
      if (identity.isNode(doc.contents)) {
        if (doc.contents.spaceBefore && hasDirectives)
          lines.push("");
        if (doc.contents.commentBefore) {
          const cs = commentString(doc.contents.commentBefore);
          lines.push(stringifyComment.indentComment(cs, ""));
        }
        ctx.forceBlockIndent = !!doc.comment;
        contentComment = doc.contents.comment;
      }
      const onChompKeep = contentComment ? undefined : () => chompKeep = true;
      let body = stringify.stringify(doc.contents, ctx, () => contentComment = null, onChompKeep);
      if (contentComment)
        body += stringifyComment.lineComment(body, "", commentString(contentComment));
      if ((body[0] === "|" || body[0] === ">") && lines[lines.length - 1] === "---") {
        lines[lines.length - 1] = `--- ${body}`;
      } else
        lines.push(body);
    } else {
      lines.push(stringify.stringify(doc.contents, ctx));
    }
    if (doc.directives?.docEnd) {
      if (doc.comment) {
        const cs = commentString(doc.comment);
        if (cs.includes(`
`)) {
          lines.push("...");
          lines.push(stringifyComment.indentComment(cs, ""));
        } else {
          lines.push(`... ${cs}`);
        }
      } else {
        lines.push("...");
      }
    } else {
      let dc = doc.comment;
      if (dc && chompKeep)
        dc = dc.replace(/^\n+/, "");
      if (dc) {
        if ((!chompKeep || contentComment) && lines[lines.length - 1] !== "")
          lines.push("");
        lines.push(stringifyComment.indentComment(commentString(dc), ""));
      }
    }
    return lines.join(`
`) + `
`;
  }
  exports.stringifyDocument = stringifyDocument;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/doc/Document.js
var require_Document = __commonJS((exports) => {
  var Alias = require_Alias();
  var Collection = require_Collection();
  var identity = require_identity();
  var Pair = require_Pair();
  var toJS = require_toJS();
  var Schema = require_Schema();
  var stringifyDocument = require_stringifyDocument();
  var anchors = require_anchors();
  var applyReviver = require_applyReviver();
  var createNode = require_createNode();
  var directives = require_directives();

  class Document {
    constructor(value, replacer, options) {
      this.commentBefore = null;
      this.comment = null;
      this.errors = [];
      this.warnings = [];
      Object.defineProperty(this, identity.NODE_TYPE, { value: identity.DOC });
      let _replacer = null;
      if (typeof replacer === "function" || Array.isArray(replacer)) {
        _replacer = replacer;
      } else if (options === undefined && replacer) {
        options = replacer;
        replacer = undefined;
      }
      const opt = Object.assign({
        intAsBigInt: false,
        keepSourceTokens: false,
        logLevel: "warn",
        prettyErrors: true,
        strict: true,
        stringKeys: false,
        uniqueKeys: true,
        version: "1.2"
      }, options);
      this.options = opt;
      let { version } = opt;
      if (options?._directives) {
        this.directives = options._directives.atDocument();
        if (this.directives.yaml.explicit)
          version = this.directives.yaml.version;
      } else
        this.directives = new directives.Directives({ version });
      this.setSchema(version, options);
      this.contents = value === undefined ? null : this.createNode(value, _replacer, options);
    }
    clone() {
      const copy = Object.create(Document.prototype, {
        [identity.NODE_TYPE]: { value: identity.DOC }
      });
      copy.commentBefore = this.commentBefore;
      copy.comment = this.comment;
      copy.errors = this.errors.slice();
      copy.warnings = this.warnings.slice();
      copy.options = Object.assign({}, this.options);
      if (this.directives)
        copy.directives = this.directives.clone();
      copy.schema = this.schema.clone();
      copy.contents = identity.isNode(this.contents) ? this.contents.clone(copy.schema) : this.contents;
      if (this.range)
        copy.range = this.range.slice();
      return copy;
    }
    add(value) {
      if (assertCollection(this.contents))
        this.contents.add(value);
    }
    addIn(path, value) {
      if (assertCollection(this.contents))
        this.contents.addIn(path, value);
    }
    createAlias(node, name) {
      if (!node.anchor) {
        const prev = anchors.anchorNames(this);
        node.anchor = !name || prev.has(name) ? anchors.findNewAnchor(name || "a", prev) : name;
      }
      return new Alias.Alias(node.anchor);
    }
    createNode(value, replacer, options) {
      let _replacer = undefined;
      if (typeof replacer === "function") {
        value = replacer.call({ "": value }, "", value);
        _replacer = replacer;
      } else if (Array.isArray(replacer)) {
        const keyToStr = (v2) => typeof v2 === "number" || v2 instanceof String || v2 instanceof Number;
        const asStr = replacer.filter(keyToStr).map(String);
        if (asStr.length > 0)
          replacer = replacer.concat(asStr);
        _replacer = replacer;
      } else if (options === undefined && replacer) {
        options = replacer;
        replacer = undefined;
      }
      const { aliasDuplicateObjects, anchorPrefix, flow, keepUndefined, onTagObj, tag } = options ?? {};
      const { onAnchor, setAnchors, sourceObjects } = anchors.createNodeAnchors(this, anchorPrefix || "a");
      const ctx = {
        aliasDuplicateObjects: aliasDuplicateObjects ?? true,
        keepUndefined: keepUndefined ?? false,
        onAnchor,
        onTagObj,
        replacer: _replacer,
        schema: this.schema,
        sourceObjects
      };
      const node = createNode.createNode(value, tag, ctx);
      if (flow && identity.isCollection(node))
        node.flow = true;
      setAnchors();
      return node;
    }
    createPair(key, value, options = {}) {
      const k2 = this.createNode(key, null, options);
      const v2 = this.createNode(value, null, options);
      return new Pair.Pair(k2, v2);
    }
    delete(key) {
      return assertCollection(this.contents) ? this.contents.delete(key) : false;
    }
    deleteIn(path) {
      if (Collection.isEmptyPath(path)) {
        if (this.contents == null)
          return false;
        this.contents = null;
        return true;
      }
      return assertCollection(this.contents) ? this.contents.deleteIn(path) : false;
    }
    get(key, keepScalar) {
      return identity.isCollection(this.contents) ? this.contents.get(key, keepScalar) : undefined;
    }
    getIn(path, keepScalar) {
      if (Collection.isEmptyPath(path))
        return !keepScalar && identity.isScalar(this.contents) ? this.contents.value : this.contents;
      return identity.isCollection(this.contents) ? this.contents.getIn(path, keepScalar) : undefined;
    }
    has(key) {
      return identity.isCollection(this.contents) ? this.contents.has(key) : false;
    }
    hasIn(path) {
      if (Collection.isEmptyPath(path))
        return this.contents !== undefined;
      return identity.isCollection(this.contents) ? this.contents.hasIn(path) : false;
    }
    set(key, value) {
      if (this.contents == null) {
        this.contents = Collection.collectionFromPath(this.schema, [key], value);
      } else if (assertCollection(this.contents)) {
        this.contents.set(key, value);
      }
    }
    setIn(path, value) {
      if (Collection.isEmptyPath(path)) {
        this.contents = value;
      } else if (this.contents == null) {
        this.contents = Collection.collectionFromPath(this.schema, Array.from(path), value);
      } else if (assertCollection(this.contents)) {
        this.contents.setIn(path, value);
      }
    }
    setSchema(version, options = {}) {
      if (typeof version === "number")
        version = String(version);
      let opt;
      switch (version) {
        case "1.1":
          if (this.directives)
            this.directives.yaml.version = "1.1";
          else
            this.directives = new directives.Directives({ version: "1.1" });
          opt = { resolveKnownTags: false, schema: "yaml-1.1" };
          break;
        case "1.2":
        case "next":
          if (this.directives)
            this.directives.yaml.version = version;
          else
            this.directives = new directives.Directives({ version });
          opt = { resolveKnownTags: true, schema: "core" };
          break;
        case null:
          if (this.directives)
            delete this.directives;
          opt = null;
          break;
        default: {
          const sv = JSON.stringify(version);
          throw new Error(`Expected '1.1', '1.2' or null as first argument, but found: ${sv}`);
        }
      }
      if (options.schema instanceof Object)
        this.schema = options.schema;
      else if (opt)
        this.schema = new Schema.Schema(Object.assign(opt, options));
      else
        throw new Error(`With a null YAML version, the { schema: Schema } option is required`);
    }
    toJS({ json, jsonArg, mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
      const ctx = {
        anchors: new Map,
        doc: this,
        keep: !json,
        mapAsMap: mapAsMap === true,
        mapKeyWarned: false,
        maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
      };
      const res = toJS.toJS(this.contents, jsonArg ?? "", ctx);
      if (typeof onAnchor === "function")
        for (const { count, res: res2 } of ctx.anchors.values())
          onAnchor(res2, count);
      return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
    }
    toJSON(jsonArg, onAnchor) {
      return this.toJS({ json: true, jsonArg, mapAsMap: false, onAnchor });
    }
    toString(options = {}) {
      if (this.errors.length > 0)
        throw new Error("Document with errors cannot be stringified");
      if ("indent" in options && (!Number.isInteger(options.indent) || Number(options.indent) <= 0)) {
        const s2 = JSON.stringify(options.indent);
        throw new Error(`"indent" option must be a positive integer, not ${s2}`);
      }
      return stringifyDocument.stringifyDocument(this, options);
    }
  }
  function assertCollection(contents) {
    if (identity.isCollection(contents))
      return true;
    throw new Error("Expected a YAML collection as document contents");
  }
  exports.Document = Document;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/errors.js
var require_errors = __commonJS((exports) => {
  class YAMLError extends Error {
    constructor(name, pos, code, message) {
      super();
      this.name = name;
      this.code = code;
      this.message = message;
      this.pos = pos;
    }
  }

  class YAMLParseError extends YAMLError {
    constructor(pos, code, message) {
      super("YAMLParseError", pos, code, message);
    }
  }

  class YAMLWarning extends YAMLError {
    constructor(pos, code, message) {
      super("YAMLWarning", pos, code, message);
    }
  }
  var prettifyError = (src2, lc) => (error) => {
    if (error.pos[0] === -1)
      return;
    error.linePos = error.pos.map((pos) => lc.linePos(pos));
    const { line, col } = error.linePos[0];
    error.message += ` at line ${line}, column ${col}`;
    let ci = col - 1;
    let lineStr = src2.substring(lc.lineStarts[line - 1], lc.lineStarts[line]).replace(/[\n\r]+$/, "");
    if (ci >= 60 && lineStr.length > 80) {
      const trimStart = Math.min(ci - 39, lineStr.length - 79);
      lineStr = "…" + lineStr.substring(trimStart);
      ci -= trimStart - 1;
    }
    if (lineStr.length > 80)
      lineStr = lineStr.substring(0, 79) + "…";
    if (line > 1 && /^ *$/.test(lineStr.substring(0, ci))) {
      let prev = src2.substring(lc.lineStarts[line - 2], lc.lineStarts[line - 1]);
      if (prev.length > 80)
        prev = prev.substring(0, 79) + `…
`;
      lineStr = prev + lineStr;
    }
    if (/[^ ]/.test(lineStr)) {
      let count = 1;
      const end = error.linePos[1];
      if (end?.line === line && end.col > col) {
        count = Math.max(1, Math.min(end.col - col, 80 - ci));
      }
      const pointer = " ".repeat(ci) + "^".repeat(count);
      error.message += `:

${lineStr}
${pointer}
`;
    }
  };
  exports.YAMLError = YAMLError;
  exports.YAMLParseError = YAMLParseError;
  exports.YAMLWarning = YAMLWarning;
  exports.prettifyError = prettifyError;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/compose/resolve-props.js
var require_resolve_props = __commonJS((exports) => {
  function resolveProps(tokens, { flow, indicator, next, offset, onError, parentIndent, startOnNewline }) {
    let spaceBefore = false;
    let atNewline = startOnNewline;
    let hasSpace = startOnNewline;
    let comment = "";
    let commentSep = "";
    let hasNewline = false;
    let reqSpace = false;
    let tab = null;
    let anchor = null;
    let tag = null;
    let newlineAfterProp = null;
    let comma = null;
    let found = null;
    let start = null;
    for (const token of tokens) {
      if (reqSpace) {
        if (token.type !== "space" && token.type !== "newline" && token.type !== "comma")
          onError(token.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
        reqSpace = false;
      }
      if (tab) {
        if (atNewline && token.type !== "comment" && token.type !== "newline") {
          onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
        }
        tab = null;
      }
      switch (token.type) {
        case "space":
          if (!flow && (indicator !== "doc-start" || next?.type !== "flow-collection") && token.source.includes("\t")) {
            tab = token;
          }
          hasSpace = true;
          break;
        case "comment": {
          if (!hasSpace)
            onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
          const cb = token.source.substring(1) || " ";
          if (!comment)
            comment = cb;
          else
            comment += commentSep + cb;
          commentSep = "";
          atNewline = false;
          break;
        }
        case "newline":
          if (atNewline) {
            if (comment)
              comment += token.source;
            else if (!found || indicator !== "seq-item-ind")
              spaceBefore = true;
          } else
            commentSep += token.source;
          atNewline = true;
          hasNewline = true;
          if (anchor || tag)
            newlineAfterProp = token;
          hasSpace = true;
          break;
        case "anchor":
          if (anchor)
            onError(token, "MULTIPLE_ANCHORS", "A node can have at most one anchor");
          if (token.source.endsWith(":"))
            onError(token.offset + token.source.length - 1, "BAD_ALIAS", "Anchor ending in : is ambiguous", true);
          anchor = token;
          start ?? (start = token.offset);
          atNewline = false;
          hasSpace = false;
          reqSpace = true;
          break;
        case "tag": {
          if (tag)
            onError(token, "MULTIPLE_TAGS", "A node can have at most one tag");
          tag = token;
          start ?? (start = token.offset);
          atNewline = false;
          hasSpace = false;
          reqSpace = true;
          break;
        }
        case indicator:
          if (anchor || tag)
            onError(token, "BAD_PROP_ORDER", `Anchors and tags must be after the ${token.source} indicator`);
          if (found)
            onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.source} in ${flow ?? "collection"}`);
          found = token;
          atNewline = indicator === "seq-item-ind" || indicator === "explicit-key-ind";
          hasSpace = false;
          break;
        case "comma":
          if (flow) {
            if (comma)
              onError(token, "UNEXPECTED_TOKEN", `Unexpected , in ${flow}`);
            comma = token;
            atNewline = false;
            hasSpace = false;
            break;
          }
        default:
          onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.type} token`);
          atNewline = false;
          hasSpace = false;
      }
    }
    const last = tokens[tokens.length - 1];
    const end = last ? last.offset + last.source.length : offset;
    if (reqSpace && next && next.type !== "space" && next.type !== "newline" && next.type !== "comma" && (next.type !== "scalar" || next.source !== "")) {
      onError(next.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
    }
    if (tab && (atNewline && tab.indent <= parentIndent || next?.type === "block-map" || next?.type === "block-seq"))
      onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
    return {
      comma,
      found,
      spaceBefore,
      comment,
      hasNewline,
      anchor,
      tag,
      newlineAfterProp,
      end,
      start: start ?? end
    };
  }
  exports.resolveProps = resolveProps;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/compose/util-contains-newline.js
var require_util_contains_newline = __commonJS((exports) => {
  function containsNewline(key) {
    if (!key)
      return null;
    switch (key.type) {
      case "alias":
      case "scalar":
      case "double-quoted-scalar":
      case "single-quoted-scalar":
        if (key.source.includes(`
`))
          return true;
        if (key.end) {
          for (const st of key.end)
            if (st.type === "newline")
              return true;
        }
        return false;
      case "flow-collection":
        for (const it of key.items) {
          for (const st of it.start)
            if (st.type === "newline")
              return true;
          if (it.sep) {
            for (const st of it.sep)
              if (st.type === "newline")
                return true;
          }
          if (containsNewline(it.key) || containsNewline(it.value))
            return true;
        }
        return false;
      default:
        return true;
    }
  }
  exports.containsNewline = containsNewline;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/compose/util-flow-indent-check.js
var require_util_flow_indent_check = __commonJS((exports) => {
  var utilContainsNewline = require_util_contains_newline();
  function flowIndentCheck(indent, fc, onError) {
    if (fc?.type === "flow-collection") {
      const end = fc.end[0];
      if (end.indent === indent && (end.source === "]" || end.source === "}") && utilContainsNewline.containsNewline(fc)) {
        const msg = "Flow end indicator should be more indented than parent";
        onError(end, "BAD_INDENT", msg, true);
      }
    }
  }
  exports.flowIndentCheck = flowIndentCheck;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/compose/util-map-includes.js
var require_util_map_includes = __commonJS((exports) => {
  var identity = require_identity();
  function mapIncludes(ctx, items, search) {
    const { uniqueKeys } = ctx.options;
    if (uniqueKeys === false)
      return false;
    const isEqual = typeof uniqueKeys === "function" ? uniqueKeys : (a2, b2) => a2 === b2 || identity.isScalar(a2) && identity.isScalar(b2) && a2.value === b2.value;
    return items.some((pair) => isEqual(pair.key, search));
  }
  exports.mapIncludes = mapIncludes;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/compose/resolve-block-map.js
var require_resolve_block_map = __commonJS((exports) => {
  var Pair = require_Pair();
  var YAMLMap = require_YAMLMap();
  var resolveProps = require_resolve_props();
  var utilContainsNewline = require_util_contains_newline();
  var utilFlowIndentCheck = require_util_flow_indent_check();
  var utilMapIncludes = require_util_map_includes();
  var startColMsg = "All mapping items must start at the same column";
  function resolveBlockMap({ composeNode, composeEmptyNode }, ctx, bm, onError, tag) {
    const NodeClass = tag?.nodeClass ?? YAMLMap.YAMLMap;
    const map = new NodeClass(ctx.schema);
    if (ctx.atRoot)
      ctx.atRoot = false;
    let offset = bm.offset;
    let commentEnd = null;
    for (const collItem of bm.items) {
      const { start, key, sep: sep2, value } = collItem;
      const keyProps = resolveProps.resolveProps(start, {
        indicator: "explicit-key-ind",
        next: key ?? sep2?.[0],
        offset,
        onError,
        parentIndent: bm.indent,
        startOnNewline: true
      });
      const implicitKey = !keyProps.found;
      if (implicitKey) {
        if (key) {
          if (key.type === "block-seq")
            onError(offset, "BLOCK_AS_IMPLICIT_KEY", "A block sequence may not be used as an implicit map key");
          else if ("indent" in key && key.indent !== bm.indent)
            onError(offset, "BAD_INDENT", startColMsg);
        }
        if (!keyProps.anchor && !keyProps.tag && !sep2) {
          commentEnd = keyProps.end;
          if (keyProps.comment) {
            if (map.comment)
              map.comment += `
` + keyProps.comment;
            else
              map.comment = keyProps.comment;
          }
          continue;
        }
        if (keyProps.newlineAfterProp || utilContainsNewline.containsNewline(key)) {
          onError(key ?? start[start.length - 1], "MULTILINE_IMPLICIT_KEY", "Implicit keys need to be on a single line");
        }
      } else if (keyProps.found?.indent !== bm.indent) {
        onError(offset, "BAD_INDENT", startColMsg);
      }
      ctx.atKey = true;
      const keyStart = keyProps.end;
      const keyNode = key ? composeNode(ctx, key, keyProps, onError) : composeEmptyNode(ctx, keyStart, start, null, keyProps, onError);
      if (ctx.schema.compat)
        utilFlowIndentCheck.flowIndentCheck(bm.indent, key, onError);
      ctx.atKey = false;
      if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
        onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
      const valueProps = resolveProps.resolveProps(sep2 ?? [], {
        indicator: "map-value-ind",
        next: value,
        offset: keyNode.range[2],
        onError,
        parentIndent: bm.indent,
        startOnNewline: !key || key.type === "block-scalar"
      });
      offset = valueProps.end;
      if (valueProps.found) {
        if (implicitKey) {
          if (value?.type === "block-map" && !valueProps.hasNewline)
            onError(offset, "BLOCK_AS_IMPLICIT_KEY", "Nested mappings are not allowed in compact mappings");
          if (ctx.options.strict && keyProps.start < valueProps.found.offset - 1024)
            onError(keyNode.range, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit block mapping key");
        }
        const valueNode = value ? composeNode(ctx, value, valueProps, onError) : composeEmptyNode(ctx, offset, sep2, null, valueProps, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bm.indent, value, onError);
        offset = valueNode.range[2];
        const pair = new Pair.Pair(keyNode, valueNode);
        if (ctx.options.keepSourceTokens)
          pair.srcToken = collItem;
        map.items.push(pair);
      } else {
        if (implicitKey)
          onError(keyNode.range, "MISSING_CHAR", "Implicit map keys need to be followed by map values");
        if (valueProps.comment) {
          if (keyNode.comment)
            keyNode.comment += `
` + valueProps.comment;
          else
            keyNode.comment = valueProps.comment;
        }
        const pair = new Pair.Pair(keyNode);
        if (ctx.options.keepSourceTokens)
          pair.srcToken = collItem;
        map.items.push(pair);
      }
    }
    if (commentEnd && commentEnd < offset)
      onError(commentEnd, "IMPOSSIBLE", "Map comment with trailing content");
    map.range = [bm.offset, offset, commentEnd ?? offset];
    return map;
  }
  exports.resolveBlockMap = resolveBlockMap;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/compose/resolve-block-seq.js
var require_resolve_block_seq = __commonJS((exports) => {
  var YAMLSeq = require_YAMLSeq();
  var resolveProps = require_resolve_props();
  var utilFlowIndentCheck = require_util_flow_indent_check();
  function resolveBlockSeq({ composeNode, composeEmptyNode }, ctx, bs, onError, tag) {
    const NodeClass = tag?.nodeClass ?? YAMLSeq.YAMLSeq;
    const seq = new NodeClass(ctx.schema);
    if (ctx.atRoot)
      ctx.atRoot = false;
    if (ctx.atKey)
      ctx.atKey = false;
    let offset = bs.offset;
    let commentEnd = null;
    for (const { start, value } of bs.items) {
      const props = resolveProps.resolveProps(start, {
        indicator: "seq-item-ind",
        next: value,
        offset,
        onError,
        parentIndent: bs.indent,
        startOnNewline: true
      });
      if (!props.found) {
        if (props.anchor || props.tag || value) {
          if (value?.type === "block-seq")
            onError(props.end, "BAD_INDENT", "All sequence items must start at the same column");
          else
            onError(offset, "MISSING_CHAR", "Sequence item without - indicator");
        } else {
          commentEnd = props.end;
          if (props.comment)
            seq.comment = props.comment;
          continue;
        }
      }
      const node = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, start, null, props, onError);
      if (ctx.schema.compat)
        utilFlowIndentCheck.flowIndentCheck(bs.indent, value, onError);
      offset = node.range[2];
      seq.items.push(node);
    }
    seq.range = [bs.offset, offset, commentEnd ?? offset];
    return seq;
  }
  exports.resolveBlockSeq = resolveBlockSeq;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/compose/resolve-end.js
var require_resolve_end = __commonJS((exports) => {
  function resolveEnd(end, offset, reqSpace, onError) {
    let comment = "";
    if (end) {
      let hasSpace = false;
      let sep2 = "";
      for (const token of end) {
        const { source, type } = token;
        switch (type) {
          case "space":
            hasSpace = true;
            break;
          case "comment": {
            if (reqSpace && !hasSpace)
              onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
            const cb = source.substring(1) || " ";
            if (!comment)
              comment = cb;
            else
              comment += sep2 + cb;
            sep2 = "";
            break;
          }
          case "newline":
            if (comment)
              sep2 += source;
            hasSpace = true;
            break;
          default:
            onError(token, "UNEXPECTED_TOKEN", `Unexpected ${type} at node end`);
        }
        offset += source.length;
      }
    }
    return { comment, offset };
  }
  exports.resolveEnd = resolveEnd;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/compose/resolve-flow-collection.js
var require_resolve_flow_collection = __commonJS((exports) => {
  var identity = require_identity();
  var Pair = require_Pair();
  var YAMLMap = require_YAMLMap();
  var YAMLSeq = require_YAMLSeq();
  var resolveEnd = require_resolve_end();
  var resolveProps = require_resolve_props();
  var utilContainsNewline = require_util_contains_newline();
  var utilMapIncludes = require_util_map_includes();
  var blockMsg = "Block collections are not allowed within flow collections";
  var isBlock = (token) => token && (token.type === "block-map" || token.type === "block-seq");
  function resolveFlowCollection({ composeNode, composeEmptyNode }, ctx, fc, onError, tag) {
    const isMap = fc.start.source === "{";
    const fcName = isMap ? "flow map" : "flow sequence";
    const NodeClass = tag?.nodeClass ?? (isMap ? YAMLMap.YAMLMap : YAMLSeq.YAMLSeq);
    const coll = new NodeClass(ctx.schema);
    coll.flow = true;
    const atRoot = ctx.atRoot;
    if (atRoot)
      ctx.atRoot = false;
    if (ctx.atKey)
      ctx.atKey = false;
    let offset = fc.offset + fc.start.source.length;
    for (let i2 = 0;i2 < fc.items.length; ++i2) {
      const collItem = fc.items[i2];
      const { start, key, sep: sep2, value } = collItem;
      const props = resolveProps.resolveProps(start, {
        flow: fcName,
        indicator: "explicit-key-ind",
        next: key ?? sep2?.[0],
        offset,
        onError,
        parentIndent: fc.indent,
        startOnNewline: false
      });
      if (!props.found) {
        if (!props.anchor && !props.tag && !sep2 && !value) {
          if (i2 === 0 && props.comma)
            onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
          else if (i2 < fc.items.length - 1)
            onError(props.start, "UNEXPECTED_TOKEN", `Unexpected empty item in ${fcName}`);
          if (props.comment) {
            if (coll.comment)
              coll.comment += `
` + props.comment;
            else
              coll.comment = props.comment;
          }
          offset = props.end;
          continue;
        }
        if (!isMap && ctx.options.strict && utilContainsNewline.containsNewline(key))
          onError(key, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
      }
      if (i2 === 0) {
        if (props.comma)
          onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
      } else {
        if (!props.comma)
          onError(props.start, "MISSING_CHAR", `Missing , between ${fcName} items`);
        if (props.comment) {
          let prevItemComment = "";
          loop:
            for (const st of start) {
              switch (st.type) {
                case "comma":
                case "space":
                  break;
                case "comment":
                  prevItemComment = st.source.substring(1);
                  break loop;
                default:
                  break loop;
              }
            }
          if (prevItemComment) {
            let prev = coll.items[coll.items.length - 1];
            if (identity.isPair(prev))
              prev = prev.value ?? prev.key;
            if (prev.comment)
              prev.comment += `
` + prevItemComment;
            else
              prev.comment = prevItemComment;
            props.comment = props.comment.substring(prevItemComment.length + 1);
          }
        }
      }
      if (!isMap && !sep2 && !props.found) {
        const valueNode = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, sep2, null, props, onError);
        coll.items.push(valueNode);
        offset = valueNode.range[2];
        if (isBlock(value))
          onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
      } else {
        ctx.atKey = true;
        const keyStart = props.end;
        const keyNode = key ? composeNode(ctx, key, props, onError) : composeEmptyNode(ctx, keyStart, start, null, props, onError);
        if (isBlock(key))
          onError(keyNode.range, "BLOCK_IN_FLOW", blockMsg);
        ctx.atKey = false;
        const valueProps = resolveProps.resolveProps(sep2 ?? [], {
          flow: fcName,
          indicator: "map-value-ind",
          next: value,
          offset: keyNode.range[2],
          onError,
          parentIndent: fc.indent,
          startOnNewline: false
        });
        if (valueProps.found) {
          if (!isMap && !props.found && ctx.options.strict) {
            if (sep2)
              for (const st of sep2) {
                if (st === valueProps.found)
                  break;
                if (st.type === "newline") {
                  onError(st, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
                  break;
                }
              }
            if (props.start < valueProps.found.offset - 1024)
              onError(valueProps.found, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit flow sequence key");
          }
        } else if (value) {
          if ("source" in value && value.source?.[0] === ":")
            onError(value, "MISSING_CHAR", `Missing space after : in ${fcName}`);
          else
            onError(valueProps.start, "MISSING_CHAR", `Missing , or : between ${fcName} items`);
        }
        const valueNode = value ? composeNode(ctx, value, valueProps, onError) : valueProps.found ? composeEmptyNode(ctx, valueProps.end, sep2, null, valueProps, onError) : null;
        if (valueNode) {
          if (isBlock(value))
            onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
        } else if (valueProps.comment) {
          if (keyNode.comment)
            keyNode.comment += `
` + valueProps.comment;
          else
            keyNode.comment = valueProps.comment;
        }
        const pair = new Pair.Pair(keyNode, valueNode);
        if (ctx.options.keepSourceTokens)
          pair.srcToken = collItem;
        if (isMap) {
          const map = coll;
          if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
            onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
          map.items.push(pair);
        } else {
          const map = new YAMLMap.YAMLMap(ctx.schema);
          map.flow = true;
          map.items.push(pair);
          const endRange = (valueNode ?? keyNode).range;
          map.range = [keyNode.range[0], endRange[1], endRange[2]];
          coll.items.push(map);
        }
        offset = valueNode ? valueNode.range[2] : valueProps.end;
      }
    }
    const expectedEnd = isMap ? "}" : "]";
    const [ce2, ...ee] = fc.end;
    let cePos = offset;
    if (ce2?.source === expectedEnd)
      cePos = ce2.offset + ce2.source.length;
    else {
      const name = fcName[0].toUpperCase() + fcName.substring(1);
      const msg = atRoot ? `${name} must end with a ${expectedEnd}` : `${name} in block collection must be sufficiently indented and end with a ${expectedEnd}`;
      onError(offset, atRoot ? "MISSING_CHAR" : "BAD_INDENT", msg);
      if (ce2 && ce2.source.length !== 1)
        ee.unshift(ce2);
    }
    if (ee.length > 0) {
      const end = resolveEnd.resolveEnd(ee, cePos, ctx.options.strict, onError);
      if (end.comment) {
        if (coll.comment)
          coll.comment += `
` + end.comment;
        else
          coll.comment = end.comment;
      }
      coll.range = [fc.offset, cePos, end.offset];
    } else {
      coll.range = [fc.offset, cePos, cePos];
    }
    return coll;
  }
  exports.resolveFlowCollection = resolveFlowCollection;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/compose/compose-collection.js
var require_compose_collection = __commonJS((exports) => {
  var identity = require_identity();
  var Scalar = require_Scalar();
  var YAMLMap = require_YAMLMap();
  var YAMLSeq = require_YAMLSeq();
  var resolveBlockMap = require_resolve_block_map();
  var resolveBlockSeq = require_resolve_block_seq();
  var resolveFlowCollection = require_resolve_flow_collection();
  function resolveCollection(CN, ctx, token, onError, tagName, tag) {
    const coll = token.type === "block-map" ? resolveBlockMap.resolveBlockMap(CN, ctx, token, onError, tag) : token.type === "block-seq" ? resolveBlockSeq.resolveBlockSeq(CN, ctx, token, onError, tag) : resolveFlowCollection.resolveFlowCollection(CN, ctx, token, onError, tag);
    const Coll = coll.constructor;
    if (tagName === "!" || tagName === Coll.tagName) {
      coll.tag = Coll.tagName;
      return coll;
    }
    if (tagName)
      coll.tag = tagName;
    return coll;
  }
  function composeCollection(CN, ctx, token, props, onError) {
    const tagToken = props.tag;
    const tagName = !tagToken ? null : ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg));
    if (token.type === "block-seq") {
      const { anchor, newlineAfterProp: nl } = props;
      const lastProp = anchor && tagToken ? anchor.offset > tagToken.offset ? anchor : tagToken : anchor ?? tagToken;
      if (lastProp && (!nl || nl.offset < lastProp.offset)) {
        const message = "Missing newline after block sequence props";
        onError(lastProp, "MISSING_CHAR", message);
      }
    }
    const expType = token.type === "block-map" ? "map" : token.type === "block-seq" ? "seq" : token.start.source === "{" ? "map" : "seq";
    if (!tagToken || !tagName || tagName === "!" || tagName === YAMLMap.YAMLMap.tagName && expType === "map" || tagName === YAMLSeq.YAMLSeq.tagName && expType === "seq") {
      return resolveCollection(CN, ctx, token, onError, tagName);
    }
    let tag = ctx.schema.tags.find((t2) => t2.tag === tagName && t2.collection === expType);
    if (!tag) {
      const kt = ctx.schema.knownTags[tagName];
      if (kt?.collection === expType) {
        ctx.schema.tags.push(Object.assign({}, kt, { default: false }));
        tag = kt;
      } else {
        if (kt) {
          onError(tagToken, "BAD_COLLECTION_TYPE", `${kt.tag} used for ${expType} collection, but expects ${kt.collection ?? "scalar"}`, true);
        } else {
          onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, true);
        }
        return resolveCollection(CN, ctx, token, onError, tagName);
      }
    }
    const coll = resolveCollection(CN, ctx, token, onError, tagName, tag);
    const res = tag.resolve?.(coll, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg), ctx.options) ?? coll;
    const node = identity.isNode(res) ? res : new Scalar.Scalar(res);
    node.range = coll.range;
    node.tag = tagName;
    if (tag?.format)
      node.format = tag.format;
    return node;
  }
  exports.composeCollection = composeCollection;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/compose/resolve-block-scalar.js
var require_resolve_block_scalar = __commonJS((exports) => {
  var Scalar = require_Scalar();
  function resolveBlockScalar(ctx, scalar, onError) {
    const start = scalar.offset;
    const header = parseBlockScalarHeader(scalar, ctx.options.strict, onError);
    if (!header)
      return { value: "", type: null, comment: "", range: [start, start, start] };
    const type = header.mode === ">" ? Scalar.Scalar.BLOCK_FOLDED : Scalar.Scalar.BLOCK_LITERAL;
    const lines = scalar.source ? splitLines(scalar.source) : [];
    let chompStart = lines.length;
    for (let i2 = lines.length - 1;i2 >= 0; --i2) {
      const content = lines[i2][1];
      if (content === "" || content === "\r")
        chompStart = i2;
      else
        break;
    }
    if (chompStart === 0) {
      const value2 = header.chomp === "+" && lines.length > 0 ? `
`.repeat(Math.max(1, lines.length - 1)) : "";
      let end2 = start + header.length;
      if (scalar.source)
        end2 += scalar.source.length;
      return { value: value2, type, comment: header.comment, range: [start, end2, end2] };
    }
    let trimIndent = scalar.indent + header.indent;
    let offset = scalar.offset + header.length;
    let contentStart = 0;
    for (let i2 = 0;i2 < chompStart; ++i2) {
      const [indent, content] = lines[i2];
      if (content === "" || content === "\r") {
        if (header.indent === 0 && indent.length > trimIndent)
          trimIndent = indent.length;
      } else {
        if (indent.length < trimIndent) {
          const message = "Block scalars with more-indented leading empty lines must use an explicit indentation indicator";
          onError(offset + indent.length, "MISSING_CHAR", message);
        }
        if (header.indent === 0)
          trimIndent = indent.length;
        contentStart = i2;
        if (trimIndent === 0 && !ctx.atRoot) {
          const message = "Block scalar values in collections must be indented";
          onError(offset, "BAD_INDENT", message);
        }
        break;
      }
      offset += indent.length + content.length + 1;
    }
    for (let i2 = lines.length - 1;i2 >= chompStart; --i2) {
      if (lines[i2][0].length > trimIndent)
        chompStart = i2 + 1;
    }
    let value = "";
    let sep2 = "";
    let prevMoreIndented = false;
    for (let i2 = 0;i2 < contentStart; ++i2)
      value += lines[i2][0].slice(trimIndent) + `
`;
    for (let i2 = contentStart;i2 < chompStart; ++i2) {
      let [indent, content] = lines[i2];
      offset += indent.length + content.length + 1;
      const crlf = content[content.length - 1] === "\r";
      if (crlf)
        content = content.slice(0, -1);
      if (content && indent.length < trimIndent) {
        const src2 = header.indent ? "explicit indentation indicator" : "first line";
        const message = `Block scalar lines must not be less indented than their ${src2}`;
        onError(offset - content.length - (crlf ? 2 : 1), "BAD_INDENT", message);
        indent = "";
      }
      if (type === Scalar.Scalar.BLOCK_LITERAL) {
        value += sep2 + indent.slice(trimIndent) + content;
        sep2 = `
`;
      } else if (indent.length > trimIndent || content[0] === "\t") {
        if (sep2 === " ")
          sep2 = `
`;
        else if (!prevMoreIndented && sep2 === `
`)
          sep2 = `

`;
        value += sep2 + indent.slice(trimIndent) + content;
        sep2 = `
`;
        prevMoreIndented = true;
      } else if (content === "") {
        if (sep2 === `
`)
          value += `
`;
        else
          sep2 = `
`;
      } else {
        value += sep2 + content;
        sep2 = " ";
        prevMoreIndented = false;
      }
    }
    switch (header.chomp) {
      case "-":
        break;
      case "+":
        for (let i2 = chompStart;i2 < lines.length; ++i2)
          value += `
` + lines[i2][0].slice(trimIndent);
        if (value[value.length - 1] !== `
`)
          value += `
`;
        break;
      default:
        value += `
`;
    }
    const end = start + header.length + scalar.source.length;
    return { value, type, comment: header.comment, range: [start, end, end] };
  }
  function parseBlockScalarHeader({ offset, props }, strict, onError) {
    if (props[0].type !== "block-scalar-header") {
      onError(props[0], "IMPOSSIBLE", "Block scalar header not found");
      return null;
    }
    const { source } = props[0];
    const mode = source[0];
    let indent = 0;
    let chomp = "";
    let error = -1;
    for (let i2 = 1;i2 < source.length; ++i2) {
      const ch = source[i2];
      if (!chomp && (ch === "-" || ch === "+"))
        chomp = ch;
      else {
        const n2 = Number(ch);
        if (!indent && n2)
          indent = n2;
        else if (error === -1)
          error = offset + i2;
      }
    }
    if (error !== -1)
      onError(error, "UNEXPECTED_TOKEN", `Block scalar header includes extra characters: ${source}`);
    let hasSpace = false;
    let comment = "";
    let length = source.length;
    for (let i2 = 1;i2 < props.length; ++i2) {
      const token = props[i2];
      switch (token.type) {
        case "space":
          hasSpace = true;
        case "newline":
          length += token.source.length;
          break;
        case "comment":
          if (strict && !hasSpace) {
            const message = "Comments must be separated from other tokens by white space characters";
            onError(token, "MISSING_CHAR", message);
          }
          length += token.source.length;
          comment = token.source.substring(1);
          break;
        case "error":
          onError(token, "UNEXPECTED_TOKEN", token.message);
          length += token.source.length;
          break;
        default: {
          const message = `Unexpected token in block scalar header: ${token.type}`;
          onError(token, "UNEXPECTED_TOKEN", message);
          const ts = token.source;
          if (ts && typeof ts === "string")
            length += ts.length;
        }
      }
    }
    return { mode, indent, chomp, comment, length };
  }
  function splitLines(source) {
    const split = source.split(/\n( *)/);
    const first = split[0];
    const m2 = first.match(/^( *)/);
    const line0 = m2?.[1] ? [m2[1], first.slice(m2[1].length)] : ["", first];
    const lines = [line0];
    for (let i2 = 1;i2 < split.length; i2 += 2)
      lines.push([split[i2], split[i2 + 1]]);
    return lines;
  }
  exports.resolveBlockScalar = resolveBlockScalar;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/compose/resolve-flow-scalar.js
var require_resolve_flow_scalar = __commonJS((exports) => {
  var Scalar = require_Scalar();
  var resolveEnd = require_resolve_end();
  function resolveFlowScalar(scalar, strict, onError) {
    const { offset, type, source, end } = scalar;
    let _type;
    let value;
    const _onError = (rel, code, msg) => onError(offset + rel, code, msg);
    switch (type) {
      case "scalar":
        _type = Scalar.Scalar.PLAIN;
        value = plainValue(source, _onError);
        break;
      case "single-quoted-scalar":
        _type = Scalar.Scalar.QUOTE_SINGLE;
        value = singleQuotedValue(source, _onError);
        break;
      case "double-quoted-scalar":
        _type = Scalar.Scalar.QUOTE_DOUBLE;
        value = doubleQuotedValue(source, _onError);
        break;
      default:
        onError(scalar, "UNEXPECTED_TOKEN", `Expected a flow scalar value, but found: ${type}`);
        return {
          value: "",
          type: null,
          comment: "",
          range: [offset, offset + source.length, offset + source.length]
        };
    }
    const valueEnd = offset + source.length;
    const re = resolveEnd.resolveEnd(end, valueEnd, strict, onError);
    return {
      value,
      type: _type,
      comment: re.comment,
      range: [offset, valueEnd, re.offset]
    };
  }
  function plainValue(source, onError) {
    let badChar = "";
    switch (source[0]) {
      case "\t":
        badChar = "a tab character";
        break;
      case ",":
        badChar = "flow indicator character ,";
        break;
      case "%":
        badChar = "directive indicator character %";
        break;
      case "|":
      case ">": {
        badChar = `block scalar indicator ${source[0]}`;
        break;
      }
      case "@":
      case "`": {
        badChar = `reserved character ${source[0]}`;
        break;
      }
    }
    if (badChar)
      onError(0, "BAD_SCALAR_START", `Plain value cannot start with ${badChar}`);
    return foldLines(source);
  }
  function singleQuotedValue(source, onError) {
    if (source[source.length - 1] !== "'" || source.length === 1)
      onError(source.length, "MISSING_CHAR", "Missing closing 'quote");
    return foldLines(source.slice(1, -1)).replace(/''/g, "'");
  }
  function foldLines(source) {
    let first, line;
    try {
      first = new RegExp(`(.*?)(?<![ 	])[ 	]*\r?
`, "sy");
      line = new RegExp(`[ 	]*(.*?)(?:(?<![ 	])[ 	]*)?\r?
`, "sy");
    } catch {
      first = /(.*?)[ \t]*\r?\n/sy;
      line = /[ \t]*(.*?)[ \t]*\r?\n/sy;
    }
    let match = first.exec(source);
    if (!match)
      return source;
    let res = match[1];
    let sep2 = " ";
    let pos = first.lastIndex;
    line.lastIndex = pos;
    while (match = line.exec(source)) {
      if (match[1] === "") {
        if (sep2 === `
`)
          res += sep2;
        else
          sep2 = `
`;
      } else {
        res += sep2 + match[1];
        sep2 = " ";
      }
      pos = line.lastIndex;
    }
    const last = /[ \t]*(.*)/sy;
    last.lastIndex = pos;
    match = last.exec(source);
    return res + sep2 + (match?.[1] ?? "");
  }
  function doubleQuotedValue(source, onError) {
    let res = "";
    for (let i2 = 1;i2 < source.length - 1; ++i2) {
      const ch = source[i2];
      if (ch === "\r" && source[i2 + 1] === `
`)
        continue;
      if (ch === `
`) {
        const { fold, offset } = foldNewline(source, i2);
        res += fold;
        i2 = offset;
      } else if (ch === "\\") {
        let next = source[++i2];
        const cc = escapeCodes[next];
        if (cc)
          res += cc;
        else if (next === `
`) {
          next = source[i2 + 1];
          while (next === " " || next === "\t")
            next = source[++i2 + 1];
        } else if (next === "\r" && source[i2 + 1] === `
`) {
          next = source[++i2 + 1];
          while (next === " " || next === "\t")
            next = source[++i2 + 1];
        } else if (next === "x" || next === "u" || next === "U") {
          const length = { x: 2, u: 4, U: 8 }[next];
          res += parseCharCode(source, i2 + 1, length, onError);
          i2 += length;
        } else {
          const raw = source.substr(i2 - 1, 2);
          onError(i2 - 1, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
          res += raw;
        }
      } else if (ch === " " || ch === "\t") {
        const wsStart = i2;
        let next = source[i2 + 1];
        while (next === " " || next === "\t")
          next = source[++i2 + 1];
        if (next !== `
` && !(next === "\r" && source[i2 + 2] === `
`))
          res += i2 > wsStart ? source.slice(wsStart, i2 + 1) : ch;
      } else {
        res += ch;
      }
    }
    if (source[source.length - 1] !== '"' || source.length === 1)
      onError(source.length, "MISSING_CHAR", 'Missing closing "quote');
    return res;
  }
  function foldNewline(source, offset) {
    let fold = "";
    let ch = source[offset + 1];
    while (ch === " " || ch === "\t" || ch === `
` || ch === "\r") {
      if (ch === "\r" && source[offset + 2] !== `
`)
        break;
      if (ch === `
`)
        fold += `
`;
      offset += 1;
      ch = source[offset + 1];
    }
    if (!fold)
      fold = " ";
    return { fold, offset };
  }
  var escapeCodes = {
    "0": "\x00",
    a: "\x07",
    b: "\b",
    e: "\x1B",
    f: "\f",
    n: `
`,
    r: "\r",
    t: "\t",
    v: "\v",
    N: "",
    _: " ",
    L: "\u2028",
    P: "\u2029",
    " ": " ",
    '"': '"',
    "/": "/",
    "\\": "\\",
    "\t": "\t"
  };
  function parseCharCode(source, offset, length, onError) {
    const cc = source.substr(offset, length);
    const ok = cc.length === length && /^[0-9a-fA-F]+$/.test(cc);
    const code = ok ? parseInt(cc, 16) : NaN;
    if (isNaN(code)) {
      const raw = source.substr(offset - 2, length + 2);
      onError(offset - 2, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
      return raw;
    }
    return String.fromCodePoint(code);
  }
  exports.resolveFlowScalar = resolveFlowScalar;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/compose/compose-scalar.js
var require_compose_scalar = __commonJS((exports) => {
  var identity = require_identity();
  var Scalar = require_Scalar();
  var resolveBlockScalar = require_resolve_block_scalar();
  var resolveFlowScalar = require_resolve_flow_scalar();
  function composeScalar(ctx, token, tagToken, onError) {
    const { value, type, comment, range } = token.type === "block-scalar" ? resolveBlockScalar.resolveBlockScalar(ctx, token, onError) : resolveFlowScalar.resolveFlowScalar(token, ctx.options.strict, onError);
    const tagName = tagToken ? ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg)) : null;
    let tag;
    if (ctx.options.stringKeys && ctx.atKey) {
      tag = ctx.schema[identity.SCALAR];
    } else if (tagName)
      tag = findScalarTagByName(ctx.schema, value, tagName, tagToken, onError);
    else if (token.type === "scalar")
      tag = findScalarTagByTest(ctx, value, token, onError);
    else
      tag = ctx.schema[identity.SCALAR];
    let scalar;
    try {
      const res = tag.resolve(value, (msg) => onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg), ctx.options);
      scalar = identity.isScalar(res) ? res : new Scalar.Scalar(res);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg);
      scalar = new Scalar.Scalar(value);
    }
    scalar.range = range;
    scalar.source = value;
    if (type)
      scalar.type = type;
    if (tagName)
      scalar.tag = tagName;
    if (tag.format)
      scalar.format = tag.format;
    if (comment)
      scalar.comment = comment;
    return scalar;
  }
  function findScalarTagByName(schema, value, tagName, tagToken, onError) {
    if (tagName === "!")
      return schema[identity.SCALAR];
    const matchWithTest = [];
    for (const tag of schema.tags) {
      if (!tag.collection && tag.tag === tagName) {
        if (tag.default && tag.test)
          matchWithTest.push(tag);
        else
          return tag;
      }
    }
    for (const tag of matchWithTest)
      if (tag.test?.test(value))
        return tag;
    const kt = schema.knownTags[tagName];
    if (kt && !kt.collection) {
      schema.tags.push(Object.assign({}, kt, { default: false, test: undefined }));
      return kt;
    }
    onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, tagName !== "tag:yaml.org,2002:str");
    return schema[identity.SCALAR];
  }
  function findScalarTagByTest({ atKey, directives, schema }, value, token, onError) {
    const tag = schema.tags.find((tag2) => (tag2.default === true || atKey && tag2.default === "key") && tag2.test?.test(value)) || schema[identity.SCALAR];
    if (schema.compat) {
      const compat = schema.compat.find((tag2) => tag2.default && tag2.test?.test(value)) ?? schema[identity.SCALAR];
      if (tag.tag !== compat.tag) {
        const ts = directives.tagString(tag.tag);
        const cs = directives.tagString(compat.tag);
        const msg = `Value may be parsed as either ${ts} or ${cs}`;
        onError(token, "TAG_RESOLVE_FAILED", msg, true);
      }
    }
    return tag;
  }
  exports.composeScalar = composeScalar;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/compose/util-empty-scalar-position.js
var require_util_empty_scalar_position = __commonJS((exports) => {
  function emptyScalarPosition(offset, before, pos) {
    if (before) {
      pos ?? (pos = before.length);
      for (let i2 = pos - 1;i2 >= 0; --i2) {
        let st = before[i2];
        switch (st.type) {
          case "space":
          case "comment":
          case "newline":
            offset -= st.source.length;
            continue;
        }
        st = before[++i2];
        while (st?.type === "space") {
          offset += st.source.length;
          st = before[++i2];
        }
        break;
      }
    }
    return offset;
  }
  exports.emptyScalarPosition = emptyScalarPosition;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/compose/compose-node.js
var require_compose_node = __commonJS((exports) => {
  var Alias = require_Alias();
  var identity = require_identity();
  var composeCollection = require_compose_collection();
  var composeScalar = require_compose_scalar();
  var resolveEnd = require_resolve_end();
  var utilEmptyScalarPosition = require_util_empty_scalar_position();
  var CN = { composeNode, composeEmptyNode };
  function composeNode(ctx, token, props, onError) {
    const atKey = ctx.atKey;
    const { spaceBefore, comment, anchor, tag } = props;
    let node;
    let isSrcToken = true;
    switch (token.type) {
      case "alias":
        node = composeAlias(ctx, token, onError);
        if (anchor || tag)
          onError(token, "ALIAS_PROPS", "An alias node must not specify any properties");
        break;
      case "scalar":
      case "single-quoted-scalar":
      case "double-quoted-scalar":
      case "block-scalar":
        node = composeScalar.composeScalar(ctx, token, tag, onError);
        if (anchor)
          node.anchor = anchor.source.substring(1);
        break;
      case "block-map":
      case "block-seq":
      case "flow-collection":
        try {
          node = composeCollection.composeCollection(CN, ctx, token, props, onError);
          if (anchor)
            node.anchor = anchor.source.substring(1);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          onError(token, "RESOURCE_EXHAUSTION", message);
        }
        break;
      default: {
        const message = token.type === "error" ? token.message : `Unsupported token (type: ${token.type})`;
        onError(token, "UNEXPECTED_TOKEN", message);
        isSrcToken = false;
      }
    }
    node ?? (node = composeEmptyNode(ctx, token.offset, undefined, null, props, onError));
    if (anchor && node.anchor === "")
      onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
    if (atKey && ctx.options.stringKeys && (!identity.isScalar(node) || typeof node.value !== "string" || node.tag && node.tag !== "tag:yaml.org,2002:str")) {
      const msg = "With stringKeys, all keys must be strings";
      onError(tag ?? token, "NON_STRING_KEY", msg);
    }
    if (spaceBefore)
      node.spaceBefore = true;
    if (comment) {
      if (token.type === "scalar" && token.source === "")
        node.comment = comment;
      else
        node.commentBefore = comment;
    }
    if (ctx.options.keepSourceTokens && isSrcToken)
      node.srcToken = token;
    return node;
  }
  function composeEmptyNode(ctx, offset, before, pos, { spaceBefore, comment, anchor, tag, end }, onError) {
    const token = {
      type: "scalar",
      offset: utilEmptyScalarPosition.emptyScalarPosition(offset, before, pos),
      indent: -1,
      source: ""
    };
    const node = composeScalar.composeScalar(ctx, token, tag, onError);
    if (anchor) {
      node.anchor = anchor.source.substring(1);
      if (node.anchor === "")
        onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
    }
    if (spaceBefore)
      node.spaceBefore = true;
    if (comment) {
      node.comment = comment;
      node.range[2] = end;
    }
    return node;
  }
  function composeAlias({ options }, { offset, source, end }, onError) {
    const alias = new Alias.Alias(source.substring(1));
    if (alias.source === "")
      onError(offset, "BAD_ALIAS", "Alias cannot be an empty string");
    if (alias.source.endsWith(":"))
      onError(offset + source.length - 1, "BAD_ALIAS", "Alias ending in : is ambiguous", true);
    const valueEnd = offset + source.length;
    const re = resolveEnd.resolveEnd(end, valueEnd, options.strict, onError);
    alias.range = [offset, valueEnd, re.offset];
    if (re.comment)
      alias.comment = re.comment;
    return alias;
  }
  exports.composeEmptyNode = composeEmptyNode;
  exports.composeNode = composeNode;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/compose/compose-doc.js
var require_compose_doc = __commonJS((exports) => {
  var Document = require_Document();
  var composeNode = require_compose_node();
  var resolveEnd = require_resolve_end();
  var resolveProps = require_resolve_props();
  function composeDoc(options, directives, { offset, start, value, end }, onError) {
    const opts = Object.assign({ _directives: directives }, options);
    const doc = new Document.Document(undefined, opts);
    const ctx = {
      atKey: false,
      atRoot: true,
      directives: doc.directives,
      options: doc.options,
      schema: doc.schema
    };
    const props = resolveProps.resolveProps(start, {
      indicator: "doc-start",
      next: value ?? end?.[0],
      offset,
      onError,
      parentIndent: 0,
      startOnNewline: true
    });
    if (props.found) {
      doc.directives.docStart = true;
      if (value && (value.type === "block-map" || value.type === "block-seq") && !props.hasNewline)
        onError(props.end, "MISSING_CHAR", "Block collection cannot start on same line with directives-end marker");
    }
    doc.contents = value ? composeNode.composeNode(ctx, value, props, onError) : composeNode.composeEmptyNode(ctx, props.end, start, null, props, onError);
    const contentEnd = doc.contents.range[2];
    const re = resolveEnd.resolveEnd(end, contentEnd, false, onError);
    if (re.comment)
      doc.comment = re.comment;
    doc.range = [offset, contentEnd, re.offset];
    return doc;
  }
  exports.composeDoc = composeDoc;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/compose/composer.js
var require_composer = __commonJS((exports) => {
  var node_process = __require("process");
  var directives = require_directives();
  var Document = require_Document();
  var errors = require_errors();
  var identity = require_identity();
  var composeDoc = require_compose_doc();
  var resolveEnd = require_resolve_end();
  function getErrorPos(src2) {
    if (typeof src2 === "number")
      return [src2, src2 + 1];
    if (Array.isArray(src2))
      return src2.length === 2 ? src2 : [src2[0], src2[1]];
    const { offset, source } = src2;
    return [offset, offset + (typeof source === "string" ? source.length : 1)];
  }
  function parsePrelude(prelude) {
    let comment = "";
    let atComment = false;
    let afterEmptyLine = false;
    for (let i2 = 0;i2 < prelude.length; ++i2) {
      const source = prelude[i2];
      switch (source[0]) {
        case "#":
          comment += (comment === "" ? "" : afterEmptyLine ? `

` : `
`) + (source.substring(1) || " ");
          atComment = true;
          afterEmptyLine = false;
          break;
        case "%":
          if (prelude[i2 + 1]?.[0] !== "#")
            i2 += 1;
          atComment = false;
          break;
        default:
          if (!atComment)
            afterEmptyLine = true;
          atComment = false;
      }
    }
    return { comment, afterEmptyLine };
  }

  class Composer {
    constructor(options = {}) {
      this.doc = null;
      this.atDirectives = false;
      this.prelude = [];
      this.errors = [];
      this.warnings = [];
      this.onError = (source, code, message, warning) => {
        const pos = getErrorPos(source);
        if (warning)
          this.warnings.push(new errors.YAMLWarning(pos, code, message));
        else
          this.errors.push(new errors.YAMLParseError(pos, code, message));
      };
      this.directives = new directives.Directives({ version: options.version || "1.2" });
      this.options = options;
    }
    decorate(doc, afterDoc) {
      const { comment, afterEmptyLine } = parsePrelude(this.prelude);
      if (comment) {
        const dc = doc.contents;
        if (afterDoc) {
          doc.comment = doc.comment ? `${doc.comment}
${comment}` : comment;
        } else if (afterEmptyLine || doc.directives.docStart || !dc) {
          doc.commentBefore = comment;
        } else if (identity.isCollection(dc) && !dc.flow && dc.items.length > 0) {
          let it = dc.items[0];
          if (identity.isPair(it))
            it = it.key;
          const cb = it.commentBefore;
          it.commentBefore = cb ? `${comment}
${cb}` : comment;
        } else {
          const cb = dc.commentBefore;
          dc.commentBefore = cb ? `${comment}
${cb}` : comment;
        }
      }
      if (afterDoc) {
        Array.prototype.push.apply(doc.errors, this.errors);
        Array.prototype.push.apply(doc.warnings, this.warnings);
      } else {
        doc.errors = this.errors;
        doc.warnings = this.warnings;
      }
      this.prelude = [];
      this.errors = [];
      this.warnings = [];
    }
    streamInfo() {
      return {
        comment: parsePrelude(this.prelude).comment,
        directives: this.directives,
        errors: this.errors,
        warnings: this.warnings
      };
    }
    *compose(tokens, forceDoc = false, endOffset = -1) {
      for (const token of tokens)
        yield* this.next(token);
      yield* this.end(forceDoc, endOffset);
    }
    *next(token) {
      if (node_process.env.LOG_STREAM)
        console.dir(token, { depth: null });
      switch (token.type) {
        case "directive":
          this.directives.add(token.source, (offset, message, warning) => {
            const pos = getErrorPos(token);
            pos[0] += offset;
            this.onError(pos, "BAD_DIRECTIVE", message, warning);
          });
          this.prelude.push(token.source);
          this.atDirectives = true;
          break;
        case "document": {
          const doc = composeDoc.composeDoc(this.options, this.directives, token, this.onError);
          if (this.atDirectives && !doc.directives.docStart)
            this.onError(token, "MISSING_CHAR", "Missing directives-end/doc-start indicator line");
          this.decorate(doc, false);
          if (this.doc)
            yield this.doc;
          this.doc = doc;
          this.atDirectives = false;
          break;
        }
        case "byte-order-mark":
        case "space":
          break;
        case "comment":
        case "newline":
          this.prelude.push(token.source);
          break;
        case "error": {
          const msg = token.source ? `${token.message}: ${JSON.stringify(token.source)}` : token.message;
          const error = new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg);
          if (this.atDirectives || !this.doc)
            this.errors.push(error);
          else
            this.doc.errors.push(error);
          break;
        }
        case "doc-end": {
          if (!this.doc) {
            const msg = "Unexpected doc-end without preceding document";
            this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg));
            break;
          }
          this.doc.directives.docEnd = true;
          const end = resolveEnd.resolveEnd(token.end, token.offset + token.source.length, this.doc.options.strict, this.onError);
          this.decorate(this.doc, true);
          if (end.comment) {
            const dc = this.doc.comment;
            this.doc.comment = dc ? `${dc}
${end.comment}` : end.comment;
          }
          this.doc.range[2] = end.offset;
          break;
        }
        default:
          this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", `Unsupported token ${token.type}`));
      }
    }
    *end(forceDoc = false, endOffset = -1) {
      if (this.doc) {
        this.decorate(this.doc, true);
        yield this.doc;
        this.doc = null;
      } else if (forceDoc) {
        const opts = Object.assign({ _directives: this.directives }, this.options);
        const doc = new Document.Document(undefined, opts);
        if (this.atDirectives)
          this.onError(endOffset, "MISSING_CHAR", "Missing directives-end indicator line");
        doc.range = [0, endOffset, endOffset];
        this.decorate(doc, false);
        yield doc;
      }
    }
  }
  exports.Composer = Composer;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/parse/cst-scalar.js
var require_cst_scalar = __commonJS((exports) => {
  var resolveBlockScalar = require_resolve_block_scalar();
  var resolveFlowScalar = require_resolve_flow_scalar();
  var errors = require_errors();
  var stringifyString = require_stringifyString();
  function resolveAsScalar(token, strict = true, onError) {
    if (token) {
      const _onError = (pos, code, message) => {
        const offset = typeof pos === "number" ? pos : Array.isArray(pos) ? pos[0] : pos.offset;
        if (onError)
          onError(offset, code, message);
        else
          throw new errors.YAMLParseError([offset, offset + 1], code, message);
      };
      switch (token.type) {
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
          return resolveFlowScalar.resolveFlowScalar(token, strict, _onError);
        case "block-scalar":
          return resolveBlockScalar.resolveBlockScalar({ options: { strict } }, token, _onError);
      }
    }
    return null;
  }
  function createScalarToken(value, context) {
    const { implicitKey = false, indent, inFlow = false, offset = -1, type = "PLAIN" } = context;
    const source = stringifyString.stringifyString({ type, value }, {
      implicitKey,
      indent: indent > 0 ? " ".repeat(indent) : "",
      inFlow,
      options: { blockQuote: true, lineWidth: -1 }
    });
    const end = context.end ?? [
      { type: "newline", offset: -1, indent, source: `
` }
    ];
    switch (source[0]) {
      case "|":
      case ">": {
        const he2 = source.indexOf(`
`);
        const head = source.substring(0, he2);
        const body = source.substring(he2 + 1) + `
`;
        const props = [
          { type: "block-scalar-header", offset, indent, source: head }
        ];
        if (!addEndtoBlockProps(props, end))
          props.push({ type: "newline", offset: -1, indent, source: `
` });
        return { type: "block-scalar", offset, indent, props, source: body };
      }
      case '"':
        return { type: "double-quoted-scalar", offset, indent, source, end };
      case "'":
        return { type: "single-quoted-scalar", offset, indent, source, end };
      default:
        return { type: "scalar", offset, indent, source, end };
    }
  }
  function setScalarValue(token, value, context = {}) {
    let { afterKey = false, implicitKey = false, inFlow = false, type } = context;
    let indent = "indent" in token ? token.indent : null;
    if (afterKey && typeof indent === "number")
      indent += 2;
    if (!type)
      switch (token.type) {
        case "single-quoted-scalar":
          type = "QUOTE_SINGLE";
          break;
        case "double-quoted-scalar":
          type = "QUOTE_DOUBLE";
          break;
        case "block-scalar": {
          const header = token.props[0];
          if (header.type !== "block-scalar-header")
            throw new Error("Invalid block scalar header");
          type = header.source[0] === ">" ? "BLOCK_FOLDED" : "BLOCK_LITERAL";
          break;
        }
        default:
          type = "PLAIN";
      }
    const source = stringifyString.stringifyString({ type, value }, {
      implicitKey: implicitKey || indent === null,
      indent: indent !== null && indent > 0 ? " ".repeat(indent) : "",
      inFlow,
      options: { blockQuote: true, lineWidth: -1 }
    });
    switch (source[0]) {
      case "|":
      case ">":
        setBlockScalarValue(token, source);
        break;
      case '"':
        setFlowScalarValue(token, source, "double-quoted-scalar");
        break;
      case "'":
        setFlowScalarValue(token, source, "single-quoted-scalar");
        break;
      default:
        setFlowScalarValue(token, source, "scalar");
    }
  }
  function setBlockScalarValue(token, source) {
    const he2 = source.indexOf(`
`);
    const head = source.substring(0, he2);
    const body = source.substring(he2 + 1) + `
`;
    if (token.type === "block-scalar") {
      const header = token.props[0];
      if (header.type !== "block-scalar-header")
        throw new Error("Invalid block scalar header");
      header.source = head;
      token.source = body;
    } else {
      const { offset } = token;
      const indent = "indent" in token ? token.indent : -1;
      const props = [
        { type: "block-scalar-header", offset, indent, source: head }
      ];
      if (!addEndtoBlockProps(props, "end" in token ? token.end : undefined))
        props.push({ type: "newline", offset: -1, indent, source: `
` });
      for (const key of Object.keys(token))
        if (key !== "type" && key !== "offset")
          delete token[key];
      Object.assign(token, { type: "block-scalar", indent, props, source: body });
    }
  }
  function addEndtoBlockProps(props, end) {
    if (end)
      for (const st of end)
        switch (st.type) {
          case "space":
          case "comment":
            props.push(st);
            break;
          case "newline":
            props.push(st);
            return true;
        }
    return false;
  }
  function setFlowScalarValue(token, source, type) {
    switch (token.type) {
      case "scalar":
      case "double-quoted-scalar":
      case "single-quoted-scalar":
        token.type = type;
        token.source = source;
        break;
      case "block-scalar": {
        const end = token.props.slice(1);
        let oa = source.length;
        if (token.props[0].type === "block-scalar-header")
          oa -= token.props[0].source.length;
        for (const tok of end)
          tok.offset += oa;
        delete token.props;
        Object.assign(token, { type, source, end });
        break;
      }
      case "block-map":
      case "block-seq": {
        const offset = token.offset + source.length;
        const nl = { type: "newline", offset, indent: token.indent, source: `
` };
        delete token.items;
        Object.assign(token, { type, source, end: [nl] });
        break;
      }
      default: {
        const indent = "indent" in token ? token.indent : -1;
        const end = "end" in token && Array.isArray(token.end) ? token.end.filter((st) => st.type === "space" || st.type === "comment" || st.type === "newline") : [];
        for (const key of Object.keys(token))
          if (key !== "type" && key !== "offset")
            delete token[key];
        Object.assign(token, { type, indent, source, end });
      }
    }
  }
  exports.createScalarToken = createScalarToken;
  exports.resolveAsScalar = resolveAsScalar;
  exports.setScalarValue = setScalarValue;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/parse/cst-stringify.js
var require_cst_stringify = __commonJS((exports) => {
  var stringify = (cst) => ("type" in cst) ? stringifyToken(cst) : stringifyItem(cst);
  function stringifyToken(token) {
    switch (token.type) {
      case "block-scalar": {
        let res = "";
        for (const tok of token.props)
          res += stringifyToken(tok);
        return res + token.source;
      }
      case "block-map":
      case "block-seq": {
        let res = "";
        for (const item of token.items)
          res += stringifyItem(item);
        return res;
      }
      case "flow-collection": {
        let res = token.start.source;
        for (const item of token.items)
          res += stringifyItem(item);
        for (const st of token.end)
          res += st.source;
        return res;
      }
      case "document": {
        let res = stringifyItem(token);
        if (token.end)
          for (const st of token.end)
            res += st.source;
        return res;
      }
      default: {
        let res = token.source;
        if ("end" in token && token.end)
          for (const st of token.end)
            res += st.source;
        return res;
      }
    }
  }
  function stringifyItem({ start, key, sep: sep2, value }) {
    let res = "";
    for (const st of start)
      res += st.source;
    if (key)
      res += stringifyToken(key);
    if (sep2)
      for (const st of sep2)
        res += st.source;
    if (value)
      res += stringifyToken(value);
    return res;
  }
  exports.stringify = stringify;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/parse/cst-visit.js
var require_cst_visit = __commonJS((exports) => {
  var BREAK = Symbol("break visit");
  var SKIP = Symbol("skip children");
  var REMOVE = Symbol("remove item");
  function visit(cst, visitor) {
    if ("type" in cst && cst.type === "document")
      cst = { start: cst.start, value: cst.value };
    _visit(Object.freeze([]), cst, visitor);
  }
  visit.BREAK = BREAK;
  visit.SKIP = SKIP;
  visit.REMOVE = REMOVE;
  visit.itemAtPath = (cst, path) => {
    let item = cst;
    for (const [field, index] of path) {
      const tok = item?.[field];
      if (tok && "items" in tok) {
        item = tok.items[index];
      } else
        return;
    }
    return item;
  };
  visit.parentCollection = (cst, path) => {
    const parent = visit.itemAtPath(cst, path.slice(0, -1));
    const field = path[path.length - 1][0];
    const coll = parent?.[field];
    if (coll && "items" in coll)
      return coll;
    throw new Error("Parent collection not found");
  };
  function _visit(path, item, visitor) {
    let ctrl = visitor(item, path);
    if (typeof ctrl === "symbol")
      return ctrl;
    for (const field of ["key", "value"]) {
      const token = item[field];
      if (token && "items" in token) {
        for (let i2 = 0;i2 < token.items.length; ++i2) {
          const ci = _visit(Object.freeze(path.concat([[field, i2]])), token.items[i2], visitor);
          if (typeof ci === "number")
            i2 = ci - 1;
          else if (ci === BREAK)
            return BREAK;
          else if (ci === REMOVE) {
            token.items.splice(i2, 1);
            i2 -= 1;
          }
        }
        if (typeof ctrl === "function" && field === "key")
          ctrl = ctrl(item, path);
      }
    }
    return typeof ctrl === "function" ? ctrl(item, path) : ctrl;
  }
  exports.visit = visit;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/parse/cst.js
var require_cst = __commonJS((exports) => {
  var cstScalar = require_cst_scalar();
  var cstStringify = require_cst_stringify();
  var cstVisit = require_cst_visit();
  var BOM = "\uFEFF";
  var DOCUMENT = "\x02";
  var FLOW_END = "\x18";
  var SCALAR = "\x1F";
  var isCollection = (token) => !!token && ("items" in token);
  var isScalar = (token) => !!token && (token.type === "scalar" || token.type === "single-quoted-scalar" || token.type === "double-quoted-scalar" || token.type === "block-scalar");
  function prettyToken(token) {
    switch (token) {
      case BOM:
        return "<BOM>";
      case DOCUMENT:
        return "<DOC>";
      case FLOW_END:
        return "<FLOW_END>";
      case SCALAR:
        return "<SCALAR>";
      default:
        return JSON.stringify(token);
    }
  }
  function tokenType(source) {
    switch (source) {
      case BOM:
        return "byte-order-mark";
      case DOCUMENT:
        return "doc-mode";
      case FLOW_END:
        return "flow-error-end";
      case SCALAR:
        return "scalar";
      case "---":
        return "doc-start";
      case "...":
        return "doc-end";
      case "":
      case `
`:
      case `\r
`:
        return "newline";
      case "-":
        return "seq-item-ind";
      case "?":
        return "explicit-key-ind";
      case ":":
        return "map-value-ind";
      case "{":
        return "flow-map-start";
      case "}":
        return "flow-map-end";
      case "[":
        return "flow-seq-start";
      case "]":
        return "flow-seq-end";
      case ",":
        return "comma";
    }
    switch (source[0]) {
      case " ":
      case "\t":
        return "space";
      case "#":
        return "comment";
      case "%":
        return "directive-line";
      case "*":
        return "alias";
      case "&":
        return "anchor";
      case "!":
        return "tag";
      case "'":
        return "single-quoted-scalar";
      case '"':
        return "double-quoted-scalar";
      case "|":
      case ">":
        return "block-scalar-header";
    }
    return null;
  }
  exports.createScalarToken = cstScalar.createScalarToken;
  exports.resolveAsScalar = cstScalar.resolveAsScalar;
  exports.setScalarValue = cstScalar.setScalarValue;
  exports.stringify = cstStringify.stringify;
  exports.visit = cstVisit.visit;
  exports.BOM = BOM;
  exports.DOCUMENT = DOCUMENT;
  exports.FLOW_END = FLOW_END;
  exports.SCALAR = SCALAR;
  exports.isCollection = isCollection;
  exports.isScalar = isScalar;
  exports.prettyToken = prettyToken;
  exports.tokenType = tokenType;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/parse/lexer.js
var require_lexer = __commonJS((exports) => {
  var cst = require_cst();
  function isEmpty(ch) {
    switch (ch) {
      case undefined:
      case " ":
      case `
`:
      case "\r":
      case "\t":
        return true;
      default:
        return false;
    }
  }
  var hexDigits = new Set("0123456789ABCDEFabcdef");
  var tagChars = new Set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-#;/?:@&=+$_.!~*'()");
  var flowIndicatorChars = new Set(",[]{}");
  var invalidAnchorChars = new Set(` ,[]{}
\r	`);
  var isNotAnchorChar = (ch) => !ch || invalidAnchorChars.has(ch);

  class Lexer {
    constructor() {
      this.atEnd = false;
      this.blockScalarIndent = -1;
      this.blockScalarKeep = false;
      this.buffer = "";
      this.flowKey = false;
      this.flowLevel = 0;
      this.indentNext = 0;
      this.indentValue = 0;
      this.lineEndPos = null;
      this.next = null;
      this.pos = 0;
    }
    *lex(source, incomplete = false) {
      if (source) {
        if (typeof source !== "string")
          throw TypeError("source is not a string");
        this.buffer = this.buffer ? this.buffer + source : source;
        this.lineEndPos = null;
      }
      this.atEnd = !incomplete;
      let next = this.next ?? "stream";
      while (next && (incomplete || this.hasChars(1)))
        next = yield* this.parseNext(next);
    }
    atLineEnd() {
      let i2 = this.pos;
      let ch = this.buffer[i2];
      while (ch === " " || ch === "\t")
        ch = this.buffer[++i2];
      if (!ch || ch === "#" || ch === `
`)
        return true;
      if (ch === "\r")
        return this.buffer[i2 + 1] === `
`;
      return false;
    }
    charAt(n2) {
      return this.buffer[this.pos + n2];
    }
    continueScalar(offset) {
      let ch = this.buffer[offset];
      if (this.indentNext > 0) {
        let indent = 0;
        while (ch === " ")
          ch = this.buffer[++indent + offset];
        if (ch === "\r") {
          const next = this.buffer[indent + offset + 1];
          if (next === `
` || !next && !this.atEnd)
            return offset + indent + 1;
        }
        return ch === `
` || indent >= this.indentNext || !ch && !this.atEnd ? offset + indent : -1;
      }
      if (ch === "-" || ch === ".") {
        const dt = this.buffer.substr(offset, 3);
        if ((dt === "---" || dt === "...") && isEmpty(this.buffer[offset + 3]))
          return -1;
      }
      return offset;
    }
    getLine() {
      let end = this.lineEndPos;
      if (typeof end !== "number" || end !== -1 && end < this.pos) {
        end = this.buffer.indexOf(`
`, this.pos);
        this.lineEndPos = end;
      }
      if (end === -1)
        return this.atEnd ? this.buffer.substring(this.pos) : null;
      if (this.buffer[end - 1] === "\r")
        end -= 1;
      return this.buffer.substring(this.pos, end);
    }
    hasChars(n2) {
      return this.pos + n2 <= this.buffer.length;
    }
    setNext(state) {
      this.buffer = this.buffer.substring(this.pos);
      this.pos = 0;
      this.lineEndPos = null;
      this.next = state;
      return null;
    }
    peek(n2) {
      return this.buffer.substr(this.pos, n2);
    }
    *parseNext(next) {
      switch (next) {
        case "stream":
          return yield* this.parseStream();
        case "line-start":
          return yield* this.parseLineStart();
        case "block-start":
          return yield* this.parseBlockStart();
        case "doc":
          return yield* this.parseDocument();
        case "flow":
          return yield* this.parseFlowCollection();
        case "quoted-scalar":
          return yield* this.parseQuotedScalar();
        case "block-scalar":
          return yield* this.parseBlockScalar();
        case "plain-scalar":
          return yield* this.parsePlainScalar();
      }
    }
    *parseStream() {
      let line = this.getLine();
      if (line === null)
        return this.setNext("stream");
      if (line[0] === cst.BOM) {
        yield* this.pushCount(1);
        line = line.substring(1);
      }
      if (line[0] === "%") {
        let dirEnd = line.length;
        let cs = line.indexOf("#");
        while (cs !== -1) {
          const ch = line[cs - 1];
          if (ch === " " || ch === "\t") {
            dirEnd = cs - 1;
            break;
          } else {
            cs = line.indexOf("#", cs + 1);
          }
        }
        while (true) {
          const ch = line[dirEnd - 1];
          if (ch === " " || ch === "\t")
            dirEnd -= 1;
          else
            break;
        }
        const n2 = (yield* this.pushCount(dirEnd)) + (yield* this.pushSpaces(true));
        yield* this.pushCount(line.length - n2);
        this.pushNewline();
        return "stream";
      }
      if (this.atLineEnd()) {
        const sp = yield* this.pushSpaces(true);
        yield* this.pushCount(line.length - sp);
        yield* this.pushNewline();
        return "stream";
      }
      yield cst.DOCUMENT;
      return yield* this.parseLineStart();
    }
    *parseLineStart() {
      const ch = this.charAt(0);
      if (!ch && !this.atEnd)
        return this.setNext("line-start");
      if (ch === "-" || ch === ".") {
        if (!this.atEnd && !this.hasChars(4))
          return this.setNext("line-start");
        const s2 = this.peek(3);
        if ((s2 === "---" || s2 === "...") && isEmpty(this.charAt(3))) {
          yield* this.pushCount(3);
          this.indentValue = 0;
          this.indentNext = 0;
          return s2 === "---" ? "doc" : "stream";
        }
      }
      this.indentValue = yield* this.pushSpaces(false);
      if (this.indentNext > this.indentValue && !isEmpty(this.charAt(1)))
        this.indentNext = this.indentValue;
      return yield* this.parseBlockStart();
    }
    *parseBlockStart() {
      const [ch0, ch1] = this.peek(2);
      if (!ch1 && !this.atEnd)
        return this.setNext("block-start");
      if ((ch0 === "-" || ch0 === "?" || ch0 === ":") && isEmpty(ch1)) {
        const n2 = (yield* this.pushCount(1)) + (yield* this.pushSpaces(true));
        this.indentNext = this.indentValue + 1;
        this.indentValue += n2;
        return yield* this.parseBlockStart();
      }
      return "doc";
    }
    *parseDocument() {
      yield* this.pushSpaces(true);
      const line = this.getLine();
      if (line === null)
        return this.setNext("doc");
      let n2 = yield* this.pushIndicators();
      switch (line[n2]) {
        case "#":
          yield* this.pushCount(line.length - n2);
        case undefined:
          yield* this.pushNewline();
          return yield* this.parseLineStart();
        case "{":
        case "[":
          yield* this.pushCount(1);
          this.flowKey = false;
          this.flowLevel = 1;
          return "flow";
        case "}":
        case "]":
          yield* this.pushCount(1);
          return "doc";
        case "*":
          yield* this.pushUntil(isNotAnchorChar);
          return "doc";
        case '"':
        case "'":
          return yield* this.parseQuotedScalar();
        case "|":
        case ">":
          n2 += yield* this.parseBlockScalarHeader();
          n2 += yield* this.pushSpaces(true);
          yield* this.pushCount(line.length - n2);
          yield* this.pushNewline();
          return yield* this.parseBlockScalar();
        default:
          return yield* this.parsePlainScalar();
      }
    }
    *parseFlowCollection() {
      let nl, sp;
      let indent = -1;
      do {
        nl = yield* this.pushNewline();
        if (nl > 0) {
          sp = yield* this.pushSpaces(false);
          this.indentValue = indent = sp;
        } else {
          sp = 0;
        }
        sp += yield* this.pushSpaces(true);
      } while (nl + sp > 0);
      const line = this.getLine();
      if (line === null)
        return this.setNext("flow");
      if (indent !== -1 && indent < this.indentNext && line[0] !== "#" || indent === 0 && (line.startsWith("---") || line.startsWith("...")) && isEmpty(line[3])) {
        const atFlowEndMarker = indent === this.indentNext - 1 && this.flowLevel === 1 && (line[0] === "]" || line[0] === "}");
        if (!atFlowEndMarker) {
          this.flowLevel = 0;
          yield cst.FLOW_END;
          return yield* this.parseLineStart();
        }
      }
      let n2 = 0;
      while (line[n2] === ",") {
        n2 += yield* this.pushCount(1);
        n2 += yield* this.pushSpaces(true);
        this.flowKey = false;
      }
      n2 += yield* this.pushIndicators();
      switch (line[n2]) {
        case undefined:
          return "flow";
        case "#":
          yield* this.pushCount(line.length - n2);
          return "flow";
        case "{":
        case "[":
          yield* this.pushCount(1);
          this.flowKey = false;
          this.flowLevel += 1;
          return "flow";
        case "}":
        case "]":
          yield* this.pushCount(1);
          this.flowKey = true;
          this.flowLevel -= 1;
          return this.flowLevel ? "flow" : "doc";
        case "*":
          yield* this.pushUntil(isNotAnchorChar);
          return "flow";
        case '"':
        case "'":
          this.flowKey = true;
          return yield* this.parseQuotedScalar();
        case ":": {
          const next = this.charAt(1);
          if (this.flowKey || isEmpty(next) || next === ",") {
            this.flowKey = false;
            yield* this.pushCount(1);
            yield* this.pushSpaces(true);
            return "flow";
          }
        }
        default:
          this.flowKey = false;
          return yield* this.parsePlainScalar();
      }
    }
    *parseQuotedScalar() {
      const quote = this.charAt(0);
      let end = this.buffer.indexOf(quote, this.pos + 1);
      if (quote === "'") {
        while (end !== -1 && this.buffer[end + 1] === "'")
          end = this.buffer.indexOf("'", end + 2);
      } else {
        while (end !== -1) {
          let n2 = 0;
          while (this.buffer[end - 1 - n2] === "\\")
            n2 += 1;
          if (n2 % 2 === 0)
            break;
          end = this.buffer.indexOf('"', end + 1);
        }
      }
      const qb = this.buffer.substring(0, end);
      let nl = qb.indexOf(`
`, this.pos);
      if (nl !== -1) {
        while (nl !== -1) {
          const cs = this.continueScalar(nl + 1);
          if (cs === -1)
            break;
          nl = qb.indexOf(`
`, cs);
        }
        if (nl !== -1) {
          end = nl - (qb[nl - 1] === "\r" ? 2 : 1);
        }
      }
      if (end === -1) {
        if (!this.atEnd)
          return this.setNext("quoted-scalar");
        end = this.buffer.length;
      }
      yield* this.pushToIndex(end + 1, false);
      return this.flowLevel ? "flow" : "doc";
    }
    *parseBlockScalarHeader() {
      this.blockScalarIndent = -1;
      this.blockScalarKeep = false;
      let i2 = this.pos;
      while (true) {
        const ch = this.buffer[++i2];
        if (ch === "+")
          this.blockScalarKeep = true;
        else if (ch > "0" && ch <= "9")
          this.blockScalarIndent = Number(ch) - 1;
        else if (ch !== "-")
          break;
      }
      return yield* this.pushUntil((ch) => isEmpty(ch) || ch === "#");
    }
    *parseBlockScalar() {
      let nl = this.pos - 1;
      let indent = 0;
      let ch;
      loop:
        for (let i3 = this.pos;ch = this.buffer[i3]; ++i3) {
          switch (ch) {
            case " ":
              indent += 1;
              break;
            case `
`:
              nl = i3;
              indent = 0;
              break;
            case "\r": {
              const next = this.buffer[i3 + 1];
              if (!next && !this.atEnd)
                return this.setNext("block-scalar");
              if (next === `
`)
                break;
            }
            default:
              break loop;
          }
        }
      if (!ch && !this.atEnd)
        return this.setNext("block-scalar");
      if (indent >= this.indentNext) {
        if (this.blockScalarIndent === -1)
          this.indentNext = indent;
        else {
          this.indentNext = this.blockScalarIndent + (this.indentNext === 0 ? 1 : this.indentNext);
        }
        do {
          const cs = this.continueScalar(nl + 1);
          if (cs === -1)
            break;
          nl = this.buffer.indexOf(`
`, cs);
        } while (nl !== -1);
        if (nl === -1) {
          if (!this.atEnd)
            return this.setNext("block-scalar");
          nl = this.buffer.length;
        }
      }
      let i2 = nl + 1;
      ch = this.buffer[i2];
      while (ch === " ")
        ch = this.buffer[++i2];
      if (ch === "\t") {
        while (ch === "\t" || ch === " " || ch === "\r" || ch === `
`)
          ch = this.buffer[++i2];
        nl = i2 - 1;
      } else if (!this.blockScalarKeep) {
        do {
          let i3 = nl - 1;
          let ch2 = this.buffer[i3];
          if (ch2 === "\r")
            ch2 = this.buffer[--i3];
          const lastChar = i3;
          while (ch2 === " ")
            ch2 = this.buffer[--i3];
          if (ch2 === `
` && i3 >= this.pos && i3 + 1 + indent > lastChar)
            nl = i3;
          else
            break;
        } while (true);
      }
      yield cst.SCALAR;
      yield* this.pushToIndex(nl + 1, true);
      return yield* this.parseLineStart();
    }
    *parsePlainScalar() {
      const inFlow = this.flowLevel > 0;
      let end = this.pos - 1;
      let i2 = this.pos - 1;
      let ch;
      while (ch = this.buffer[++i2]) {
        if (ch === ":") {
          const next = this.buffer[i2 + 1];
          if (isEmpty(next) || inFlow && flowIndicatorChars.has(next))
            break;
          end = i2;
        } else if (isEmpty(ch)) {
          let next = this.buffer[i2 + 1];
          if (ch === "\r") {
            if (next === `
`) {
              i2 += 1;
              ch = `
`;
              next = this.buffer[i2 + 1];
            } else
              end = i2;
          }
          if (next === "#" || inFlow && flowIndicatorChars.has(next))
            break;
          if (ch === `
`) {
            const cs = this.continueScalar(i2 + 1);
            if (cs === -1)
              break;
            i2 = Math.max(i2, cs - 2);
          }
        } else {
          if (inFlow && flowIndicatorChars.has(ch))
            break;
          end = i2;
        }
      }
      if (!ch && !this.atEnd)
        return this.setNext("plain-scalar");
      yield cst.SCALAR;
      yield* this.pushToIndex(end + 1, true);
      return inFlow ? "flow" : "doc";
    }
    *pushCount(n2) {
      if (n2 > 0) {
        yield this.buffer.substr(this.pos, n2);
        this.pos += n2;
        return n2;
      }
      return 0;
    }
    *pushToIndex(i2, allowEmpty) {
      const s2 = this.buffer.slice(this.pos, i2);
      if (s2) {
        yield s2;
        this.pos += s2.length;
        return s2.length;
      } else if (allowEmpty)
        yield "";
      return 0;
    }
    *pushIndicators() {
      switch (this.charAt(0)) {
        case "!":
          return (yield* this.pushTag()) + (yield* this.pushSpaces(true)) + (yield* this.pushIndicators());
        case "&":
          return (yield* this.pushUntil(isNotAnchorChar)) + (yield* this.pushSpaces(true)) + (yield* this.pushIndicators());
        case "-":
        case "?":
        case ":": {
          const inFlow = this.flowLevel > 0;
          const ch1 = this.charAt(1);
          if (isEmpty(ch1) || inFlow && flowIndicatorChars.has(ch1)) {
            if (!inFlow)
              this.indentNext = this.indentValue + 1;
            else if (this.flowKey)
              this.flowKey = false;
            return (yield* this.pushCount(1)) + (yield* this.pushSpaces(true)) + (yield* this.pushIndicators());
          }
        }
      }
      return 0;
    }
    *pushTag() {
      if (this.charAt(1) === "<") {
        let i2 = this.pos + 2;
        let ch = this.buffer[i2];
        while (!isEmpty(ch) && ch !== ">")
          ch = this.buffer[++i2];
        return yield* this.pushToIndex(ch === ">" ? i2 + 1 : i2, false);
      } else {
        let i2 = this.pos + 1;
        let ch = this.buffer[i2];
        while (ch) {
          if (tagChars.has(ch))
            ch = this.buffer[++i2];
          else if (ch === "%" && hexDigits.has(this.buffer[i2 + 1]) && hexDigits.has(this.buffer[i2 + 2])) {
            ch = this.buffer[i2 += 3];
          } else
            break;
        }
        return yield* this.pushToIndex(i2, false);
      }
    }
    *pushNewline() {
      const ch = this.buffer[this.pos];
      if (ch === `
`)
        return yield* this.pushCount(1);
      else if (ch === "\r" && this.charAt(1) === `
`)
        return yield* this.pushCount(2);
      else
        return 0;
    }
    *pushSpaces(allowTabs) {
      let i2 = this.pos - 1;
      let ch;
      do {
        ch = this.buffer[++i2];
      } while (ch === " " || allowTabs && ch === "\t");
      const n2 = i2 - this.pos;
      if (n2 > 0) {
        yield this.buffer.substr(this.pos, n2);
        this.pos = i2;
      }
      return n2;
    }
    *pushUntil(test) {
      let i2 = this.pos;
      let ch = this.buffer[i2];
      while (!test(ch))
        ch = this.buffer[++i2];
      return yield* this.pushToIndex(i2, false);
    }
  }
  exports.Lexer = Lexer;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/parse/line-counter.js
var require_line_counter = __commonJS((exports) => {
  class LineCounter {
    constructor() {
      this.lineStarts = [];
      this.addNewLine = (offset) => this.lineStarts.push(offset);
      this.linePos = (offset) => {
        let low = 0;
        let high = this.lineStarts.length;
        while (low < high) {
          const mid = low + high >> 1;
          if (this.lineStarts[mid] < offset)
            low = mid + 1;
          else
            high = mid;
        }
        if (this.lineStarts[low] === offset)
          return { line: low + 1, col: 1 };
        if (low === 0)
          return { line: 0, col: offset };
        const start = this.lineStarts[low - 1];
        return { line: low, col: offset - start + 1 };
      };
    }
  }
  exports.LineCounter = LineCounter;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/parse/parser.js
var require_parser = __commonJS((exports) => {
  var node_process = __require("process");
  var cst = require_cst();
  var lexer = require_lexer();
  function includesToken(list, type) {
    for (let i2 = 0;i2 < list.length; ++i2)
      if (list[i2].type === type)
        return true;
    return false;
  }
  function findNonEmptyIndex(list) {
    for (let i2 = 0;i2 < list.length; ++i2) {
      switch (list[i2].type) {
        case "space":
        case "comment":
        case "newline":
          break;
        default:
          return i2;
      }
    }
    return -1;
  }
  function isFlowToken(token) {
    switch (token?.type) {
      case "alias":
      case "scalar":
      case "single-quoted-scalar":
      case "double-quoted-scalar":
      case "flow-collection":
        return true;
      default:
        return false;
    }
  }
  function getPrevProps(parent) {
    switch (parent.type) {
      case "document":
        return parent.start;
      case "block-map": {
        const it = parent.items[parent.items.length - 1];
        return it.sep ?? it.start;
      }
      case "block-seq":
        return parent.items[parent.items.length - 1].start;
      default:
        return [];
    }
  }
  function getFirstKeyStartProps(prev) {
    if (prev.length === 0)
      return [];
    let i2 = prev.length;
    loop:
      while (--i2 >= 0) {
        switch (prev[i2].type) {
          case "doc-start":
          case "explicit-key-ind":
          case "map-value-ind":
          case "seq-item-ind":
          case "newline":
            break loop;
        }
      }
    while (prev[++i2]?.type === "space") {}
    return prev.splice(i2, prev.length);
  }
  function fixFlowSeqItems(fc) {
    if (fc.start.type === "flow-seq-start") {
      for (const it of fc.items) {
        if (it.sep && !it.value && !includesToken(it.start, "explicit-key-ind") && !includesToken(it.sep, "map-value-ind")) {
          if (it.key)
            it.value = it.key;
          delete it.key;
          if (isFlowToken(it.value)) {
            if (it.value.end)
              Array.prototype.push.apply(it.value.end, it.sep);
            else
              it.value.end = it.sep;
          } else
            Array.prototype.push.apply(it.start, it.sep);
          delete it.sep;
        }
      }
    }
  }

  class Parser {
    constructor(onNewLine) {
      this.atNewLine = true;
      this.atScalar = false;
      this.indent = 0;
      this.offset = 0;
      this.onKeyLine = false;
      this.stack = [];
      this.source = "";
      this.type = "";
      this.lexer = new lexer.Lexer;
      this.onNewLine = onNewLine;
    }
    *parse(source, incomplete = false) {
      if (this.onNewLine && this.offset === 0)
        this.onNewLine(0);
      for (const lexeme of this.lexer.lex(source, incomplete))
        yield* this.next(lexeme);
      if (!incomplete)
        yield* this.end();
    }
    *next(source) {
      this.source = source;
      if (node_process.env.LOG_TOKENS)
        console.log("|", cst.prettyToken(source));
      if (this.atScalar) {
        this.atScalar = false;
        yield* this.step();
        this.offset += source.length;
        return;
      }
      const type = cst.tokenType(source);
      if (!type) {
        const message = `Not a YAML token: ${source}`;
        yield* this.pop({ type: "error", offset: this.offset, message, source });
        this.offset += source.length;
      } else if (type === "scalar") {
        this.atNewLine = false;
        this.atScalar = true;
        this.type = "scalar";
      } else {
        this.type = type;
        yield* this.step();
        switch (type) {
          case "newline":
            this.atNewLine = true;
            this.indent = 0;
            if (this.onNewLine)
              this.onNewLine(this.offset + source.length);
            break;
          case "space":
            if (this.atNewLine && source[0] === " ")
              this.indent += source.length;
            break;
          case "explicit-key-ind":
          case "map-value-ind":
          case "seq-item-ind":
            if (this.atNewLine)
              this.indent += source.length;
            break;
          case "doc-mode":
          case "flow-error-end":
            return;
          default:
            this.atNewLine = false;
        }
        this.offset += source.length;
      }
    }
    *end() {
      while (this.stack.length > 0)
        yield* this.pop();
    }
    get sourceToken() {
      const st = {
        type: this.type,
        offset: this.offset,
        indent: this.indent,
        source: this.source
      };
      return st;
    }
    *step() {
      const top = this.peek(1);
      if (this.type === "doc-end" && top?.type !== "doc-end") {
        while (this.stack.length > 0)
          yield* this.pop();
        this.stack.push({
          type: "doc-end",
          offset: this.offset,
          source: this.source
        });
        return;
      }
      if (!top)
        return yield* this.stream();
      switch (top.type) {
        case "document":
          return yield* this.document(top);
        case "alias":
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
          return yield* this.scalar(top);
        case "block-scalar":
          return yield* this.blockScalar(top);
        case "block-map":
          return yield* this.blockMap(top);
        case "block-seq":
          return yield* this.blockSequence(top);
        case "flow-collection":
          return yield* this.flowCollection(top);
        case "doc-end":
          return yield* this.documentEnd(top);
      }
      yield* this.pop();
    }
    peek(n2) {
      return this.stack[this.stack.length - n2];
    }
    *pop(error) {
      const token = error ?? this.stack.pop();
      if (!token) {
        const message = "Tried to pop an empty stack";
        yield { type: "error", offset: this.offset, source: "", message };
      } else if (this.stack.length === 0) {
        yield token;
      } else {
        const top = this.peek(1);
        if (token.type === "block-scalar") {
          token.indent = "indent" in top ? top.indent : 0;
        } else if (token.type === "flow-collection" && top.type === "document") {
          token.indent = 0;
        }
        if (token.type === "flow-collection")
          fixFlowSeqItems(token);
        switch (top.type) {
          case "document":
            top.value = token;
            break;
          case "block-scalar":
            top.props.push(token);
            break;
          case "block-map": {
            const it = top.items[top.items.length - 1];
            if (it.value) {
              top.items.push({ start: [], key: token, sep: [] });
              this.onKeyLine = true;
              return;
            } else if (it.sep) {
              it.value = token;
            } else {
              Object.assign(it, { key: token, sep: [] });
              this.onKeyLine = !it.explicitKey;
              return;
            }
            break;
          }
          case "block-seq": {
            const it = top.items[top.items.length - 1];
            if (it.value)
              top.items.push({ start: [], value: token });
            else
              it.value = token;
            break;
          }
          case "flow-collection": {
            const it = top.items[top.items.length - 1];
            if (!it || it.value)
              top.items.push({ start: [], key: token, sep: [] });
            else if (it.sep)
              it.value = token;
            else
              Object.assign(it, { key: token, sep: [] });
            return;
          }
          default:
            yield* this.pop();
            yield* this.pop(token);
        }
        if ((top.type === "document" || top.type === "block-map" || top.type === "block-seq") && (token.type === "block-map" || token.type === "block-seq")) {
          const last = token.items[token.items.length - 1];
          if (last && !last.sep && !last.value && last.start.length > 0 && findNonEmptyIndex(last.start) === -1 && (token.indent === 0 || last.start.every((st) => st.type !== "comment" || st.indent < token.indent))) {
            if (top.type === "document")
              top.end = last.start;
            else
              top.items.push({ start: last.start });
            token.items.splice(-1, 1);
          }
        }
      }
    }
    *stream() {
      switch (this.type) {
        case "directive-line":
          yield { type: "directive", offset: this.offset, source: this.source };
          return;
        case "byte-order-mark":
        case "space":
        case "comment":
        case "newline":
          yield this.sourceToken;
          return;
        case "doc-mode":
        case "doc-start": {
          const doc = {
            type: "document",
            offset: this.offset,
            start: []
          };
          if (this.type === "doc-start")
            doc.start.push(this.sourceToken);
          this.stack.push(doc);
          return;
        }
      }
      yield {
        type: "error",
        offset: this.offset,
        message: `Unexpected ${this.type} token in YAML stream`,
        source: this.source
      };
    }
    *document(doc) {
      if (doc.value)
        return yield* this.lineEnd(doc);
      switch (this.type) {
        case "doc-start": {
          if (findNonEmptyIndex(doc.start) !== -1) {
            yield* this.pop();
            yield* this.step();
          } else
            doc.start.push(this.sourceToken);
          return;
        }
        case "anchor":
        case "tag":
        case "space":
        case "comment":
        case "newline":
          doc.start.push(this.sourceToken);
          return;
      }
      const bv = this.startBlockValue(doc);
      if (bv)
        this.stack.push(bv);
      else {
        yield {
          type: "error",
          offset: this.offset,
          message: `Unexpected ${this.type} token in YAML document`,
          source: this.source
        };
      }
    }
    *scalar(scalar) {
      if (this.type === "map-value-ind") {
        const prev = getPrevProps(this.peek(2));
        const start = getFirstKeyStartProps(prev);
        let sep2;
        if (scalar.end) {
          sep2 = scalar.end;
          sep2.push(this.sourceToken);
          delete scalar.end;
        } else
          sep2 = [this.sourceToken];
        const map = {
          type: "block-map",
          offset: scalar.offset,
          indent: scalar.indent,
          items: [{ start, key: scalar, sep: sep2 }]
        };
        this.onKeyLine = true;
        this.stack[this.stack.length - 1] = map;
      } else
        yield* this.lineEnd(scalar);
    }
    *blockScalar(scalar) {
      switch (this.type) {
        case "space":
        case "comment":
        case "newline":
          scalar.props.push(this.sourceToken);
          return;
        case "scalar":
          scalar.source = this.source;
          this.atNewLine = true;
          this.indent = 0;
          if (this.onNewLine) {
            let nl = this.source.indexOf(`
`) + 1;
            while (nl !== 0) {
              this.onNewLine(this.offset + nl);
              nl = this.source.indexOf(`
`, nl) + 1;
            }
          }
          yield* this.pop();
          break;
        default:
          yield* this.pop();
          yield* this.step();
      }
    }
    *blockMap(map) {
      const it = map.items[map.items.length - 1];
      switch (this.type) {
        case "newline":
          this.onKeyLine = false;
          if (it.value) {
            const end = "end" in it.value ? it.value.end : undefined;
            const last = Array.isArray(end) ? end[end.length - 1] : undefined;
            if (last?.type === "comment")
              end?.push(this.sourceToken);
            else
              map.items.push({ start: [this.sourceToken] });
          } else if (it.sep) {
            it.sep.push(this.sourceToken);
          } else {
            it.start.push(this.sourceToken);
          }
          return;
        case "space":
        case "comment":
          if (it.value) {
            map.items.push({ start: [this.sourceToken] });
          } else if (it.sep) {
            it.sep.push(this.sourceToken);
          } else {
            if (this.atIndentedComment(it.start, map.indent)) {
              const prev = map.items[map.items.length - 2];
              const end = prev?.value?.end;
              if (Array.isArray(end)) {
                Array.prototype.push.apply(end, it.start);
                end.push(this.sourceToken);
                map.items.pop();
                return;
              }
            }
            it.start.push(this.sourceToken);
          }
          return;
      }
      if (this.indent >= map.indent) {
        const atMapIndent = !this.onKeyLine && this.indent === map.indent;
        const atNextItem = atMapIndent && (it.sep || it.explicitKey) && this.type !== "seq-item-ind";
        let start = [];
        if (atNextItem && it.sep && !it.value) {
          const nl = [];
          for (let i2 = 0;i2 < it.sep.length; ++i2) {
            const st = it.sep[i2];
            switch (st.type) {
              case "newline":
                nl.push(i2);
                break;
              case "space":
                break;
              case "comment":
                if (st.indent > map.indent)
                  nl.length = 0;
                break;
              default:
                nl.length = 0;
            }
          }
          if (nl.length >= 2)
            start = it.sep.splice(nl[1]);
        }
        switch (this.type) {
          case "anchor":
          case "tag":
            if (atNextItem || it.value) {
              start.push(this.sourceToken);
              map.items.push({ start });
              this.onKeyLine = true;
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              it.start.push(this.sourceToken);
            }
            return;
          case "explicit-key-ind":
            if (!it.sep && !it.explicitKey) {
              it.start.push(this.sourceToken);
              it.explicitKey = true;
            } else if (atNextItem || it.value) {
              start.push(this.sourceToken);
              map.items.push({ start, explicitKey: true });
            } else {
              this.stack.push({
                type: "block-map",
                offset: this.offset,
                indent: this.indent,
                items: [{ start: [this.sourceToken], explicitKey: true }]
              });
            }
            this.onKeyLine = true;
            return;
          case "map-value-ind":
            if (it.explicitKey) {
              if (!it.sep) {
                if (includesToken(it.start, "newline")) {
                  Object.assign(it, { key: null, sep: [this.sourceToken] });
                } else {
                  const start2 = getFirstKeyStartProps(it.start);
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: start2, key: null, sep: [this.sourceToken] }]
                  });
                }
              } else if (it.value) {
                map.items.push({ start: [], key: null, sep: [this.sourceToken] });
              } else if (includesToken(it.sep, "map-value-ind")) {
                this.stack.push({
                  type: "block-map",
                  offset: this.offset,
                  indent: this.indent,
                  items: [{ start, key: null, sep: [this.sourceToken] }]
                });
              } else if (isFlowToken(it.key) && !includesToken(it.sep, "newline")) {
                const start2 = getFirstKeyStartProps(it.start);
                const key = it.key;
                const sep2 = it.sep;
                sep2.push(this.sourceToken);
                delete it.key;
                delete it.sep;
                this.stack.push({
                  type: "block-map",
                  offset: this.offset,
                  indent: this.indent,
                  items: [{ start: start2, key, sep: sep2 }]
                });
              } else if (start.length > 0) {
                it.sep = it.sep.concat(start, this.sourceToken);
              } else {
                it.sep.push(this.sourceToken);
              }
            } else {
              if (!it.sep) {
                Object.assign(it, { key: null, sep: [this.sourceToken] });
              } else if (it.value || atNextItem) {
                map.items.push({ start, key: null, sep: [this.sourceToken] });
              } else if (includesToken(it.sep, "map-value-ind")) {
                this.stack.push({
                  type: "block-map",
                  offset: this.offset,
                  indent: this.indent,
                  items: [{ start: [], key: null, sep: [this.sourceToken] }]
                });
              } else {
                it.sep.push(this.sourceToken);
              }
            }
            this.onKeyLine = true;
            return;
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar": {
            const fs = this.flowScalar(this.type);
            if (atNextItem || it.value) {
              map.items.push({ start, key: fs, sep: [] });
              this.onKeyLine = true;
            } else if (it.sep) {
              this.stack.push(fs);
            } else {
              Object.assign(it, { key: fs, sep: [] });
              this.onKeyLine = true;
            }
            return;
          }
          default: {
            const bv = this.startBlockValue(map);
            if (bv) {
              if (bv.type === "block-seq") {
                if (!it.explicitKey && it.sep && !includesToken(it.sep, "newline")) {
                  yield* this.pop({
                    type: "error",
                    offset: this.offset,
                    message: "Unexpected block-seq-ind on same line with key",
                    source: this.source
                  });
                  return;
                }
              } else if (atMapIndent) {
                map.items.push({ start });
              }
              this.stack.push(bv);
              return;
            }
          }
        }
      }
      yield* this.pop();
      yield* this.step();
    }
    *blockSequence(seq) {
      const it = seq.items[seq.items.length - 1];
      switch (this.type) {
        case "newline":
          if (it.value) {
            const end = "end" in it.value ? it.value.end : undefined;
            const last = Array.isArray(end) ? end[end.length - 1] : undefined;
            if (last?.type === "comment")
              end?.push(this.sourceToken);
            else
              seq.items.push({ start: [this.sourceToken] });
          } else
            it.start.push(this.sourceToken);
          return;
        case "space":
        case "comment":
          if (it.value)
            seq.items.push({ start: [this.sourceToken] });
          else {
            if (this.atIndentedComment(it.start, seq.indent)) {
              const prev = seq.items[seq.items.length - 2];
              const end = prev?.value?.end;
              if (Array.isArray(end)) {
                Array.prototype.push.apply(end, it.start);
                end.push(this.sourceToken);
                seq.items.pop();
                return;
              }
            }
            it.start.push(this.sourceToken);
          }
          return;
        case "anchor":
        case "tag":
          if (it.value || this.indent <= seq.indent)
            break;
          it.start.push(this.sourceToken);
          return;
        case "seq-item-ind":
          if (this.indent !== seq.indent)
            break;
          if (it.value || includesToken(it.start, "seq-item-ind"))
            seq.items.push({ start: [this.sourceToken] });
          else
            it.start.push(this.sourceToken);
          return;
      }
      if (this.indent > seq.indent) {
        const bv = this.startBlockValue(seq);
        if (bv) {
          this.stack.push(bv);
          return;
        }
      }
      yield* this.pop();
      yield* this.step();
    }
    *flowCollection(fc) {
      const it = fc.items[fc.items.length - 1];
      if (this.type === "flow-error-end") {
        let top;
        do {
          yield* this.pop();
          top = this.peek(1);
        } while (top?.type === "flow-collection");
      } else if (fc.end.length === 0) {
        switch (this.type) {
          case "comma":
          case "explicit-key-ind":
            if (!it || it.sep)
              fc.items.push({ start: [this.sourceToken] });
            else
              it.start.push(this.sourceToken);
            return;
          case "map-value-ind":
            if (!it || it.value)
              fc.items.push({ start: [], key: null, sep: [this.sourceToken] });
            else if (it.sep)
              it.sep.push(this.sourceToken);
            else
              Object.assign(it, { key: null, sep: [this.sourceToken] });
            return;
          case "space":
          case "comment":
          case "newline":
          case "anchor":
          case "tag":
            if (!it || it.value)
              fc.items.push({ start: [this.sourceToken] });
            else if (it.sep)
              it.sep.push(this.sourceToken);
            else
              it.start.push(this.sourceToken);
            return;
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar": {
            const fs = this.flowScalar(this.type);
            if (!it || it.value)
              fc.items.push({ start: [], key: fs, sep: [] });
            else if (it.sep)
              this.stack.push(fs);
            else
              Object.assign(it, { key: fs, sep: [] });
            return;
          }
          case "flow-map-end":
          case "flow-seq-end":
            fc.end.push(this.sourceToken);
            return;
        }
        const bv = this.startBlockValue(fc);
        if (bv)
          this.stack.push(bv);
        else {
          yield* this.pop();
          yield* this.step();
        }
      } else {
        const parent = this.peek(2);
        if (parent.type === "block-map" && (this.type === "map-value-ind" && parent.indent === fc.indent || this.type === "newline" && !parent.items[parent.items.length - 1].sep)) {
          yield* this.pop();
          yield* this.step();
        } else if (this.type === "map-value-ind" && parent.type !== "flow-collection") {
          const prev = getPrevProps(parent);
          const start = getFirstKeyStartProps(prev);
          fixFlowSeqItems(fc);
          const sep2 = fc.end.splice(1, fc.end.length);
          sep2.push(this.sourceToken);
          const map = {
            type: "block-map",
            offset: fc.offset,
            indent: fc.indent,
            items: [{ start, key: fc, sep: sep2 }]
          };
          this.onKeyLine = true;
          this.stack[this.stack.length - 1] = map;
        } else {
          yield* this.lineEnd(fc);
        }
      }
    }
    flowScalar(type) {
      if (this.onNewLine) {
        let nl = this.source.indexOf(`
`) + 1;
        while (nl !== 0) {
          this.onNewLine(this.offset + nl);
          nl = this.source.indexOf(`
`, nl) + 1;
        }
      }
      return {
        type,
        offset: this.offset,
        indent: this.indent,
        source: this.source
      };
    }
    startBlockValue(parent) {
      switch (this.type) {
        case "alias":
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
          return this.flowScalar(this.type);
        case "block-scalar-header":
          return {
            type: "block-scalar",
            offset: this.offset,
            indent: this.indent,
            props: [this.sourceToken],
            source: ""
          };
        case "flow-map-start":
        case "flow-seq-start":
          return {
            type: "flow-collection",
            offset: this.offset,
            indent: this.indent,
            start: this.sourceToken,
            items: [],
            end: []
          };
        case "seq-item-ind":
          return {
            type: "block-seq",
            offset: this.offset,
            indent: this.indent,
            items: [{ start: [this.sourceToken] }]
          };
        case "explicit-key-ind": {
          this.onKeyLine = true;
          const prev = getPrevProps(parent);
          const start = getFirstKeyStartProps(prev);
          start.push(this.sourceToken);
          return {
            type: "block-map",
            offset: this.offset,
            indent: this.indent,
            items: [{ start, explicitKey: true }]
          };
        }
        case "map-value-ind": {
          this.onKeyLine = true;
          const prev = getPrevProps(parent);
          const start = getFirstKeyStartProps(prev);
          return {
            type: "block-map",
            offset: this.offset,
            indent: this.indent,
            items: [{ start, key: null, sep: [this.sourceToken] }]
          };
        }
      }
      return null;
    }
    atIndentedComment(start, indent) {
      if (this.type !== "comment")
        return false;
      if (this.indent <= indent)
        return false;
      return start.every((st) => st.type === "newline" || st.type === "space");
    }
    *documentEnd(docEnd) {
      if (this.type !== "doc-mode") {
        if (docEnd.end)
          docEnd.end.push(this.sourceToken);
        else
          docEnd.end = [this.sourceToken];
        if (this.type === "newline")
          yield* this.pop();
      }
    }
    *lineEnd(token) {
      switch (this.type) {
        case "comma":
        case "doc-start":
        case "doc-end":
        case "flow-seq-end":
        case "flow-map-end":
        case "map-value-ind":
          yield* this.pop();
          yield* this.step();
          break;
        case "newline":
          this.onKeyLine = false;
        case "space":
        case "comment":
        default:
          if (token.end)
            token.end.push(this.sourceToken);
          else
            token.end = [this.sourceToken];
          if (this.type === "newline")
            yield* this.pop();
      }
    }
  }
  exports.Parser = Parser;
});

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/public-api.js
var require_public_api = __commonJS((exports) => {
  var composer = require_composer();
  var Document = require_Document();
  var errors = require_errors();
  var log = require_log();
  var identity = require_identity();
  var lineCounter = require_line_counter();
  var parser = require_parser();
  function parseOptions(options) {
    const prettyErrors = options.prettyErrors !== false;
    const lineCounter$1 = options.lineCounter || prettyErrors && new lineCounter.LineCounter || null;
    return { lineCounter: lineCounter$1, prettyErrors };
  }
  function parseAllDocuments(source, options = {}) {
    const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
    const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
    const composer$1 = new composer.Composer(options);
    const docs = Array.from(composer$1.compose(parser$1.parse(source)));
    if (prettyErrors && lineCounter2)
      for (const doc of docs) {
        doc.errors.forEach(errors.prettifyError(source, lineCounter2));
        doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
      }
    if (docs.length > 0)
      return docs;
    return Object.assign([], { empty: true }, composer$1.streamInfo());
  }
  function parseDocument(source, options = {}) {
    const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
    const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
    const composer$1 = new composer.Composer(options);
    let doc = null;
    for (const _doc of composer$1.compose(parser$1.parse(source), true, source.length)) {
      if (!doc)
        doc = _doc;
      else if (doc.options.logLevel !== "silent") {
        doc.errors.push(new errors.YAMLParseError(_doc.range.slice(0, 2), "MULTIPLE_DOCS", "Source contains multiple documents; please use YAML.parseAllDocuments()"));
        break;
      }
    }
    if (prettyErrors && lineCounter2) {
      doc.errors.forEach(errors.prettifyError(source, lineCounter2));
      doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
    }
    return doc;
  }
  function parse(src2, reviver, options) {
    let _reviver = undefined;
    if (typeof reviver === "function") {
      _reviver = reviver;
    } else if (options === undefined && reviver && typeof reviver === "object") {
      options = reviver;
    }
    const doc = parseDocument(src2, options);
    if (!doc)
      return null;
    doc.warnings.forEach((warning) => log.warn(doc.options.logLevel, warning));
    if (doc.errors.length > 0) {
      if (doc.options.logLevel !== "silent")
        throw doc.errors[0];
      else
        doc.errors = [];
    }
    return doc.toJS(Object.assign({ reviver: _reviver }, options));
  }
  function stringify(value, replacer, options) {
    let _replacer = null;
    if (typeof replacer === "function" || Array.isArray(replacer)) {
      _replacer = replacer;
    } else if (options === undefined && replacer) {
      options = replacer;
    }
    if (typeof options === "string")
      options = options.length;
    if (typeof options === "number") {
      const indent = Math.round(options);
      options = indent < 1 ? undefined : indent > 8 ? { indent: 8 } : { indent };
    }
    if (value === undefined) {
      const { keepUndefined } = options ?? replacer ?? {};
      if (!keepUndefined)
        return;
    }
    if (identity.isDocument(value) && !_replacer)
      return value.toString(options);
    return new Document.Document(value, _replacer, options).toString(options);
  }
  exports.parse = parse;
  exports.parseAllDocuments = parseAllDocuments;
  exports.parseDocument = parseDocument;
  exports.stringify = stringify;
});

// ../../node_modules/.pnpm/sisteransi@1.0.5/node_modules/sisteransi/src/index.js
var require_src = __commonJS((exports, module) => {
  var ESC2 = "\x1B";
  var CSI2 = `${ESC2}[`;
  var beep = "\x07";
  var cursor = {
    to(x3, y3) {
      if (!y3)
        return `${CSI2}${x3 + 1}G`;
      return `${CSI2}${y3 + 1};${x3 + 1}H`;
    },
    move(x3, y3) {
      let ret = "";
      if (x3 < 0)
        ret += `${CSI2}${-x3}D`;
      else if (x3 > 0)
        ret += `${CSI2}${x3}C`;
      if (y3 < 0)
        ret += `${CSI2}${-y3}A`;
      else if (y3 > 0)
        ret += `${CSI2}${y3}B`;
      return ret;
    },
    up: (count = 1) => `${CSI2}${count}A`,
    down: (count = 1) => `${CSI2}${count}B`,
    forward: (count = 1) => `${CSI2}${count}C`,
    backward: (count = 1) => `${CSI2}${count}D`,
    nextLine: (count = 1) => `${CSI2}E`.repeat(count),
    prevLine: (count = 1) => `${CSI2}F`.repeat(count),
    left: `${CSI2}G`,
    hide: `${CSI2}?25l`,
    show: `${CSI2}?25h`,
    save: `${ESC2}7`,
    restore: `${ESC2}8`
  };
  var scroll = {
    up: (count = 1) => `${CSI2}S`.repeat(count),
    down: (count = 1) => `${CSI2}T`.repeat(count)
  };
  var erase = {
    screen: `${CSI2}2J`,
    up: (count = 1) => `${CSI2}1J`.repeat(count),
    down: (count = 1) => `${CSI2}J`.repeat(count),
    line: `${CSI2}2K`,
    lineEnd: `${CSI2}K`,
    lineStart: `${CSI2}1K`,
    lines(count) {
      let clear = "";
      for (let i3 = 0;i3 < count; i3++)
        clear += this.line + (i3 < count - 1 ? cursor.up() : "");
      if (count)
        clear += cursor.left;
      return clear;
    }
  };
  module.exports = { cursor, scroll, erase, beep };
});

// ../../node_modules/.pnpm/consola@3.4.2/node_modules/consola/dist/core.mjs
var LogLevels = {
  silent: Number.NEGATIVE_INFINITY,
  fatal: 0,
  error: 0,
  warn: 1,
  log: 2,
  info: 3,
  success: 3,
  fail: 3,
  ready: 3,
  start: 3,
  box: 3,
  debug: 4,
  trace: 5,
  verbose: Number.POSITIVE_INFINITY
};
var LogTypes = {
  silent: {
    level: -1
  },
  fatal: {
    level: LogLevels.fatal
  },
  error: {
    level: LogLevels.error
  },
  warn: {
    level: LogLevels.warn
  },
  log: {
    level: LogLevels.log
  },
  info: {
    level: LogLevels.info
  },
  success: {
    level: LogLevels.success
  },
  fail: {
    level: LogLevels.fail
  },
  ready: {
    level: LogLevels.info
  },
  start: {
    level: LogLevels.info
  },
  box: {
    level: LogLevels.info
  },
  debug: {
    level: LogLevels.debug
  },
  trace: {
    level: LogLevels.trace
  },
  verbose: {
    level: LogLevels.verbose
  }
};
function isPlainObject$1(value) {
  if (value === null || typeof value !== "object") {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== null && prototype !== Object.prototype && Object.getPrototypeOf(prototype) !== null) {
    return false;
  }
  if (Symbol.iterator in value) {
    return false;
  }
  if (Symbol.toStringTag in value) {
    return Object.prototype.toString.call(value) === "[object Module]";
  }
  return true;
}
function _defu(baseObject, defaults, namespace = ".", merger) {
  if (!isPlainObject$1(defaults)) {
    return _defu(baseObject, {}, namespace, merger);
  }
  const object = Object.assign({}, defaults);
  for (const key in baseObject) {
    if (key === "__proto__" || key === "constructor") {
      continue;
    }
    const value = baseObject[key];
    if (value === null || value === undefined) {
      continue;
    }
    if (merger && merger(object, key, value, namespace)) {
      continue;
    }
    if (Array.isArray(value) && Array.isArray(object[key])) {
      object[key] = [...value, ...object[key]];
    } else if (isPlainObject$1(value) && isPlainObject$1(object[key])) {
      object[key] = _defu(value, object[key], (namespace ? `${namespace}.` : "") + key.toString(), merger);
    } else {
      object[key] = value;
    }
  }
  return object;
}
function createDefu(merger) {
  return (...arguments_) => arguments_.reduce((p, c) => _defu(p, c, "", merger), {});
}
var defu = createDefu();
function isPlainObject(obj) {
  return Object.prototype.toString.call(obj) === "[object Object]";
}
function isLogObj(arg) {
  if (!isPlainObject(arg)) {
    return false;
  }
  if (!arg.message && !arg.args) {
    return false;
  }
  if (arg.stack) {
    return false;
  }
  return true;
}
var paused = false;
var queue = [];

class Consola {
  options;
  _lastLog;
  _mockFn;
  constructor(options = {}) {
    const types = options.types || LogTypes;
    this.options = defu({
      ...options,
      defaults: { ...options.defaults },
      level: _normalizeLogLevel(options.level, types),
      reporters: [...options.reporters || []]
    }, {
      types: LogTypes,
      throttle: 1000,
      throttleMin: 5,
      formatOptions: {
        date: true,
        colors: false,
        compact: true
      }
    });
    for (const type in types) {
      const defaults = {
        type,
        ...this.options.defaults,
        ...types[type]
      };
      this[type] = this._wrapLogFn(defaults);
      this[type].raw = this._wrapLogFn(defaults, true);
    }
    if (this.options.mockFn) {
      this.mockTypes();
    }
    this._lastLog = {};
  }
  get level() {
    return this.options.level;
  }
  set level(level) {
    this.options.level = _normalizeLogLevel(level, this.options.types, this.options.level);
  }
  prompt(message, opts) {
    if (!this.options.prompt) {
      throw new Error("prompt is not supported!");
    }
    return this.options.prompt(message, opts);
  }
  create(options) {
    const instance = new Consola({
      ...this.options,
      ...options
    });
    if (this._mockFn) {
      instance.mockTypes(this._mockFn);
    }
    return instance;
  }
  withDefaults(defaults) {
    return this.create({
      ...this.options,
      defaults: {
        ...this.options.defaults,
        ...defaults
      }
    });
  }
  withTag(tag) {
    return this.withDefaults({
      tag: this.options.defaults.tag ? this.options.defaults.tag + ":" + tag : tag
    });
  }
  addReporter(reporter) {
    this.options.reporters.push(reporter);
    return this;
  }
  removeReporter(reporter) {
    if (reporter) {
      const i = this.options.reporters.indexOf(reporter);
      if (i !== -1) {
        return this.options.reporters.splice(i, 1);
      }
    } else {
      this.options.reporters.splice(0);
    }
    return this;
  }
  setReporters(reporters) {
    this.options.reporters = Array.isArray(reporters) ? reporters : [reporters];
    return this;
  }
  wrapAll() {
    this.wrapConsole();
    this.wrapStd();
  }
  restoreAll() {
    this.restoreConsole();
    this.restoreStd();
  }
  wrapConsole() {
    for (const type in this.options.types) {
      if (!console["__" + type]) {
        console["__" + type] = console[type];
      }
      console[type] = this[type].raw;
    }
  }
  restoreConsole() {
    for (const type in this.options.types) {
      if (console["__" + type]) {
        console[type] = console["__" + type];
        delete console["__" + type];
      }
    }
  }
  wrapStd() {
    this._wrapStream(this.options.stdout, "log");
    this._wrapStream(this.options.stderr, "log");
  }
  _wrapStream(stream, type) {
    if (!stream) {
      return;
    }
    if (!stream.__write) {
      stream.__write = stream.write;
    }
    stream.write = (data) => {
      this[type].raw(String(data).trim());
    };
  }
  restoreStd() {
    this._restoreStream(this.options.stdout);
    this._restoreStream(this.options.stderr);
  }
  _restoreStream(stream) {
    if (!stream) {
      return;
    }
    if (stream.__write) {
      stream.write = stream.__write;
      delete stream.__write;
    }
  }
  pauseLogs() {
    paused = true;
  }
  resumeLogs() {
    paused = false;
    const _queue = queue.splice(0);
    for (const item of _queue) {
      item[0]._logFn(item[1], item[2]);
    }
  }
  mockTypes(mockFn) {
    const _mockFn = mockFn || this.options.mockFn;
    this._mockFn = _mockFn;
    if (typeof _mockFn !== "function") {
      return;
    }
    for (const type in this.options.types) {
      this[type] = _mockFn(type, this.options.types[type]) || this[type];
      this[type].raw = this[type];
    }
  }
  _wrapLogFn(defaults, isRaw) {
    return (...args) => {
      if (paused) {
        queue.push([this, defaults, args, isRaw]);
        return;
      }
      return this._logFn(defaults, args, isRaw);
    };
  }
  _logFn(defaults, args, isRaw) {
    if ((defaults.level || 0) > this.level) {
      return false;
    }
    const logObj = {
      date: /* @__PURE__ */ new Date,
      args: [],
      ...defaults,
      level: _normalizeLogLevel(defaults.level, this.options.types)
    };
    if (!isRaw && args.length === 1 && isLogObj(args[0])) {
      Object.assign(logObj, args[0]);
    } else {
      logObj.args = [...args];
    }
    if (logObj.message) {
      logObj.args.unshift(logObj.message);
      delete logObj.message;
    }
    if (logObj.additional) {
      if (!Array.isArray(logObj.additional)) {
        logObj.additional = logObj.additional.split(`
`);
      }
      logObj.args.push(`
` + logObj.additional.join(`
`));
      delete logObj.additional;
    }
    logObj.type = typeof logObj.type === "string" ? logObj.type.toLowerCase() : "log";
    logObj.tag = typeof logObj.tag === "string" ? logObj.tag : "";
    const resolveLog = (newLog = false) => {
      const repeated = (this._lastLog.count || 0) - this.options.throttleMin;
      if (this._lastLog.object && repeated > 0) {
        const args2 = [...this._lastLog.object.args];
        if (repeated > 1) {
          args2.push(`(repeated ${repeated} times)`);
        }
        this._log({ ...this._lastLog.object, args: args2 });
        this._lastLog.count = 1;
      }
      if (newLog) {
        this._lastLog.object = logObj;
        this._log(logObj);
      }
    };
    clearTimeout(this._lastLog.timeout);
    const diffTime = this._lastLog.time && logObj.date ? logObj.date.getTime() - this._lastLog.time.getTime() : 0;
    this._lastLog.time = logObj.date;
    if (diffTime < this.options.throttle) {
      try {
        const serializedLog = JSON.stringify([
          logObj.type,
          logObj.tag,
          logObj.args
        ]);
        const isSameLog = this._lastLog.serialized === serializedLog;
        this._lastLog.serialized = serializedLog;
        if (isSameLog) {
          this._lastLog.count = (this._lastLog.count || 0) + 1;
          if (this._lastLog.count > this.options.throttleMin) {
            this._lastLog.timeout = setTimeout(resolveLog, this.options.throttle);
            return;
          }
        }
      } catch {}
    }
    resolveLog(true);
  }
  _log(logObj) {
    for (const reporter of this.options.reporters) {
      reporter.log(logObj, {
        options: this.options
      });
    }
  }
}
function _normalizeLogLevel(input, types = {}, defaultLevel = 3) {
  if (input === undefined) {
    return defaultLevel;
  }
  if (typeof input === "number") {
    return input;
  }
  if (types[input] && types[input].level !== undefined) {
    return types[input].level;
  }
  return defaultLevel;
}
Consola.prototype.add = Consola.prototype.addReporter;
Consola.prototype.remove = Consola.prototype.removeReporter;
Consola.prototype.clear = Consola.prototype.removeReporter;
Consola.prototype.withScope = Consola.prototype.withTag;
Consola.prototype.mock = Consola.prototype.mockTypes;
Consola.prototype.pause = Consola.prototype.pauseLogs;
Consola.prototype.resume = Consola.prototype.resumeLogs;
function createConsola(options = {}) {
  return new Consola(options);
}
// ../../node_modules/.pnpm/consola@3.4.2/node_modules/consola/dist/shared/consola.DRwqZj3T.mjs
import { formatWithOptions } from "node:util";
import { sep } from "node:path";
function parseStack(stack, message) {
  const cwd = process.cwd() + sep;
  const lines = stack.split(`
`).splice(message.split(`
`).length).map((l) => l.trim().replace("file://", "").replace(cwd, ""));
  return lines;
}
function writeStream(data, stream) {
  const write = stream.__write || stream.write;
  return write.call(stream, data);
}
var bracket = (x) => x ? `[${x}]` : "";

class BasicReporter {
  formatStack(stack, message, opts) {
    const indent = "  ".repeat((opts?.errorLevel || 0) + 1);
    return indent + parseStack(stack, message).join(`
${indent}`);
  }
  formatError(err, opts) {
    const message = err.message ?? formatWithOptions(opts, err);
    const stack = err.stack ? this.formatStack(err.stack, message, opts) : "";
    const level = opts?.errorLevel || 0;
    const causedPrefix = level > 0 ? `${"  ".repeat(level)}[cause]: ` : "";
    const causedError = err.cause ? `

` + this.formatError(err.cause, { ...opts, errorLevel: level + 1 }) : "";
    return causedPrefix + message + `
` + stack + causedError;
  }
  formatArgs(args, opts) {
    const _args = args.map((arg) => {
      if (arg && typeof arg.stack === "string") {
        return this.formatError(arg, opts);
      }
      return arg;
    });
    return formatWithOptions(opts, ..._args);
  }
  formatDate(date, opts) {
    return opts.date ? date.toLocaleTimeString() : "";
  }
  filterAndJoin(arr) {
    return arr.filter(Boolean).join(" ");
  }
  formatLogObj(logObj, opts) {
    const message = this.formatArgs(logObj.args, opts);
    if (logObj.type === "box") {
      return `
` + [
        bracket(logObj.tag),
        logObj.title && logObj.title,
        ...message.split(`
`)
      ].filter(Boolean).map((l) => " > " + l).join(`
`) + `
`;
    }
    return this.filterAndJoin([
      bracket(logObj.type),
      bracket(logObj.tag),
      message
    ]);
  }
  log(logObj, ctx) {
    const line = this.formatLogObj(logObj, {
      columns: ctx.options.stdout.columns || 0,
      ...ctx.options.formatOptions
    });
    return writeStream(line + `
`, logObj.level < 2 ? ctx.options.stderr || process.stderr : ctx.options.stdout || process.stdout);
  }
}

// ../../node_modules/.pnpm/consola@3.4.2/node_modules/consola/dist/index.mjs
import g$1 from "node:process";

// ../../node_modules/.pnpm/consola@3.4.2/node_modules/consola/dist/shared/consola.DXBYu-KD.mjs
import * as tty from "node:tty";
var {
  env = {},
  argv = [],
  platform = ""
} = typeof process === "undefined" ? {} : process;
var isDisabled = "NO_COLOR" in env || argv.includes("--no-color");
var isForced = "FORCE_COLOR" in env || argv.includes("--color");
var isWindows = platform === "win32";
var isDumbTerminal = env.TERM === "dumb";
var isCompatibleTerminal = tty && tty.isatty && tty.isatty(1) && env.TERM && !isDumbTerminal;
var isCI = "CI" in env && (("GITHUB_ACTIONS" in env) || ("GITLAB_CI" in env) || ("CIRCLECI" in env));
var isColorSupported = !isDisabled && (isForced || isWindows && !isDumbTerminal || isCompatibleTerminal || isCI);
function replaceClose(index, string, close, replace, head = string.slice(0, Math.max(0, index)) + replace, tail = string.slice(Math.max(0, index + close.length)), next = tail.indexOf(close)) {
  return head + (next < 0 ? tail : replaceClose(next, tail, close, replace));
}
function clearBleed(index, string, open, close, replace) {
  return index < 0 ? open + string + close : open + replaceClose(index, string, close, replace) + close;
}
function filterEmpty(open, close, replace = open, at = open.length + 1) {
  return (string) => string || !(string === "" || string === undefined) ? clearBleed(("" + string).indexOf(close, at), string, open, close, replace) : "";
}
function init(open, close, replace) {
  return filterEmpty(`\x1B[${open}m`, `\x1B[${close}m`, replace);
}
var colorDefs = {
  reset: init(0, 0),
  bold: init(1, 22, "\x1B[22m\x1B[1m"),
  dim: init(2, 22, "\x1B[22m\x1B[2m"),
  italic: init(3, 23),
  underline: init(4, 24),
  inverse: init(7, 27),
  hidden: init(8, 28),
  strikethrough: init(9, 29),
  black: init(30, 39),
  red: init(31, 39),
  green: init(32, 39),
  yellow: init(33, 39),
  blue: init(34, 39),
  magenta: init(35, 39),
  cyan: init(36, 39),
  white: init(37, 39),
  gray: init(90, 39),
  bgBlack: init(40, 49),
  bgRed: init(41, 49),
  bgGreen: init(42, 49),
  bgYellow: init(43, 49),
  bgBlue: init(44, 49),
  bgMagenta: init(45, 49),
  bgCyan: init(46, 49),
  bgWhite: init(47, 49),
  blackBright: init(90, 39),
  redBright: init(91, 39),
  greenBright: init(92, 39),
  yellowBright: init(93, 39),
  blueBright: init(94, 39),
  magentaBright: init(95, 39),
  cyanBright: init(96, 39),
  whiteBright: init(97, 39),
  bgBlackBright: init(100, 49),
  bgRedBright: init(101, 49),
  bgGreenBright: init(102, 49),
  bgYellowBright: init(103, 49),
  bgBlueBright: init(104, 49),
  bgMagentaBright: init(105, 49),
  bgCyanBright: init(106, 49),
  bgWhiteBright: init(107, 49)
};
function createColors(useColor = isColorSupported) {
  return useColor ? colorDefs : Object.fromEntries(Object.keys(colorDefs).map((key) => [key, String]));
}
var colors = createColors();
function getColor(color, fallback = "reset") {
  return colors[color] || colors[fallback];
}
var ansiRegex = [
  String.raw`[\u001B\u009B][[\]()#;?]*(?:(?:(?:(?:;[-a-zA-Z\d\/#&.:=?%@~_]+)*|[a-zA-Z\d]+(?:;[-a-zA-Z\d\/#&.:=?%@~_]*)*)?\u0007)`,
  String.raw`(?:(?:\d{1,4}(?:;\d{0,4})*)?[\dA-PR-TZcf-nq-uy=><~]))`
].join("|");
function stripAnsi(text) {
  return text.replace(new RegExp(ansiRegex, "g"), "");
}
var boxStylePresets = {
  solid: {
    tl: "┌",
    tr: "┐",
    bl: "└",
    br: "┘",
    h: "─",
    v: "│"
  },
  double: {
    tl: "╔",
    tr: "╗",
    bl: "╚",
    br: "╝",
    h: "═",
    v: "║"
  },
  doubleSingle: {
    tl: "╓",
    tr: "╖",
    bl: "╙",
    br: "╜",
    h: "─",
    v: "║"
  },
  doubleSingleRounded: {
    tl: "╭",
    tr: "╮",
    bl: "╰",
    br: "╯",
    h: "─",
    v: "║"
  },
  singleThick: {
    tl: "┏",
    tr: "┓",
    bl: "┗",
    br: "┛",
    h: "━",
    v: "┃"
  },
  singleDouble: {
    tl: "╒",
    tr: "╕",
    bl: "╘",
    br: "╛",
    h: "═",
    v: "│"
  },
  singleDoubleRounded: {
    tl: "╭",
    tr: "╮",
    bl: "╰",
    br: "╯",
    h: "═",
    v: "│"
  },
  rounded: {
    tl: "╭",
    tr: "╮",
    bl: "╰",
    br: "╯",
    h: "─",
    v: "│"
  }
};
var defaultStyle = {
  borderColor: "white",
  borderStyle: "rounded",
  valign: "center",
  padding: 2,
  marginLeft: 1,
  marginTop: 1,
  marginBottom: 1
};
function box(text, _opts = {}) {
  const opts = {
    ..._opts,
    style: {
      ...defaultStyle,
      ..._opts.style
    }
  };
  const textLines = text.split(`
`);
  const boxLines = [];
  const _color = getColor(opts.style.borderColor);
  const borderStyle = {
    ...typeof opts.style.borderStyle === "string" ? boxStylePresets[opts.style.borderStyle] || boxStylePresets.solid : opts.style.borderStyle
  };
  if (_color) {
    for (const key in borderStyle) {
      borderStyle[key] = _color(borderStyle[key]);
    }
  }
  const paddingOffset = opts.style.padding % 2 === 0 ? opts.style.padding : opts.style.padding + 1;
  const height = textLines.length + paddingOffset;
  const width = Math.max(...textLines.map((line) => stripAnsi(line).length), opts.title ? stripAnsi(opts.title).length : 0) + paddingOffset;
  const widthOffset = width + paddingOffset;
  const leftSpace = opts.style.marginLeft > 0 ? " ".repeat(opts.style.marginLeft) : "";
  if (opts.style.marginTop > 0) {
    boxLines.push("".repeat(opts.style.marginTop));
  }
  if (opts.title) {
    const title = _color ? _color(opts.title) : opts.title;
    const left = borderStyle.h.repeat(Math.floor((width - stripAnsi(opts.title).length) / 2));
    const right = borderStyle.h.repeat(width - stripAnsi(opts.title).length - stripAnsi(left).length + paddingOffset);
    boxLines.push(`${leftSpace}${borderStyle.tl}${left}${title}${right}${borderStyle.tr}`);
  } else {
    boxLines.push(`${leftSpace}${borderStyle.tl}${borderStyle.h.repeat(widthOffset)}${borderStyle.tr}`);
  }
  const valignOffset = opts.style.valign === "center" ? Math.floor((height - textLines.length) / 2) : opts.style.valign === "top" ? height - textLines.length - paddingOffset : height - textLines.length;
  for (let i = 0;i < height; i++) {
    if (i < valignOffset || i >= valignOffset + textLines.length) {
      boxLines.push(`${leftSpace}${borderStyle.v}${" ".repeat(widthOffset)}${borderStyle.v}`);
    } else {
      const line = textLines[i - valignOffset];
      const left = " ".repeat(paddingOffset);
      const right = " ".repeat(width - stripAnsi(line).length);
      boxLines.push(`${leftSpace}${borderStyle.v}${left}${line}${right}${borderStyle.v}`);
    }
  }
  boxLines.push(`${leftSpace}${borderStyle.bl}${borderStyle.h.repeat(widthOffset)}${borderStyle.br}`);
  if (opts.style.marginBottom > 0) {
    boxLines.push("".repeat(opts.style.marginBottom));
  }
  return boxLines.join(`
`);
}

// ../../node_modules/.pnpm/consola@3.4.2/node_modules/consola/dist/index.mjs
var r2 = Object.create(null);
var i = (e2) => globalThis.process?.env || import.meta.env || globalThis.Deno?.env.toObject() || globalThis.__env__ || (e2 ? r2 : globalThis);
var o2 = new Proxy(r2, { get(e2, s) {
  return i()[s] ?? r2[s];
}, has(e2, s) {
  const E = i();
  return s in E || s in r2;
}, set(e2, s, E) {
  const B2 = i(true);
  return B2[s] = E, true;
}, deleteProperty(e2, s) {
  if (!s)
    return false;
  const E = i(true);
  return delete E[s], true;
}, ownKeys() {
  const e2 = i(true);
  return Object.keys(e2);
} });
var t = typeof process < "u" && process.env && "production" || "";
var f2 = [["APPVEYOR"], ["AWS_AMPLIFY", "AWS_APP_ID", { ci: true }], ["AZURE_PIPELINES", "SYSTEM_TEAMFOUNDATIONCOLLECTIONURI"], ["AZURE_STATIC", "INPUT_AZURE_STATIC_WEB_APPS_API_TOKEN"], ["APPCIRCLE", "AC_APPCIRCLE"], ["BAMBOO", "bamboo_planKey"], ["BITBUCKET", "BITBUCKET_COMMIT"], ["BITRISE", "BITRISE_IO"], ["BUDDY", "BUDDY_WORKSPACE_ID"], ["BUILDKITE"], ["CIRCLE", "CIRCLECI"], ["CIRRUS", "CIRRUS_CI"], ["CLOUDFLARE_PAGES", "CF_PAGES", { ci: true }], ["CODEBUILD", "CODEBUILD_BUILD_ARN"], ["CODEFRESH", "CF_BUILD_ID"], ["DRONE"], ["DRONE", "DRONE_BUILD_EVENT"], ["DSARI"], ["GITHUB_ACTIONS"], ["GITLAB", "GITLAB_CI"], ["GITLAB", "CI_MERGE_REQUEST_ID"], ["GOCD", "GO_PIPELINE_LABEL"], ["LAYERCI"], ["HUDSON", "HUDSON_URL"], ["JENKINS", "JENKINS_URL"], ["MAGNUM"], ["NETLIFY"], ["NETLIFY", "NETLIFY_LOCAL", { ci: false }], ["NEVERCODE"], ["RENDER"], ["SAIL", "SAILCI"], ["SEMAPHORE"], ["SCREWDRIVER"], ["SHIPPABLE"], ["SOLANO", "TDDIUM"], ["STRIDER"], ["TEAMCITY", "TEAMCITY_VERSION"], ["TRAVIS"], ["VERCEL", "NOW_BUILDER"], ["VERCEL", "VERCEL", { ci: false }], ["VERCEL", "VERCEL_ENV", { ci: false }], ["APPCENTER", "APPCENTER_BUILD_ID"], ["CODESANDBOX", "CODESANDBOX_SSE", { ci: false }], ["CODESANDBOX", "CODESANDBOX_HOST", { ci: false }], ["STACKBLITZ"], ["STORMKIT"], ["CLEAVR"], ["ZEABUR"], ["CODESPHERE", "CODESPHERE_APP_ID", { ci: true }], ["RAILWAY", "RAILWAY_PROJECT_ID"], ["RAILWAY", "RAILWAY_SERVICE_ID"], ["DENO-DEPLOY", "DENO_DEPLOYMENT_ID"], ["FIREBASE_APP_HOSTING", "FIREBASE_APP_HOSTING", { ci: true }]];
function b() {
  if (globalThis.process?.env)
    for (const e2 of f2) {
      const s = e2[1] || e2[0];
      if (globalThis.process?.env[s])
        return { name: e2[0].toLowerCase(), ...e2[2] };
    }
  return globalThis.process?.env?.SHELL === "/bin/jsh" && globalThis.process?.versions?.webcontainer ? { name: "stackblitz", ci: false } : { name: "", ci: false };
}
var l = b();
l.name;
function n(e2) {
  return e2 ? e2 !== "false" : false;
}
var I2 = globalThis.process?.platform || "";
var T2 = n(o2.CI) || l.ci !== false;
var a = n(globalThis.process?.stdout && globalThis.process?.stdout.isTTY);
var g2 = n(o2.DEBUG);
var R2 = t === "test" || n(o2.TEST);
n(o2.MINIMAL);
var A2 = /^win/i.test(I2);
!n(o2.NO_COLOR) && (n(o2.FORCE_COLOR) || (a || A2) && o2.TERM);
var C2 = (globalThis.process?.versions?.node || "").replace(/^v/, "") || null;
Number(C2?.split(".")[0]);
var y2 = globalThis.process || Object.create(null);
var _2 = { versions: {} };
new Proxy(y2, { get(e2, s) {
  if (s === "env")
    return o2;
  if (s in e2)
    return e2[s];
  if (s in _2)
    return _2[s];
} });
var c2 = globalThis.process?.release?.name === "node";
var O2 = !!globalThis.Bun || !!globalThis.process?.versions?.bun;
var D = !!globalThis.Deno;
var L2 = !!globalThis.fastly;
var S2 = !!globalThis.Netlify;
var u2 = !!globalThis.EdgeRuntime;
var N2 = globalThis.navigator?.userAgent === "Cloudflare-Workers";
var F2 = [[S2, "netlify"], [u2, "edge-light"], [N2, "workerd"], [L2, "fastly"], [D, "deno"], [O2, "bun"], [c2, "node"]];
function G2() {
  const e2 = F2.find((s) => s[0]);
  if (e2)
    return { name: e2[1] };
}
var P2 = G2();
P2?.name;
function ansiRegex2({ onlyFirst = false } = {}) {
  const ST = "(?:\\u0007|\\u001B\\u005C|\\u009C)";
  const pattern = [
    `[\\u001B\\u009B][[\\]()#;?]*(?:(?:(?:(?:;[-a-zA-Z\\d\\/#&.:=?%@~_]+)*|[a-zA-Z\\d]+(?:;[-a-zA-Z\\d\\/#&.:=?%@~_]*)*)?${ST})`,
    "(?:(?:\\d{1,4}(?:;\\d{0,4})*)?[\\dA-PR-TZcf-nq-uy=><~]))"
  ].join("|");
  return new RegExp(pattern, onlyFirst ? undefined : "g");
}
var regex = ansiRegex2();
function stripAnsi2(string) {
  if (typeof string !== "string") {
    throw new TypeError(`Expected a \`string\`, got \`${typeof string}\``);
  }
  return string.replace(regex, "");
}
function isAmbiguous(x2) {
  return x2 === 161 || x2 === 164 || x2 === 167 || x2 === 168 || x2 === 170 || x2 === 173 || x2 === 174 || x2 >= 176 && x2 <= 180 || x2 >= 182 && x2 <= 186 || x2 >= 188 && x2 <= 191 || x2 === 198 || x2 === 208 || x2 === 215 || x2 === 216 || x2 >= 222 && x2 <= 225 || x2 === 230 || x2 >= 232 && x2 <= 234 || x2 === 236 || x2 === 237 || x2 === 240 || x2 === 242 || x2 === 243 || x2 >= 247 && x2 <= 250 || x2 === 252 || x2 === 254 || x2 === 257 || x2 === 273 || x2 === 275 || x2 === 283 || x2 === 294 || x2 === 295 || x2 === 299 || x2 >= 305 && x2 <= 307 || x2 === 312 || x2 >= 319 && x2 <= 322 || x2 === 324 || x2 >= 328 && x2 <= 331 || x2 === 333 || x2 === 338 || x2 === 339 || x2 === 358 || x2 === 359 || x2 === 363 || x2 === 462 || x2 === 464 || x2 === 466 || x2 === 468 || x2 === 470 || x2 === 472 || x2 === 474 || x2 === 476 || x2 === 593 || x2 === 609 || x2 === 708 || x2 === 711 || x2 >= 713 && x2 <= 715 || x2 === 717 || x2 === 720 || x2 >= 728 && x2 <= 731 || x2 === 733 || x2 === 735 || x2 >= 768 && x2 <= 879 || x2 >= 913 && x2 <= 929 || x2 >= 931 && x2 <= 937 || x2 >= 945 && x2 <= 961 || x2 >= 963 && x2 <= 969 || x2 === 1025 || x2 >= 1040 && x2 <= 1103 || x2 === 1105 || x2 === 8208 || x2 >= 8211 && x2 <= 8214 || x2 === 8216 || x2 === 8217 || x2 === 8220 || x2 === 8221 || x2 >= 8224 && x2 <= 8226 || x2 >= 8228 && x2 <= 8231 || x2 === 8240 || x2 === 8242 || x2 === 8243 || x2 === 8245 || x2 === 8251 || x2 === 8254 || x2 === 8308 || x2 === 8319 || x2 >= 8321 && x2 <= 8324 || x2 === 8364 || x2 === 8451 || x2 === 8453 || x2 === 8457 || x2 === 8467 || x2 === 8470 || x2 === 8481 || x2 === 8482 || x2 === 8486 || x2 === 8491 || x2 === 8531 || x2 === 8532 || x2 >= 8539 && x2 <= 8542 || x2 >= 8544 && x2 <= 8555 || x2 >= 8560 && x2 <= 8569 || x2 === 8585 || x2 >= 8592 && x2 <= 8601 || x2 === 8632 || x2 === 8633 || x2 === 8658 || x2 === 8660 || x2 === 8679 || x2 === 8704 || x2 === 8706 || x2 === 8707 || x2 === 8711 || x2 === 8712 || x2 === 8715 || x2 === 8719 || x2 === 8721 || x2 === 8725 || x2 === 8730 || x2 >= 8733 && x2 <= 8736 || x2 === 8739 || x2 === 8741 || x2 >= 8743 && x2 <= 8748 || x2 === 8750 || x2 >= 8756 && x2 <= 8759 || x2 === 8764 || x2 === 8765 || x2 === 8776 || x2 === 8780 || x2 === 8786 || x2 === 8800 || x2 === 8801 || x2 >= 8804 && x2 <= 8807 || x2 === 8810 || x2 === 8811 || x2 === 8814 || x2 === 8815 || x2 === 8834 || x2 === 8835 || x2 === 8838 || x2 === 8839 || x2 === 8853 || x2 === 8857 || x2 === 8869 || x2 === 8895 || x2 === 8978 || x2 >= 9312 && x2 <= 9449 || x2 >= 9451 && x2 <= 9547 || x2 >= 9552 && x2 <= 9587 || x2 >= 9600 && x2 <= 9615 || x2 >= 9618 && x2 <= 9621 || x2 === 9632 || x2 === 9633 || x2 >= 9635 && x2 <= 9641 || x2 === 9650 || x2 === 9651 || x2 === 9654 || x2 === 9655 || x2 === 9660 || x2 === 9661 || x2 === 9664 || x2 === 9665 || x2 >= 9670 && x2 <= 9672 || x2 === 9675 || x2 >= 9678 && x2 <= 9681 || x2 >= 9698 && x2 <= 9701 || x2 === 9711 || x2 === 9733 || x2 === 9734 || x2 === 9737 || x2 === 9742 || x2 === 9743 || x2 === 9756 || x2 === 9758 || x2 === 9792 || x2 === 9794 || x2 === 9824 || x2 === 9825 || x2 >= 9827 && x2 <= 9829 || x2 >= 9831 && x2 <= 9834 || x2 === 9836 || x2 === 9837 || x2 === 9839 || x2 === 9886 || x2 === 9887 || x2 === 9919 || x2 >= 9926 && x2 <= 9933 || x2 >= 9935 && x2 <= 9939 || x2 >= 9941 && x2 <= 9953 || x2 === 9955 || x2 === 9960 || x2 === 9961 || x2 >= 9963 && x2 <= 9969 || x2 === 9972 || x2 >= 9974 && x2 <= 9977 || x2 === 9979 || x2 === 9980 || x2 === 9982 || x2 === 9983 || x2 === 10045 || x2 >= 10102 && x2 <= 10111 || x2 >= 11094 && x2 <= 11097 || x2 >= 12872 && x2 <= 12879 || x2 >= 57344 && x2 <= 63743 || x2 >= 65024 && x2 <= 65039 || x2 === 65533 || x2 >= 127232 && x2 <= 127242 || x2 >= 127248 && x2 <= 127277 || x2 >= 127280 && x2 <= 127337 || x2 >= 127344 && x2 <= 127373 || x2 === 127375 || x2 === 127376 || x2 >= 127387 && x2 <= 127404 || x2 >= 917760 && x2 <= 917999 || x2 >= 983040 && x2 <= 1048573 || x2 >= 1048576 && x2 <= 1114109;
}
function isFullWidth(x2) {
  return x2 === 12288 || x2 >= 65281 && x2 <= 65376 || x2 >= 65504 && x2 <= 65510;
}
function isWide(x2) {
  return x2 >= 4352 && x2 <= 4447 || x2 === 8986 || x2 === 8987 || x2 === 9001 || x2 === 9002 || x2 >= 9193 && x2 <= 9196 || x2 === 9200 || x2 === 9203 || x2 === 9725 || x2 === 9726 || x2 === 9748 || x2 === 9749 || x2 >= 9776 && x2 <= 9783 || x2 >= 9800 && x2 <= 9811 || x2 === 9855 || x2 >= 9866 && x2 <= 9871 || x2 === 9875 || x2 === 9889 || x2 === 9898 || x2 === 9899 || x2 === 9917 || x2 === 9918 || x2 === 9924 || x2 === 9925 || x2 === 9934 || x2 === 9940 || x2 === 9962 || x2 === 9970 || x2 === 9971 || x2 === 9973 || x2 === 9978 || x2 === 9981 || x2 === 9989 || x2 === 9994 || x2 === 9995 || x2 === 10024 || x2 === 10060 || x2 === 10062 || x2 >= 10067 && x2 <= 10069 || x2 === 10071 || x2 >= 10133 && x2 <= 10135 || x2 === 10160 || x2 === 10175 || x2 === 11035 || x2 === 11036 || x2 === 11088 || x2 === 11093 || x2 >= 11904 && x2 <= 11929 || x2 >= 11931 && x2 <= 12019 || x2 >= 12032 && x2 <= 12245 || x2 >= 12272 && x2 <= 12287 || x2 >= 12289 && x2 <= 12350 || x2 >= 12353 && x2 <= 12438 || x2 >= 12441 && x2 <= 12543 || x2 >= 12549 && x2 <= 12591 || x2 >= 12593 && x2 <= 12686 || x2 >= 12688 && x2 <= 12773 || x2 >= 12783 && x2 <= 12830 || x2 >= 12832 && x2 <= 12871 || x2 >= 12880 && x2 <= 42124 || x2 >= 42128 && x2 <= 42182 || x2 >= 43360 && x2 <= 43388 || x2 >= 44032 && x2 <= 55203 || x2 >= 63744 && x2 <= 64255 || x2 >= 65040 && x2 <= 65049 || x2 >= 65072 && x2 <= 65106 || x2 >= 65108 && x2 <= 65126 || x2 >= 65128 && x2 <= 65131 || x2 >= 94176 && x2 <= 94180 || x2 === 94192 || x2 === 94193 || x2 >= 94208 && x2 <= 100343 || x2 >= 100352 && x2 <= 101589 || x2 >= 101631 && x2 <= 101640 || x2 >= 110576 && x2 <= 110579 || x2 >= 110581 && x2 <= 110587 || x2 === 110589 || x2 === 110590 || x2 >= 110592 && x2 <= 110882 || x2 === 110898 || x2 >= 110928 && x2 <= 110930 || x2 === 110933 || x2 >= 110948 && x2 <= 110951 || x2 >= 110960 && x2 <= 111355 || x2 >= 119552 && x2 <= 119638 || x2 >= 119648 && x2 <= 119670 || x2 === 126980 || x2 === 127183 || x2 === 127374 || x2 >= 127377 && x2 <= 127386 || x2 >= 127488 && x2 <= 127490 || x2 >= 127504 && x2 <= 127547 || x2 >= 127552 && x2 <= 127560 || x2 === 127568 || x2 === 127569 || x2 >= 127584 && x2 <= 127589 || x2 >= 127744 && x2 <= 127776 || x2 >= 127789 && x2 <= 127797 || x2 >= 127799 && x2 <= 127868 || x2 >= 127870 && x2 <= 127891 || x2 >= 127904 && x2 <= 127946 || x2 >= 127951 && x2 <= 127955 || x2 >= 127968 && x2 <= 127984 || x2 === 127988 || x2 >= 127992 && x2 <= 128062 || x2 === 128064 || x2 >= 128066 && x2 <= 128252 || x2 >= 128255 && x2 <= 128317 || x2 >= 128331 && x2 <= 128334 || x2 >= 128336 && x2 <= 128359 || x2 === 128378 || x2 === 128405 || x2 === 128406 || x2 === 128420 || x2 >= 128507 && x2 <= 128591 || x2 >= 128640 && x2 <= 128709 || x2 === 128716 || x2 >= 128720 && x2 <= 128722 || x2 >= 128725 && x2 <= 128727 || x2 >= 128732 && x2 <= 128735 || x2 === 128747 || x2 === 128748 || x2 >= 128756 && x2 <= 128764 || x2 >= 128992 && x2 <= 129003 || x2 === 129008 || x2 >= 129292 && x2 <= 129338 || x2 >= 129340 && x2 <= 129349 || x2 >= 129351 && x2 <= 129535 || x2 >= 129648 && x2 <= 129660 || x2 >= 129664 && x2 <= 129673 || x2 >= 129679 && x2 <= 129734 || x2 >= 129742 && x2 <= 129756 || x2 >= 129759 && x2 <= 129769 || x2 >= 129776 && x2 <= 129784 || x2 >= 131072 && x2 <= 196605 || x2 >= 196608 && x2 <= 262141;
}
function validate(codePoint) {
  if (!Number.isSafeInteger(codePoint)) {
    throw new TypeError(`Expected a code point, got \`${typeof codePoint}\`.`);
  }
}
function eastAsianWidth(codePoint, { ambiguousAsWide = false } = {}) {
  validate(codePoint);
  if (isFullWidth(codePoint) || isWide(codePoint) || ambiguousAsWide && isAmbiguous(codePoint)) {
    return 2;
  }
  return 1;
}
var emojiRegex = () => {
  return /[#*0-9]\uFE0F?\u20E3|[\xA9\xAE\u203C\u2049\u2122\u2139\u2194-\u2199\u21A9\u21AA\u231A\u231B\u2328\u23CF\u23ED-\u23EF\u23F1\u23F2\u23F8-\u23FA\u24C2\u25AA\u25AB\u25B6\u25C0\u25FB\u25FC\u25FE\u2600-\u2604\u260E\u2611\u2614\u2615\u2618\u2620\u2622\u2623\u2626\u262A\u262E\u262F\u2638-\u263A\u2640\u2642\u2648-\u2653\u265F\u2660\u2663\u2665\u2666\u2668\u267B\u267E\u267F\u2692\u2694-\u2697\u2699\u269B\u269C\u26A0\u26A7\u26AA\u26B0\u26B1\u26BD\u26BE\u26C4\u26C8\u26CF\u26D1\u26E9\u26F0-\u26F5\u26F7\u26F8\u26FA\u2702\u2708\u2709\u270F\u2712\u2714\u2716\u271D\u2721\u2733\u2734\u2744\u2747\u2757\u2763\u27A1\u2934\u2935\u2B05-\u2B07\u2B1B\u2B1C\u2B55\u3030\u303D\u3297\u3299]\uFE0F?|[\u261D\u270C\u270D](?:\uD83C[\uDFFB-\uDFFF]|\uFE0F)?|[\u270A\u270B](?:\uD83C[\uDFFB-\uDFFF])?|[\u23E9-\u23EC\u23F0\u23F3\u25FD\u2693\u26A1\u26AB\u26C5\u26CE\u26D4\u26EA\u26FD\u2705\u2728\u274C\u274E\u2753-\u2755\u2795-\u2797\u27B0\u27BF\u2B50]|\u26D3\uFE0F?(?:\u200D\uD83D\uDCA5)?|\u26F9(?:\uD83C[\uDFFB-\uDFFF]|\uFE0F)?(?:\u200D[\u2640\u2642]\uFE0F?)?|\u2764\uFE0F?(?:\u200D(?:\uD83D\uDD25|\uD83E\uDE79))?|\uD83C(?:[\uDC04\uDD70\uDD71\uDD7E\uDD7F\uDE02\uDE37\uDF21\uDF24-\uDF2C\uDF36\uDF7D\uDF96\uDF97\uDF99-\uDF9B\uDF9E\uDF9F\uDFCD\uDFCE\uDFD4-\uDFDF\uDFF5\uDFF7]\uFE0F?|[\uDF85\uDFC2\uDFC7](?:\uD83C[\uDFFB-\uDFFF])?|[\uDFC4\uDFCA](?:\uD83C[\uDFFB-\uDFFF])?(?:\u200D[\u2640\u2642]\uFE0F?)?|[\uDFCB\uDFCC](?:\uD83C[\uDFFB-\uDFFF]|\uFE0F)?(?:\u200D[\u2640\u2642]\uFE0F?)?|[\uDCCF\uDD8E\uDD91-\uDD9A\uDE01\uDE1A\uDE2F\uDE32-\uDE36\uDE38-\uDE3A\uDE50\uDE51\uDF00-\uDF20\uDF2D-\uDF35\uDF37-\uDF43\uDF45-\uDF4A\uDF4C-\uDF7C\uDF7E-\uDF84\uDF86-\uDF93\uDFA0-\uDFC1\uDFC5\uDFC6\uDFC8\uDFC9\uDFCF-\uDFD3\uDFE0-\uDFF0\uDFF8-\uDFFF]|\uDDE6\uD83C[\uDDE8-\uDDEC\uDDEE\uDDF1\uDDF2\uDDF4\uDDF6-\uDDFA\uDDFC\uDDFD\uDDFF]|\uDDE7\uD83C[\uDDE6\uDDE7\uDDE9-\uDDEF\uDDF1-\uDDF4\uDDF6-\uDDF9\uDDFB\uDDFC\uDDFE\uDDFF]|\uDDE8\uD83C[\uDDE6\uDDE8\uDDE9\uDDEB-\uDDEE\uDDF0-\uDDF7\uDDFA-\uDDFF]|\uDDE9\uD83C[\uDDEA\uDDEC\uDDEF\uDDF0\uDDF2\uDDF4\uDDFF]|\uDDEA\uD83C[\uDDE6\uDDE8\uDDEA\uDDEC\uDDED\uDDF7-\uDDFA]|\uDDEB\uD83C[\uDDEE-\uDDF0\uDDF2\uDDF4\uDDF7]|\uDDEC\uD83C[\uDDE6\uDDE7\uDDE9-\uDDEE\uDDF1-\uDDF3\uDDF5-\uDDFA\uDDFC\uDDFE]|\uDDED\uD83C[\uDDF0\uDDF2\uDDF3\uDDF7\uDDF9\uDDFA]|\uDDEE\uD83C[\uDDE8-\uDDEA\uDDF1-\uDDF4\uDDF6-\uDDF9]|\uDDEF\uD83C[\uDDEA\uDDF2\uDDF4\uDDF5]|\uDDF0\uD83C[\uDDEA\uDDEC-\uDDEE\uDDF2\uDDF3\uDDF5\uDDF7\uDDFC\uDDFE\uDDFF]|\uDDF1\uD83C[\uDDE6-\uDDE8\uDDEE\uDDF0\uDDF7-\uDDFB\uDDFE]|\uDDF2\uD83C[\uDDE6\uDDE8-\uDDED\uDDF0-\uDDFF]|\uDDF3\uD83C[\uDDE6\uDDE8\uDDEA-\uDDEC\uDDEE\uDDF1\uDDF4\uDDF5\uDDF7\uDDFA\uDDFF]|\uDDF4\uD83C\uDDF2|\uDDF5\uD83C[\uDDE6\uDDEA-\uDDED\uDDF0-\uDDF3\uDDF7-\uDDF9\uDDFC\uDDFE]|\uDDF6\uD83C\uDDE6|\uDDF7\uD83C[\uDDEA\uDDF4\uDDF8\uDDFA\uDDFC]|\uDDF8\uD83C[\uDDE6-\uDDEA\uDDEC-\uDDF4\uDDF7-\uDDF9\uDDFB\uDDFD-\uDDFF]|\uDDF9\uD83C[\uDDE6\uDDE8\uDDE9\uDDEB-\uDDED\uDDEF-\uDDF4\uDDF7\uDDF9\uDDFB\uDDFC\uDDFF]|\uDDFA\uD83C[\uDDE6\uDDEC\uDDF2\uDDF3\uDDF8\uDDFE\uDDFF]|\uDDFB\uD83C[\uDDE6\uDDE8\uDDEA\uDDEC\uDDEE\uDDF3\uDDFA]|\uDDFC\uD83C[\uDDEB\uDDF8]|\uDDFD\uD83C\uDDF0|\uDDFE\uD83C[\uDDEA\uDDF9]|\uDDFF\uD83C[\uDDE6\uDDF2\uDDFC]|\uDF44(?:\u200D\uD83D\uDFEB)?|\uDF4B(?:\u200D\uD83D\uDFE9)?|\uDFC3(?:\uD83C[\uDFFB-\uDFFF])?(?:\u200D(?:[\u2640\u2642]\uFE0F?(?:\u200D\u27A1\uFE0F?)?|\u27A1\uFE0F?))?|\uDFF3\uFE0F?(?:\u200D(?:\u26A7\uFE0F?|\uD83C\uDF08))?|\uDFF4(?:\u200D\u2620\uFE0F?|\uDB40\uDC67\uDB40\uDC62\uDB40(?:\uDC65\uDB40\uDC6E\uDB40\uDC67|\uDC73\uDB40\uDC63\uDB40\uDC74|\uDC77\uDB40\uDC6C\uDB40\uDC73)\uDB40\uDC7F)?)|\uD83D(?:[\uDC3F\uDCFD\uDD49\uDD4A\uDD6F\uDD70\uDD73\uDD76-\uDD79\uDD87\uDD8A-\uDD8D\uDDA5\uDDA8\uDDB1\uDDB2\uDDBC\uDDC2-\uDDC4\uDDD1-\uDDD3\uDDDC-\uDDDE\uDDE1\uDDE3\uDDE8\uDDEF\uDDF3\uDDFA\uDECB\uDECD-\uDECF\uDEE0-\uDEE5\uDEE9\uDEF0\uDEF3]\uFE0F?|[\uDC42\uDC43\uDC46-\uDC50\uDC66\uDC67\uDC6B-\uDC6D\uDC72\uDC74-\uDC76\uDC78\uDC7C\uDC83\uDC85\uDC8F\uDC91\uDCAA\uDD7A\uDD95\uDD96\uDE4C\uDE4F\uDEC0\uDECC](?:\uD83C[\uDFFB-\uDFFF])?|[\uDC6E\uDC70\uDC71\uDC73\uDC77\uDC81\uDC82\uDC86\uDC87\uDE45-\uDE47\uDE4B\uDE4D\uDE4E\uDEA3\uDEB4\uDEB5](?:\uD83C[\uDFFB-\uDFFF])?(?:\u200D[\u2640\u2642]\uFE0F?)?|[\uDD74\uDD90](?:\uD83C[\uDFFB-\uDFFF]|\uFE0F)?|[\uDC00-\uDC07\uDC09-\uDC14\uDC16-\uDC25\uDC27-\uDC3A\uDC3C-\uDC3E\uDC40\uDC44\uDC45\uDC51-\uDC65\uDC6A\uDC79-\uDC7B\uDC7D-\uDC80\uDC84\uDC88-\uDC8E\uDC90\uDC92-\uDCA9\uDCAB-\uDCFC\uDCFF-\uDD3D\uDD4B-\uDD4E\uDD50-\uDD67\uDDA4\uDDFB-\uDE2D\uDE2F-\uDE34\uDE37-\uDE41\uDE43\uDE44\uDE48-\uDE4A\uDE80-\uDEA2\uDEA4-\uDEB3\uDEB7-\uDEBF\uDEC1-\uDEC5\uDED0-\uDED2\uDED5-\uDED7\uDEDC-\uDEDF\uDEEB\uDEEC\uDEF4-\uDEFC\uDFE0-\uDFEB\uDFF0]|\uDC08(?:\u200D\u2B1B)?|\uDC15(?:\u200D\uD83E\uDDBA)?|\uDC26(?:\u200D(?:\u2B1B|\uD83D\uDD25))?|\uDC3B(?:\u200D\u2744\uFE0F?)?|\uDC41\uFE0F?(?:\u200D\uD83D\uDDE8\uFE0F?)?|\uDC68(?:\u200D(?:[\u2695\u2696\u2708]\uFE0F?|\u2764\uFE0F?\u200D\uD83D(?:\uDC8B\u200D\uD83D)?\uDC68|\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D(?:[\uDC68\uDC69]\u200D\uD83D(?:\uDC66(?:\u200D\uD83D\uDC66)?|\uDC67(?:\u200D\uD83D[\uDC66\uDC67])?)|[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uDC66(?:\u200D\uD83D\uDC66)?|\uDC67(?:\u200D\uD83D[\uDC66\uDC67])?)|\uD83E(?:[\uDDAF\uDDBC\uDDBD](?:\u200D\u27A1\uFE0F?)?|[\uDDB0-\uDDB3]))|\uD83C(?:\uDFFB(?:\u200D(?:[\u2695\u2696\u2708]\uFE0F?|\u2764\uFE0F?\u200D\uD83D(?:\uDC8B\u200D\uD83D)?\uDC68\uD83C[\uDFFB-\uDFFF]|\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E(?:[\uDDAF\uDDBC\uDDBD](?:\u200D\u27A1\uFE0F?)?|[\uDDB0-\uDDB3]|\uDD1D\u200D\uD83D\uDC68\uD83C[\uDFFC-\uDFFF])))?|\uDFFC(?:\u200D(?:[\u2695\u2696\u2708]\uFE0F?|\u2764\uFE0F?\u200D\uD83D(?:\uDC8B\u200D\uD83D)?\uDC68\uD83C[\uDFFB-\uDFFF]|\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E(?:[\uDDAF\uDDBC\uDDBD](?:\u200D\u27A1\uFE0F?)?|[\uDDB0-\uDDB3]|\uDD1D\u200D\uD83D\uDC68\uD83C[\uDFFB\uDFFD-\uDFFF])))?|\uDFFD(?:\u200D(?:[\u2695\u2696\u2708]\uFE0F?|\u2764\uFE0F?\u200D\uD83D(?:\uDC8B\u200D\uD83D)?\uDC68\uD83C[\uDFFB-\uDFFF]|\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E(?:[\uDDAF\uDDBC\uDDBD](?:\u200D\u27A1\uFE0F?)?|[\uDDB0-\uDDB3]|\uDD1D\u200D\uD83D\uDC68\uD83C[\uDFFB\uDFFC\uDFFE\uDFFF])))?|\uDFFE(?:\u200D(?:[\u2695\u2696\u2708]\uFE0F?|\u2764\uFE0F?\u200D\uD83D(?:\uDC8B\u200D\uD83D)?\uDC68\uD83C[\uDFFB-\uDFFF]|\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E(?:[\uDDAF\uDDBC\uDDBD](?:\u200D\u27A1\uFE0F?)?|[\uDDB0-\uDDB3]|\uDD1D\u200D\uD83D\uDC68\uD83C[\uDFFB-\uDFFD\uDFFF])))?|\uDFFF(?:\u200D(?:[\u2695\u2696\u2708]\uFE0F?|\u2764\uFE0F?\u200D\uD83D(?:\uDC8B\u200D\uD83D)?\uDC68\uD83C[\uDFFB-\uDFFF]|\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E(?:[\uDDAF\uDDBC\uDDBD](?:\u200D\u27A1\uFE0F?)?|[\uDDB0-\uDDB3]|\uDD1D\u200D\uD83D\uDC68\uD83C[\uDFFB-\uDFFE])))?))?|\uDC69(?:\u200D(?:[\u2695\u2696\u2708]\uFE0F?|\u2764\uFE0F?\u200D\uD83D(?:\uDC8B\u200D\uD83D)?[\uDC68\uDC69]|\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D(?:[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uDC66(?:\u200D\uD83D\uDC66)?|\uDC67(?:\u200D\uD83D[\uDC66\uDC67])?|\uDC69\u200D\uD83D(?:\uDC66(?:\u200D\uD83D\uDC66)?|\uDC67(?:\u200D\uD83D[\uDC66\uDC67])?))|\uD83E(?:[\uDDAF\uDDBC\uDDBD](?:\u200D\u27A1\uFE0F?)?|[\uDDB0-\uDDB3]))|\uD83C(?:\uDFFB(?:\u200D(?:[\u2695\u2696\u2708]\uFE0F?|\u2764\uFE0F?\u200D\uD83D(?:[\uDC68\uDC69]|\uDC8B\u200D\uD83D[\uDC68\uDC69])\uD83C[\uDFFB-\uDFFF]|\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E(?:[\uDDAF\uDDBC\uDDBD](?:\u200D\u27A1\uFE0F?)?|[\uDDB0-\uDDB3]|\uDD1D\u200D\uD83D[\uDC68\uDC69]\uD83C[\uDFFC-\uDFFF])))?|\uDFFC(?:\u200D(?:[\u2695\u2696\u2708]\uFE0F?|\u2764\uFE0F?\u200D\uD83D(?:[\uDC68\uDC69]|\uDC8B\u200D\uD83D[\uDC68\uDC69])\uD83C[\uDFFB-\uDFFF]|\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E(?:[\uDDAF\uDDBC\uDDBD](?:\u200D\u27A1\uFE0F?)?|[\uDDB0-\uDDB3]|\uDD1D\u200D\uD83D[\uDC68\uDC69]\uD83C[\uDFFB\uDFFD-\uDFFF])))?|\uDFFD(?:\u200D(?:[\u2695\u2696\u2708]\uFE0F?|\u2764\uFE0F?\u200D\uD83D(?:[\uDC68\uDC69]|\uDC8B\u200D\uD83D[\uDC68\uDC69])\uD83C[\uDFFB-\uDFFF]|\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E(?:[\uDDAF\uDDBC\uDDBD](?:\u200D\u27A1\uFE0F?)?|[\uDDB0-\uDDB3]|\uDD1D\u200D\uD83D[\uDC68\uDC69]\uD83C[\uDFFB\uDFFC\uDFFE\uDFFF])))?|\uDFFE(?:\u200D(?:[\u2695\u2696\u2708]\uFE0F?|\u2764\uFE0F?\u200D\uD83D(?:[\uDC68\uDC69]|\uDC8B\u200D\uD83D[\uDC68\uDC69])\uD83C[\uDFFB-\uDFFF]|\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E(?:[\uDDAF\uDDBC\uDDBD](?:\u200D\u27A1\uFE0F?)?|[\uDDB0-\uDDB3]|\uDD1D\u200D\uD83D[\uDC68\uDC69]\uD83C[\uDFFB-\uDFFD\uDFFF])))?|\uDFFF(?:\u200D(?:[\u2695\u2696\u2708]\uFE0F?|\u2764\uFE0F?\u200D\uD83D(?:[\uDC68\uDC69]|\uDC8B\u200D\uD83D[\uDC68\uDC69])\uD83C[\uDFFB-\uDFFF]|\uD83C[\uDF3E\uDF73\uDF7C\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E(?:[\uDDAF\uDDBC\uDDBD](?:\u200D\u27A1\uFE0F?)?|[\uDDB0-\uDDB3]|\uDD1D\u200D\uD83D[\uDC68\uDC69]\uD83C[\uDFFB-\uDFFE])))?))?|\uDC6F(?:\u200D[\u2640\u2642]\uFE0F?)?|\uDD75(?:\uD83C[\uDFFB-\uDFFF]|\uFE0F)?(?:\u200D[\u2640\u2642]\uFE0F?)?|\uDE2E(?:\u200D\uD83D\uDCA8)?|\uDE35(?:\u200D\uD83D\uDCAB)?|\uDE36(?:\u200D\uD83C\uDF2B\uFE0F?)?|\uDE42(?:\u200D[\u2194\u2195]\uFE0F?)?|\uDEB6(?:\uD83C[\uDFFB-\uDFFF])?(?:\u200D(?:[\u2640\u2642]\uFE0F?(?:\u200D\u27A1\uFE0F?)?|\u27A1\uFE0F?))?)|\uD83E(?:[\uDD0C\uDD0F\uDD18-\uDD1F\uDD30-\uDD34\uDD36\uDD77\uDDB5\uDDB6\uDDBB\uDDD2\uDDD3\uDDD5\uDEC3-\uDEC5\uDEF0\uDEF2-\uDEF8](?:\uD83C[\uDFFB-\uDFFF])?|[\uDD26\uDD35\uDD37-\uDD39\uDD3D\uDD3E\uDDB8\uDDB9\uDDCD\uDDCF\uDDD4\uDDD6-\uDDDD](?:\uD83C[\uDFFB-\uDFFF])?(?:\u200D[\u2640\u2642]\uFE0F?)?|[\uDDDE\uDDDF](?:\u200D[\u2640\u2642]\uFE0F?)?|[\uDD0D\uDD0E\uDD10-\uDD17\uDD20-\uDD25\uDD27-\uDD2F\uDD3A\uDD3F-\uDD45\uDD47-\uDD76\uDD78-\uDDB4\uDDB7\uDDBA\uDDBC-\uDDCC\uDDD0\uDDE0-\uDDFF\uDE70-\uDE7C\uDE80-\uDE89\uDE8F-\uDEC2\uDEC6\uDECE-\uDEDC\uDEDF-\uDEE9]|\uDD3C(?:\u200D[\u2640\u2642]\uFE0F?|\uD83C[\uDFFB-\uDFFF])?|\uDDCE(?:\uD83C[\uDFFB-\uDFFF])?(?:\u200D(?:[\u2640\u2642]\uFE0F?(?:\u200D\u27A1\uFE0F?)?|\u27A1\uFE0F?))?|\uDDD1(?:\u200D(?:[\u2695\u2696\u2708]\uFE0F?|\uD83C[\uDF3E\uDF73\uDF7C\uDF84\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E(?:[\uDDAF\uDDBC\uDDBD](?:\u200D\u27A1\uFE0F?)?|[\uDDB0-\uDDB3]|\uDD1D\u200D\uD83E\uDDD1|\uDDD1\u200D\uD83E\uDDD2(?:\u200D\uD83E\uDDD2)?|\uDDD2(?:\u200D\uD83E\uDDD2)?))|\uD83C(?:\uDFFB(?:\u200D(?:[\u2695\u2696\u2708]\uFE0F?|\u2764\uFE0F?\u200D(?:\uD83D\uDC8B\u200D)?\uD83E\uDDD1\uD83C[\uDFFC-\uDFFF]|\uD83C[\uDF3E\uDF73\uDF7C\uDF84\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E(?:[\uDDAF\uDDBC\uDDBD](?:\u200D\u27A1\uFE0F?)?|[\uDDB0-\uDDB3]|\uDD1D\u200D\uD83E\uDDD1\uD83C[\uDFFB-\uDFFF])))?|\uDFFC(?:\u200D(?:[\u2695\u2696\u2708]\uFE0F?|\u2764\uFE0F?\u200D(?:\uD83D\uDC8B\u200D)?\uD83E\uDDD1\uD83C[\uDFFB\uDFFD-\uDFFF]|\uD83C[\uDF3E\uDF73\uDF7C\uDF84\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E(?:[\uDDAF\uDDBC\uDDBD](?:\u200D\u27A1\uFE0F?)?|[\uDDB0-\uDDB3]|\uDD1D\u200D\uD83E\uDDD1\uD83C[\uDFFB-\uDFFF])))?|\uDFFD(?:\u200D(?:[\u2695\u2696\u2708]\uFE0F?|\u2764\uFE0F?\u200D(?:\uD83D\uDC8B\u200D)?\uD83E\uDDD1\uD83C[\uDFFB\uDFFC\uDFFE\uDFFF]|\uD83C[\uDF3E\uDF73\uDF7C\uDF84\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E(?:[\uDDAF\uDDBC\uDDBD](?:\u200D\u27A1\uFE0F?)?|[\uDDB0-\uDDB3]|\uDD1D\u200D\uD83E\uDDD1\uD83C[\uDFFB-\uDFFF])))?|\uDFFE(?:\u200D(?:[\u2695\u2696\u2708]\uFE0F?|\u2764\uFE0F?\u200D(?:\uD83D\uDC8B\u200D)?\uD83E\uDDD1\uD83C[\uDFFB-\uDFFD\uDFFF]|\uD83C[\uDF3E\uDF73\uDF7C\uDF84\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E(?:[\uDDAF\uDDBC\uDDBD](?:\u200D\u27A1\uFE0F?)?|[\uDDB0-\uDDB3]|\uDD1D\u200D\uD83E\uDDD1\uD83C[\uDFFB-\uDFFF])))?|\uDFFF(?:\u200D(?:[\u2695\u2696\u2708]\uFE0F?|\u2764\uFE0F?\u200D(?:\uD83D\uDC8B\u200D)?\uD83E\uDDD1\uD83C[\uDFFB-\uDFFE]|\uD83C[\uDF3E\uDF73\uDF7C\uDF84\uDF93\uDFA4\uDFA8\uDFEB\uDFED]|\uD83D[\uDCBB\uDCBC\uDD27\uDD2C\uDE80\uDE92]|\uD83E(?:[\uDDAF\uDDBC\uDDBD](?:\u200D\u27A1\uFE0F?)?|[\uDDB0-\uDDB3]|\uDD1D\u200D\uD83E\uDDD1\uD83C[\uDFFB-\uDFFF])))?))?|\uDEF1(?:\uD83C(?:\uDFFB(?:\u200D\uD83E\uDEF2\uD83C[\uDFFC-\uDFFF])?|\uDFFC(?:\u200D\uD83E\uDEF2\uD83C[\uDFFB\uDFFD-\uDFFF])?|\uDFFD(?:\u200D\uD83E\uDEF2\uD83C[\uDFFB\uDFFC\uDFFE\uDFFF])?|\uDFFE(?:\u200D\uD83E\uDEF2\uD83C[\uDFFB-\uDFFD\uDFFF])?|\uDFFF(?:\u200D\uD83E\uDEF2\uD83C[\uDFFB-\uDFFE])?))?)/g;
};
var segmenter = globalThis.Intl?.Segmenter ? new Intl.Segmenter : { segment: (str) => str.split("") };
var defaultIgnorableCodePointRegex = /^\p{Default_Ignorable_Code_Point}$/u;
function stringWidth$1(string, options = {}) {
  if (typeof string !== "string" || string.length === 0) {
    return 0;
  }
  const {
    ambiguousIsNarrow = true,
    countAnsiEscapeCodes = false
  } = options;
  if (!countAnsiEscapeCodes) {
    string = stripAnsi2(string);
  }
  if (string.length === 0) {
    return 0;
  }
  let width = 0;
  const eastAsianWidthOptions = { ambiguousAsWide: !ambiguousIsNarrow };
  for (const { segment: character } of segmenter.segment(string)) {
    const codePoint = character.codePointAt(0);
    if (codePoint <= 31 || codePoint >= 127 && codePoint <= 159) {
      continue;
    }
    if (codePoint >= 8203 && codePoint <= 8207 || codePoint === 65279) {
      continue;
    }
    if (codePoint >= 768 && codePoint <= 879 || codePoint >= 6832 && codePoint <= 6911 || codePoint >= 7616 && codePoint <= 7679 || codePoint >= 8400 && codePoint <= 8447 || codePoint >= 65056 && codePoint <= 65071) {
      continue;
    }
    if (codePoint >= 55296 && codePoint <= 57343) {
      continue;
    }
    if (codePoint >= 65024 && codePoint <= 65039) {
      continue;
    }
    if (defaultIgnorableCodePointRegex.test(character)) {
      continue;
    }
    if (emojiRegex().test(character)) {
      width += 2;
      continue;
    }
    width += eastAsianWidth(codePoint, eastAsianWidthOptions);
  }
  return width;
}
function isUnicodeSupported() {
  const { env: env2 } = g$1;
  const { TERM, TERM_PROGRAM } = env2;
  if (g$1.platform !== "win32") {
    return TERM !== "linux";
  }
  return Boolean(env2.WT_SESSION) || Boolean(env2.TERMINUS_SUBLIME) || env2.ConEmuTask === "{cmd::Cmder}" || TERM_PROGRAM === "Terminus-Sublime" || TERM_PROGRAM === "vscode" || TERM === "xterm-256color" || TERM === "alacritty" || TERM === "rxvt-unicode" || TERM === "rxvt-unicode-256color" || env2.TERMINAL_EMULATOR === "JetBrains-JediTerm";
}
var TYPE_COLOR_MAP = {
  info: "cyan",
  fail: "red",
  success: "green",
  ready: "green",
  start: "magenta"
};
var LEVEL_COLOR_MAP = {
  0: "red",
  1: "yellow"
};
var unicode = isUnicodeSupported();
var s = (c3, fallback) => unicode ? c3 : fallback;
var TYPE_ICONS = {
  error: s("✖", "×"),
  fatal: s("✖", "×"),
  ready: s("✔", "√"),
  warn: s("⚠", "‼"),
  info: s("ℹ", "i"),
  success: s("✔", "√"),
  debug: s("⚙", "D"),
  trace: s("→", "→"),
  fail: s("✖", "×"),
  start: s("◐", "o"),
  log: ""
};
function stringWidth(str) {
  const hasICU = typeof Intl === "object";
  if (!hasICU || !Intl.Segmenter) {
    return stripAnsi(str).length;
  }
  return stringWidth$1(str);
}

class FancyReporter extends BasicReporter {
  formatStack(stack, message, opts) {
    const indent = "  ".repeat((opts?.errorLevel || 0) + 1);
    return `
${indent}` + parseStack(stack, message).map((line) => "  " + line.replace(/^at +/, (m2) => colors.gray(m2)).replace(/\((.+)\)/, (_3, m2) => `(${colors.cyan(m2)})`)).join(`
${indent}`);
  }
  formatType(logObj, isBadge, opts) {
    const typeColor = TYPE_COLOR_MAP[logObj.type] || LEVEL_COLOR_MAP[logObj.level] || "gray";
    if (isBadge) {
      return getBgColor(typeColor)(colors.black(` ${logObj.type.toUpperCase()} `));
    }
    const _type = typeof TYPE_ICONS[logObj.type] === "string" ? TYPE_ICONS[logObj.type] : logObj.icon || logObj.type;
    return _type ? getColor2(typeColor)(_type) : "";
  }
  formatLogObj(logObj, opts) {
    const [message, ...additional] = this.formatArgs(logObj.args, opts).split(`
`);
    if (logObj.type === "box") {
      return box(characterFormat(message + (additional.length > 0 ? `
` + additional.join(`
`) : "")), {
        title: logObj.title ? characterFormat(logObj.title) : undefined,
        style: logObj.style
      });
    }
    const date = this.formatDate(logObj.date, opts);
    const coloredDate = date && colors.gray(date);
    const isBadge = logObj.badge ?? logObj.level < 2;
    const type = this.formatType(logObj, isBadge, opts);
    const tag = logObj.tag ? colors.gray(logObj.tag) : "";
    let line;
    const left = this.filterAndJoin([type, characterFormat(message)]);
    const right = this.filterAndJoin(opts.columns ? [tag, coloredDate] : [tag]);
    const space = (opts.columns || 0) - stringWidth(left) - stringWidth(right) - 2;
    line = space > 0 && (opts.columns || 0) >= 80 ? left + " ".repeat(space) + right : (right ? `${colors.gray(`[${right}]`)} ` : "") + left;
    line += characterFormat(additional.length > 0 ? `
` + additional.join(`
`) : "");
    if (logObj.type === "trace") {
      const _err = new Error("Trace: " + logObj.message);
      line += this.formatStack(_err.stack || "", _err.message);
    }
    return isBadge ? `
` + line + `
` : line;
  }
}
function characterFormat(str) {
  return str.replace(/`([^`]+)`/gm, (_3, m2) => colors.cyan(m2)).replace(/\s+_([^_]+)_\s+/gm, (_3, m2) => ` ${colors.underline(m2)} `);
}
function getColor2(color = "white") {
  return colors[color] || colors.white;
}
function getBgColor(color = "bgWhite") {
  return colors[`bg${color[0].toUpperCase()}${color.slice(1)}`] || colors.bgWhite;
}
function createConsola2(options = {}) {
  let level = _getDefaultLogLevel();
  if (process.env.CONSOLA_LEVEL) {
    level = Number.parseInt(process.env.CONSOLA_LEVEL) ?? level;
  }
  const consola2 = createConsola({
    level,
    defaults: { level },
    stdout: process.stdout,
    stderr: process.stderr,
    prompt: (...args) => Promise.resolve().then(() => (init_prompt(), exports_prompt)).then((m2) => m2.prompt(...args)),
    reporters: options.reporters || [
      options.fancy ?? !(T2 || R2) ? new FancyReporter : new BasicReporter
    ],
    ...options
  });
  return consola2;
}
function _getDefaultLogLevel() {
  if (g2) {
    return LogLevels.debug;
  }
  if (R2) {
    return LogLevels.warn;
  }
  return LogLevels.info;
}
var consola = createConsola2();
// ../../node_modules/.pnpm/citty@0.1.6/node_modules/citty/dist/index.mjs
function toArray(val) {
  if (Array.isArray(val)) {
    return val;
  }
  return val === undefined ? [] : [val];
}
function formatLineColumns(lines, linePrefix = "") {
  const maxLengh = [];
  for (const line of lines) {
    for (const [i2, element] of line.entries()) {
      maxLengh[i2] = Math.max(maxLengh[i2] || 0, element.length);
    }
  }
  return lines.map((l2) => l2.map((c3, i2) => linePrefix + c3[i2 === 0 ? "padStart" : "padEnd"](maxLengh[i2])).join("  ")).join(`
`);
}
function resolveValue(input) {
  return typeof input === "function" ? input() : input;
}

class CLIError extends Error {
  constructor(message, code) {
    super(message);
    this.code = code;
    this.name = "CLIError";
  }
}
var NUMBER_CHAR_RE = /\d/;
var STR_SPLITTERS = ["-", "_", "/", "."];
function isUppercase(char = "") {
  if (NUMBER_CHAR_RE.test(char)) {
    return;
  }
  return char !== char.toLowerCase();
}
function splitByCase(str, separators) {
  const splitters = separators ?? STR_SPLITTERS;
  const parts = [];
  if (!str || typeof str !== "string") {
    return parts;
  }
  let buff = "";
  let previousUpper;
  let previousSplitter;
  for (const char of str) {
    const isSplitter = splitters.includes(char);
    if (isSplitter === true) {
      parts.push(buff);
      buff = "";
      previousUpper = undefined;
      continue;
    }
    const isUpper = isUppercase(char);
    if (previousSplitter === false) {
      if (previousUpper === false && isUpper === true) {
        parts.push(buff);
        buff = char;
        previousUpper = isUpper;
        continue;
      }
      if (previousUpper === true && isUpper === false && buff.length > 1) {
        const lastChar = buff.at(-1);
        parts.push(buff.slice(0, Math.max(0, buff.length - 1)));
        buff = lastChar + char;
        previousUpper = isUpper;
        continue;
      }
    }
    buff += char;
    previousUpper = isUpper;
    previousSplitter = isSplitter;
  }
  parts.push(buff);
  return parts;
}
function upperFirst(str) {
  return str ? str[0].toUpperCase() + str.slice(1) : "";
}
function lowerFirst(str) {
  return str ? str[0].toLowerCase() + str.slice(1) : "";
}
function pascalCase(str, opts) {
  return str ? (Array.isArray(str) ? str : splitByCase(str)).map((p) => upperFirst(opts?.normalize ? p.toLowerCase() : p)).join("") : "";
}
function camelCase(str, opts) {
  return lowerFirst(pascalCase(str || "", opts));
}
function kebabCase(str, joiner) {
  return str ? (Array.isArray(str) ? str : splitByCase(str)).map((p) => p.toLowerCase()).join(joiner ?? "-") : "";
}
function toArr(any) {
  return any == undefined ? [] : Array.isArray(any) ? any : [any];
}
function toVal(out, key, val, opts) {
  let x2;
  const old = out[key];
  const nxt = ~opts.string.indexOf(key) ? val == undefined || val === true ? "" : String(val) : typeof val === "boolean" ? val : ~opts.boolean.indexOf(key) ? val === "false" ? false : val === "true" || (out._.push((x2 = +val, x2 * 0 === 0) ? x2 : val), !!val) : (x2 = +val, x2 * 0 === 0) ? x2 : val;
  out[key] = old == undefined ? nxt : Array.isArray(old) ? old.concat(nxt) : [old, nxt];
}
function parseRawArgs(args = [], opts = {}) {
  let k2;
  let arr;
  let arg;
  let name;
  let val;
  const out = { _: [] };
  let i2 = 0;
  let j = 0;
  let idx = 0;
  const len = args.length;
  const alibi = opts.alias !== undefined;
  const strict = opts.unknown !== undefined;
  const defaults = opts.default !== undefined;
  opts.alias = opts.alias || {};
  opts.string = toArr(opts.string);
  opts.boolean = toArr(opts.boolean);
  if (alibi) {
    for (k2 in opts.alias) {
      arr = opts.alias[k2] = toArr(opts.alias[k2]);
      for (i2 = 0;i2 < arr.length; i2++) {
        (opts.alias[arr[i2]] = arr.concat(k2)).splice(i2, 1);
      }
    }
  }
  for (i2 = opts.boolean.length;i2-- > 0; ) {
    arr = opts.alias[opts.boolean[i2]] || [];
    for (j = arr.length;j-- > 0; ) {
      opts.boolean.push(arr[j]);
    }
  }
  for (i2 = opts.string.length;i2-- > 0; ) {
    arr = opts.alias[opts.string[i2]] || [];
    for (j = arr.length;j-- > 0; ) {
      opts.string.push(arr[j]);
    }
  }
  if (defaults) {
    for (k2 in opts.default) {
      name = typeof opts.default[k2];
      arr = opts.alias[k2] = opts.alias[k2] || [];
      if (opts[name] !== undefined) {
        opts[name].push(k2);
        for (i2 = 0;i2 < arr.length; i2++) {
          opts[name].push(arr[i2]);
        }
      }
    }
  }
  const keys = strict ? Object.keys(opts.alias) : [];
  for (i2 = 0;i2 < len; i2++) {
    arg = args[i2];
    if (arg === "--") {
      out._ = out._.concat(args.slice(++i2));
      break;
    }
    for (j = 0;j < arg.length; j++) {
      if (arg.charCodeAt(j) !== 45) {
        break;
      }
    }
    if (j === 0) {
      out._.push(arg);
    } else if (arg.substring(j, j + 3) === "no-") {
      name = arg.slice(Math.max(0, j + 3));
      if (strict && !~keys.indexOf(name)) {
        return opts.unknown(arg);
      }
      out[name] = false;
    } else {
      for (idx = j + 1;idx < arg.length; idx++) {
        if (arg.charCodeAt(idx) === 61) {
          break;
        }
      }
      name = arg.substring(j, idx);
      val = arg.slice(Math.max(0, ++idx)) || i2 + 1 === len || ("" + args[i2 + 1]).charCodeAt(0) === 45 || args[++i2];
      arr = j === 2 ? [name] : name;
      for (idx = 0;idx < arr.length; idx++) {
        name = arr[idx];
        if (strict && !~keys.indexOf(name)) {
          return opts.unknown("-".repeat(j) + name);
        }
        toVal(out, name, idx + 1 < arr.length || val, opts);
      }
    }
  }
  if (defaults) {
    for (k2 in opts.default) {
      if (out[k2] === undefined) {
        out[k2] = opts.default[k2];
      }
    }
  }
  if (alibi) {
    for (k2 in out) {
      arr = opts.alias[k2] || [];
      while (arr.length > 0) {
        out[arr.shift()] = out[k2];
      }
    }
  }
  return out;
}
function parseArgs(rawArgs, argsDef) {
  const parseOptions = {
    boolean: [],
    string: [],
    mixed: [],
    alias: {},
    default: {}
  };
  const args = resolveArgs(argsDef);
  for (const arg of args) {
    if (arg.type === "positional") {
      continue;
    }
    if (arg.type === "string") {
      parseOptions.string.push(arg.name);
    } else if (arg.type === "boolean") {
      parseOptions.boolean.push(arg.name);
    }
    if (arg.default !== undefined) {
      parseOptions.default[arg.name] = arg.default;
    }
    if (arg.alias) {
      parseOptions.alias[arg.name] = arg.alias;
    }
  }
  const parsed = parseRawArgs(rawArgs, parseOptions);
  const [...positionalArguments] = parsed._;
  const parsedArgsProxy = new Proxy(parsed, {
    get(target, prop) {
      return target[prop] ?? target[camelCase(prop)] ?? target[kebabCase(prop)];
    }
  });
  for (const [, arg] of args.entries()) {
    if (arg.type === "positional") {
      const nextPositionalArgument = positionalArguments.shift();
      if (nextPositionalArgument !== undefined) {
        parsedArgsProxy[arg.name] = nextPositionalArgument;
      } else if (arg.default === undefined && arg.required !== false) {
        throw new CLIError(`Missing required positional argument: ${arg.name.toUpperCase()}`, "EARG");
      } else {
        parsedArgsProxy[arg.name] = arg.default;
      }
    } else if (arg.required && parsedArgsProxy[arg.name] === undefined) {
      throw new CLIError(`Missing required argument: --${arg.name}`, "EARG");
    }
  }
  return parsedArgsProxy;
}
function resolveArgs(argsDef) {
  const args = [];
  for (const [name, argDef] of Object.entries(argsDef || {})) {
    args.push({
      ...argDef,
      name,
      alias: toArray(argDef.alias)
    });
  }
  return args;
}
function defineCommand(def) {
  return def;
}
async function runCommand(cmd, opts) {
  const cmdArgs = await resolveValue(cmd.args || {});
  const parsedArgs = parseArgs(opts.rawArgs, cmdArgs);
  const context = {
    rawArgs: opts.rawArgs,
    args: parsedArgs,
    data: opts.data,
    cmd
  };
  if (typeof cmd.setup === "function") {
    await cmd.setup(context);
  }
  let result;
  try {
    const subCommands = await resolveValue(cmd.subCommands);
    if (subCommands && Object.keys(subCommands).length > 0) {
      const subCommandArgIndex = opts.rawArgs.findIndex((arg) => !arg.startsWith("-"));
      const subCommandName = opts.rawArgs[subCommandArgIndex];
      if (subCommandName) {
        if (!subCommands[subCommandName]) {
          throw new CLIError(`Unknown command \`${subCommandName}\``, "E_UNKNOWN_COMMAND");
        }
        const subCommand = await resolveValue(subCommands[subCommandName]);
        if (subCommand) {
          await runCommand(subCommand, {
            rawArgs: opts.rawArgs.slice(subCommandArgIndex + 1)
          });
        }
      } else if (!cmd.run) {
        throw new CLIError(`No command specified.`, "E_NO_COMMAND");
      }
    }
    if (typeof cmd.run === "function") {
      result = await cmd.run(context);
    }
  } finally {
    if (typeof cmd.cleanup === "function") {
      await cmd.cleanup(context);
    }
  }
  return { result };
}
async function resolveSubCommand(cmd, rawArgs, parent) {
  const subCommands = await resolveValue(cmd.subCommands);
  if (subCommands && Object.keys(subCommands).length > 0) {
    const subCommandArgIndex = rawArgs.findIndex((arg) => !arg.startsWith("-"));
    const subCommandName = rawArgs[subCommandArgIndex];
    const subCommand = await resolveValue(subCommands[subCommandName]);
    if (subCommand) {
      return resolveSubCommand(subCommand, rawArgs.slice(subCommandArgIndex + 1), cmd);
    }
  }
  return [cmd, parent];
}
async function showUsage(cmd, parent) {
  try {
    consola.log(await renderUsage(cmd, parent) + `
`);
  } catch (error) {
    consola.error(error);
  }
}
async function renderUsage(cmd, parent) {
  const cmdMeta = await resolveValue(cmd.meta || {});
  const cmdArgs = resolveArgs(await resolveValue(cmd.args || {}));
  const parentMeta = await resolveValue(parent?.meta || {});
  const commandName = `${parentMeta.name ? `${parentMeta.name} ` : ""}` + (cmdMeta.name || process.argv[1]);
  const argLines = [];
  const posLines = [];
  const commandsLines = [];
  const usageLine = [];
  for (const arg of cmdArgs) {
    if (arg.type === "positional") {
      const name = arg.name.toUpperCase();
      const isRequired = arg.required !== false && arg.default === undefined;
      const defaultHint = arg.default ? `="${arg.default}"` : "";
      posLines.push([
        "`" + name + defaultHint + "`",
        arg.description || "",
        arg.valueHint ? `<${arg.valueHint}>` : ""
      ]);
      usageLine.push(isRequired ? `<${name}>` : `[${name}]`);
    } else {
      const isRequired = arg.required === true && arg.default === undefined;
      const argStr = (arg.type === "boolean" && arg.default === true ? [
        ...(arg.alias || []).map((a2) => `--no-${a2}`),
        `--no-${arg.name}`
      ].join(", ") : [...(arg.alias || []).map((a2) => `-${a2}`), `--${arg.name}`].join(", ")) + (arg.type === "string" && (arg.valueHint || arg.default) ? `=${arg.valueHint ? `<${arg.valueHint}>` : `"${arg.default || ""}"`}` : "");
      argLines.push([
        "`" + argStr + (isRequired ? " (required)" : "") + "`",
        arg.description || ""
      ]);
      if (isRequired) {
        usageLine.push(argStr);
      }
    }
  }
  if (cmd.subCommands) {
    const commandNames = [];
    const subCommands = await resolveValue(cmd.subCommands);
    for (const [name, sub] of Object.entries(subCommands)) {
      const subCmd = await resolveValue(sub);
      const meta = await resolveValue(subCmd?.meta);
      commandsLines.push([`\`${name}\``, meta?.description || ""]);
      commandNames.push(name);
    }
    usageLine.push(commandNames.join("|"));
  }
  const usageLines = [];
  const version = cmdMeta.version || parentMeta.version;
  usageLines.push(colors.gray(`${cmdMeta.description} (${commandName + (version ? ` v${version}` : "")})`), "");
  const hasOptions = argLines.length > 0 || posLines.length > 0;
  usageLines.push(`${colors.underline(colors.bold("USAGE"))} \`${commandName}${hasOptions ? " [OPTIONS]" : ""} ${usageLine.join(" ")}\``, "");
  if (posLines.length > 0) {
    usageLines.push(colors.underline(colors.bold("ARGUMENTS")), "");
    usageLines.push(formatLineColumns(posLines, "  "));
    usageLines.push("");
  }
  if (argLines.length > 0) {
    usageLines.push(colors.underline(colors.bold("OPTIONS")), "");
    usageLines.push(formatLineColumns(argLines, "  "));
    usageLines.push("");
  }
  if (commandsLines.length > 0) {
    usageLines.push(colors.underline(colors.bold("COMMANDS")), "");
    usageLines.push(formatLineColumns(commandsLines, "  "));
    usageLines.push("", `Use \`${commandName} <command> --help\` for more information about a command.`);
  }
  return usageLines.filter((l2) => typeof l2 === "string").join(`
`);
}
async function runMain(cmd, opts = {}) {
  const rawArgs = opts.rawArgs || process.argv.slice(2);
  const showUsage$1 = opts.showUsage || showUsage;
  try {
    if (rawArgs.includes("--help") || rawArgs.includes("-h")) {
      await showUsage$1(...await resolveSubCommand(cmd, rawArgs));
      process.exit(0);
    } else if (rawArgs.length === 1 && rawArgs[0] === "--version") {
      const meta = typeof cmd.meta === "function" ? await cmd.meta() : await cmd.meta;
      if (!meta?.version) {
        throw new CLIError("No version specified", "E_NO_VERSION");
      }
      consola.log(meta.version);
    } else {
      await runCommand(cmd, { rawArgs });
    }
  } catch (error) {
    const isCLIError = error instanceof CLIError;
    if (!isCLIError) {
      consola.error(error, `
`);
    }
    if (isCLIError) {
      await showUsage$1(...await resolveSubCommand(cmd, rawArgs));
    }
    consola.error(error.message);
    process.exit(1);
  }
}

// src/index.ts
var import_picocolors12 = __toESM(require_picocolors(), 1);

// src/command/command-discovery.ts
function stripAnsi3(value) {
  const sgrPattern = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, "g");
  return value.replace(sgrPattern, "");
}
function filterUsageCommandChoices(line, hiddenCommands) {
  const match = /^(\s*USAGE\s+.+?\s+)([A-Za-z0-9_-]+(?:\|[A-Za-z0-9_-]+)+)(.*)$/.exec(stripAnsi3(line));
  if (!match) {
    return line;
  }
  const [, prefix, choices, suffix] = match;
  const visibleChoices = choices.split("|").filter((choice) => !hiddenCommands.has(choice));
  return `${prefix}${visibleChoices.join("|")}${suffix}`;
}
var registrationsByCommand = new WeakMap;
var positionalCandidatesByCommand = new WeakMap;
var helpAppendixByCommand = new WeakMap;
function buildRegisteredSubCommands(registrations) {
  return Object.fromEntries(registrations.map((registration) => [
    registration.name,
    registration.command
  ]));
}
function registerCommandGroup(command, registrations) {
  registrationsByCommand.set(command, registrations);
  return command;
}
function getCommandRegistrations(command) {
  return registrationsByCommand.get(command);
}
function getCommandRegistration(command, name) {
  return getCommandRegistrations(command)?.find((registration) => registration.name === name);
}
function normalizeRegisteredArgs(rootCommand, rawArgs) {
  const [name, ...commandArgs] = rawArgs;
  if (!name) {
    return [...rawArgs];
  }
  const registration = getCommandRegistration(rootCommand, name);
  if (!registration?.normalizeArgs) {
    return [...rawArgs];
  }
  return [name, ...registration.normalizeArgs(commandArgs)];
}
function registerPositionalCandidates(command, provider) {
  positionalCandidatesByCommand.set(command, provider);
  return command;
}
function getPositionalCandidateProvider(command) {
  return positionalCandidatesByCommand.get(command);
}
function registerCommandHelpAppendix(command, provider) {
  helpAppendixByCommand.set(command, provider);
  return command;
}
function getCommandHelpAppendixProvider(command) {
  return helpAppendixByCommand.get(command);
}

// src/command/ai-toolkit.command.ts
import { createHash as createHash3 } from "node:crypto";
import { readFile as readFile14 } from "node:fs/promises";
import { join as join15 } from "node:path";

// src/domain/ai-toolkit.ts
import { lstat, readdir, readFile as readFile3, realpath, stat } from "node:fs/promises";
import { isAbsolute, join as join3, relative, resolve, sep as sep2 } from "node:path";

// ../../node_modules/.pnpm/yaml@2.8.3/node_modules/yaml/dist/index.js
var composer = require_composer();
var Document = require_Document();
var Schema = require_Schema();
var errors = require_errors();
var Alias = require_Alias();
var identity = require_identity();
var Pair = require_Pair();
var Scalar = require_Scalar();
var YAMLMap = require_YAMLMap();
var YAMLSeq = require_YAMLSeq();
var cst = require_cst();
var lexer = require_lexer();
var lineCounter = require_line_counter();
var parser = require_parser();
var publicApi = require_public_api();
var visit = require_visit();
var $Composer = composer.Composer;
var $Document = Document.Document;
var $Schema = Schema.Schema;
var $YAMLError = errors.YAMLError;
var $YAMLParseError = errors.YAMLParseError;
var $YAMLWarning = errors.YAMLWarning;
var $Alias = Alias.Alias;
var $isAlias = identity.isAlias;
var $isCollection = identity.isCollection;
var $isDocument = identity.isDocument;
var $isMap = identity.isMap;
var $isNode = identity.isNode;
var $isPair = identity.isPair;
var $isScalar = identity.isScalar;
var $isSeq = identity.isSeq;
var $Pair = Pair.Pair;
var $Scalar = Scalar.Scalar;
var $YAMLMap = YAMLMap.YAMLMap;
var $YAMLSeq = YAMLSeq.YAMLSeq;
var $Lexer = lexer.Lexer;
var $LineCounter = lineCounter.LineCounter;
var $Parser = parser.Parser;
var $parse = publicApi.parse;
var $parseAllDocuments = publicApi.parseAllDocuments;
var $parseDocument = publicApi.parseDocument;
var $stringify = publicApi.stringify;
var $visit = visit.visit;
var $visitAsync = visit.visitAsync;

// src/domain/chc-config-store.ts
import { randomUUID as randomUUID2 } from "node:crypto";
import {
  mkdir as mkdir2,
  readFile as readFile2,
  rename as rename2,
  rmdir,
  unlink,
  writeFile as writeFile2
} from "node:fs/promises";
import { dirname as dirname2, join as join2 } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

// src/domain/obsidian-mcp.mjs
import { spawnSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
var defaultObsidianUrl = "http://127.0.0.1:27123/mcp/";
var authCommand = "chc config set mcp.obsidian.local.apiKey";
var protocol = "2025-06-18";
var protocols = new Set(["2024-11-05", "2025-03-26", protocol, "2025-11-25"]);
function normalizeObsidianUrl(value) {
  const url = typeof value === "string" ? URL.parse(value.trim()) : null;
  if (!url || !["http:", "https:"].includes(url.protocol) || !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) || url.username || url.password || url.search || url.hash || !["/", "/mcp", "/mcp/"].includes(url.pathname))
    throw new Error("mcp.obsidian.local.url requires an HTTP or HTTPS loopback address with / or /mcp/.");
  if (url.hostname === "localhost")
    url.hostname = "127.0.0.1";
  url.pathname = "/mcp/";
  return url.href;
}
function obsidianLocalSettings(config) {
  const local = config?.mcp?.obsidian?.local;
  const legacyVault = config?.obsidian?.vault ?? local?.vault;
  const url = local?.url === undefined ? defaultObsidianUrl : normalizeObsidianUrl(local.url);
  return {
    legacyVault,
    url,
    configuredUrl: local?.url !== undefined
  };
}
function validateObsidianApiKey(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9._~+/=-]{1,1024}$/.test(value))
    throw new Error("Enter the API key from Obsidian settings.");
  return value;
}
function credentialId(url) {
  return `cthutool-obsidian-local-${createHash("sha256").update(url).digest("hex")}`;
}
function legacyCredentialId(vault, url) {
  const path = process.platform === "win32" ? vault.toLowerCase() : vault;
  return "cthutool-obsidian-local-" + createHash("sha256").update(path).update("\x00").update(url).digest("hex");
}
function credentialCommand(command, args, input) {
  return spawnSync(command, args, {
    input,
    encoding: "utf8",
    windowsHide: true,
    timeout: 30000,
    maxBuffer: 16384
  });
}
function dpapi(input, protect) {
  const command = join(process.env.SystemRoot ?? "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
  const scope = "[System.Security.Cryptography.DataProtectionScope]::CurrentUser";
  const api = "[System.Security.Cryptography.ProtectedData]";
  const script = protect ? `$bytes = [Text.Encoding]::UTF8.GetBytes([Console]::In.ReadToEnd()); [Console]::Write([Convert]::ToBase64String(${api}::Protect($bytes, $null, ${scope})))` : `$bytes = [Convert]::FromBase64String([Console]::In.ReadToEnd()); [Console]::Write([Text.Encoding]::UTF8.GetString(${api}::Unprotect($bytes, $null, ${scope})))`;
  const result = credentialCommand(command, [
    "-NoLogo",
    "-NoProfile",
    "-NonInteractive",
    "-Command",
    "$ErrorActionPreference = 'Stop'; Add-Type -AssemblyName System.Security; " + script
  ], input);
  if (result.status !== 0 || !result.stdout?.trim())
    throw new Error("Could not access the Windows-protected Obsidian credential.");
  return result.stdout.trim();
}
async function readCredential(home, id, statusOnly) {
  if (process.platform === "win32") {
    const encrypted = await readFile(join(home, ".cthutool", "credentials", id), "utf8").catch((error) => {
      if (error.code !== "ENOENT")
        throw error;
    });
    if (encrypted === undefined)
      return;
    if (statusOnly)
      return true;
    return validateObsidianApiKey(dpapi(encrypted, false));
  }
  if (process.platform === "darwin") {
    const result2 = credentialCommand("/usr/bin/security", [
      "find-generic-password",
      "-s",
      id,
      ...statusOnly ? [] : ["-w"]
    ]);
    if (result2.status === 44)
      return;
    if (result2.status !== 0)
      throw new Error("Could not access the macOS Keychain.");
    return statusOnly ? true : validateObsidianApiKey(result2.stdout.trim());
  }
  const result = credentialCommand("secret-tool", ["lookup", "service", id]);
  if (result.status === 1 && !result.stderr?.trim())
    return;
  if (result.status !== 0)
    throw new Error("Could not access Secret Service. Install secret-tool and unlock the desktop keyring.");
  return statusOnly ? true : validateObsidianApiKey(result.stdout.trim());
}
async function readObsidianCredential(home, settings, statusOnly = false) {
  const credential = await readCredential(home, credentialId(settings.url), statusOnly);
  if (credential !== undefined)
    return credential;
  const legacyVault = settings.legacyVault;
  if (typeof legacyVault === "string" && legacyVault) {
    return readCredential(home, legacyCredentialId(legacyVault, settings.url), statusOnly);
  }
}
async function storeObsidianCredential(home, settings, key) {
  validateObsidianApiKey(key);
  const id = credentialId(settings.url);
  if (process.platform === "win32") {
    const encrypted = dpapi(key, true);
    const path = join(home, ".cthutool", "credentials", id);
    const temporary = `${path}.${randomUUID()}`;
    await mkdir(dirname(path), { recursive: true, mode: 448 });
    try {
      await writeFile(temporary, encrypted, { flag: "wx", mode: 384 });
      await rename(temporary, path);
    } finally {
      await rm(temporary, { force: true });
    }
    return;
  }
  if (process.platform === "darwin") {
    credentialCommand("/usr/bin/security", ["-i"], `add-generic-password -U -a CthuTool -s ${id} -w ${key}
`);
    if (await readCredential(home, id, false) !== key)
      throw new Error("Could not save the Obsidian API key in the macOS Keychain.");
    return;
  }
  const result = credentialCommand("secret-tool", ["store", "--label=CthuTool Obsidian MCP", "service", id], key);
  if (result.status !== 0)
    throw new Error("Could not save the Obsidian API key. Install secret-tool and unlock the desktop keyring.");
}
async function readReply(response, id) {
  if (response.headers["content-type"]?.includes("text/event-stream")) {
    const lines = createInterface({ input: response, crlfDelay: Infinity });
    let data = [];
    try {
      for await (const line of lines) {
        if (line.startsWith("data:"))
          data.push(line.slice(5).trimStart());
        if (line !== "" || !data.length)
          continue;
        const message2 = JSON.parse(data.join(`
`));
        if (message2.id === id)
          return message2;
        data = [];
      }
    } finally {
      lines.close();
    }
    throw new Error("Obsidian closed the MCP response before replying.");
  }
  const chunks = [];
  for await (const chunk of response)
    chunks.push(chunk);
  const message = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  if (message.id !== id)
    throw new Error("Obsidian returned an invalid MCP response.");
  return message;
}
async function checkObsidianConnection(settings, apiKey, signal) {
  const key = validateObsidianApiKey(apiKey);
  const url = normalizeObsidianUrl(settings.url);
  const secure = url.startsWith("https:");
  const request = secure ? httpsRequest : httpRequest;
  let sessionId;
  let upstreamProtocol;
  async function forward(message) {
    const body = JSON.stringify({ jsonrpc: "2.0", ...message });
    const response = await new Promise((resolve, reject) => {
      const outgoing = request(url, {
        method: "POST",
        agent: false,
        ...secure ? { rejectUnauthorized: true } : {},
        signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(30000)]) : AbortSignal.timeout(30000),
        headers: {
          Authorization: `Bearer ${key}`,
          Accept: "application/json, text/event-stream",
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
          ...sessionId ? { "Mcp-Session-Id": sessionId } : {},
          ...upstreamProtocol ? { "MCP-Protocol-Version": upstreamProtocol } : {}
        }
      }, resolve);
      outgoing.once("error", (error) => reject(new Error(/CERT|SELF_SIGNED|UNABLE_TO_VERIFY_LEAF_SIGNATURE/.test(String(error.code)) ? "Obsidian HTTPS certificate could not be verified. Use a trusted HTTPS certificate or the enabled local HTTP endpoint." : secure ? "Could not connect to Obsidian MCP. Open Obsidian and check the MCP address." : "Could not connect to Obsidian MCP. Enable the HTTP server in Local REST API with MCP and check the address.")));
      outgoing.end(body);
    });
    try {
      if (response.statusCode === 401 || response.statusCode === 403)
        throw new Error(`Obsidian MCP rejected the API key. Run ${authCommand}.`);
      if (response.statusCode === 404)
        throw new Error("Obsidian MCP is unavailable at this endpoint. Check the URL and update Local REST API with MCP.");
      if (response.statusCode < 200 || response.statusCode >= 300)
        throw new Error(`Obsidian MCP returned HTTP ${response.statusCode}.`);
      sessionId = response.headers["mcp-session-id"] ?? sessionId;
      return Object.hasOwn(message, "id") ? await readReply(response, message.id) : undefined;
    } finally {
      response.destroy();
    }
  }
  const reply = await forward({
    id: "cthutool-initialize",
    method: "initialize",
    params: {
      protocolVersion: protocol,
      capabilities: {},
      clientInfo: { name: "cthu-toolkit-obsidian", version: "1.0.0" }
    }
  });
  if (!reply.result?.capabilities?.tools || !protocols.has(reply.result.protocolVersion))
    throw new Error("Obsidian MCP did not negotiate a supported tools protocol.");
  upstreamProtocol = reply.result.protocolVersion;
  await forward({ method: "notifications/initialized" });
}

// src/domain/chc-config-store.ts
var ankiUrlKey = "mcp.anki.remote.url";
var ankiUrlSetup = `chc config set ${ankiUrlKey} <url>`;
var defaultAnkiRemoteUrl = "https://anki.shadowsnexus.com/mcp";
var ankiLocalUrlKey = "mcp.anki.local.url";
var defaultAnkiLocalUrl = "http://127.0.0.1:8765/api/v1";
var obsidianUrlKey = "mcp.obsidian.local.url";
var obsidianApiKey = "mcp.obsidian.local.apiKey";
function chcConfigPath(home) {
  return join2(home, ".cthutool", "config.json");
}
function asRecord(value) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Expected a JSON object");
  return value;
}
async function readConfig(path) {
  try {
    return asRecord(JSON.parse(await readFile2(path, "utf8")));
  } catch (error) {
    if (error.code === "ENOENT")
      return;
    throw new Error(`Unable to read CHC configuration at ${path}. Check that it is readable and contains a JSON object.`, { cause: error });
  }
}
function mcpEntries(config) {
  return config.mcp === undefined ? {} : asRecord(config.mcp);
}
function ankiEntries(mcp) {
  return mcp.anki === undefined ? {} : asRecord(mcp.anki);
}
function validateAnkiUrl(value) {
  const url = typeof value === "string" && /^https:\/\//i.test(value.trim()) ? URL.parse(value.trim()) : null;
  if (!url || url.protocol !== "https:" || url.username || url.password || url.search || url.hash)
    throw new Error(`${ankiUrlKey} requires an absolute HTTPS URL without credentials, a query, or a fragment.`);
  return url.href;
}
async function readAnkiUrl(home) {
  const config = await readConfig(chcConfigPath(home));
  if (!config)
    return;
  const anki = ankiEntries(mcpEntries(config));
  const url = subsection(anki, "remote").url ?? anki.url;
  return url === undefined ? undefined : validateAnkiUrl(url);
}
function normalizeAnkiLocalUrl(value) {
  const url = typeof value === "string" ? URL.parse(value.trim()) : null;
  if (!url || url.protocol !== "http:" || !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) || url.username || url.password || url.search || url.hash)
    throw new Error(`${ankiLocalUrlKey} requires a loopback HTTP URL without credentials, a query, or a fragment.`);
  if (url.pathname === "/")
    url.pathname = "/api/v1";
  return url.href;
}
async function readAnkiLocalUrl(home) {
  const config = await readConfig(chcConfigPath(home));
  const anki = ankiEntries(mcpEntries(config ?? {}));
  const { url } = subsection(anki, "local");
  return url === undefined ? undefined : normalizeAnkiLocalUrl(url);
}
async function updateAnkiSetting(home, connection, url) {
  await updateConfig(home, (current) => {
    const mcp = mcpEntries(current);
    const anki = { ...ankiEntries(mcp) };
    const legacy = Object.hasOwn(anki, "url");
    if (legacy) {
      const remote = subsection(anki, "remote");
      if (remote.url === undefined)
        anki.remote = { ...remote, url: anki.url };
      delete anki.url;
    }
    const section = subsection(anki, connection);
    if (url === undefined && !Object.hasOwn(section, "url") && !legacy)
      return;
    const next = updated(section, "url", url);
    if (Object.keys(next).length)
      anki[connection] = next;
    else
      delete anki[connection];
    const nextMcp = { ...mcp };
    if (Object.keys(anki).length)
      nextMcp.anki = anki;
    else
      delete nextMcp.anki;
    const nextConfig = { ...current };
    if (Object.keys(nextMcp).length)
      nextConfig.mcp = nextMcp;
    else
      delete nextConfig.mcp;
    return nextConfig;
  });
}
async function updateAnkiUrl(home, value) {
  const url = value === undefined ? undefined : validateAnkiUrl(value);
  await updateAnkiSetting(home, "remote", url);
}
async function updateAnkiLocalUrl(home, value) {
  await updateAnkiSetting(home, "local", value === undefined ? undefined : normalizeAnkiLocalUrl(value));
}
function subsection(parent, key) {
  return parent[key] === undefined ? {} : asRecord(parent[key]);
}
function updated(record, key, value) {
  const next = { ...record };
  if (value === undefined)
    delete next[key];
  else
    next[key] = value;
  return next;
}
function updateLocalObsidian(current, change) {
  const mcp = mcpEntries(current);
  const obsidian = subsection(mcp, "obsidian");
  const next = change(subsection(obsidian, "local"));
  if (!next)
    return;
  return {
    ...current,
    mcp: { ...mcp, obsidian: { ...obsidian, local: next } }
  };
}
async function updateObsidianSetting(home, value) {
  await updateConfig(home, (current) => updateLocalObsidian(current, (local) => updated(local, "url", value === undefined ? undefined : normalizeObsidianUrl(value))));
}
async function updateConfig(home, update) {
  const path = chcConfigPath(home);
  const lock = `${path}.lock`;
  await mkdir2(dirname2(path), { recursive: true, mode: 448 });
  const deadline = Date.now() + 5000;
  while (true) {
    try {
      await mkdir2(lock, { mode: 448 });
      break;
    } catch (error) {
      if (error.code !== "EEXIST")
        throw error;
      if (Date.now() >= deadline)
        throw new Error(`Another CHC configuration update is in progress. Retry once it finishes. Lock: ${lock}`);
      await delay(50);
    }
  }
  try {
    const current = await readConfig(path) ?? {};
    const next = update(current);
    if (!next)
      return;
    const temporary = `${path}.${randomUUID2()}.tmp`;
    try {
      await writeFile2(temporary, `${JSON.stringify(next, null, 2)}
`, {
        flag: "wx",
        mode: 384
      });
      await rename2(temporary, path);
    } finally {
      await unlink(temporary).catch((error) => {
        if (error.code !== "ENOENT")
          throw error;
      });
    }
  } finally {
    await rmdir(lock);
  }
}

// src/domain/ai-toolkit.ts
var toolkitId = "cthu-ai-toolkit";
var toolkitName = "Cthu AI Toolkit";
var toolkitIconPath = "assets/icon.png";
var toolkitTargets = [
  "chatgpt-desktop",
  "chatgpt-web",
  "antigravity",
  "hermes",
  "claude-3p",
  "deepseek-harness"
];
var toolkitTargetLabels = {
  "chatgpt-desktop": "ChatGPT Desktop",
  "chatgpt-web": "ChatGPT Web",
  antigravity: "Antigravity",
  hermes: "Hermes",
  "claude-3p": "Claude Desktop (3P)",
  "deepseek-harness": "DeepSeek Harness"
};
var legacyToolkitTargets = {
  "chatgpt-desktop": "codex",
  "chatgpt-web": "chatgpt"
};
var toolkitIconTargets = new Set([
  "chatgpt-desktop",
  "chatgpt-web",
  "antigravity",
  "deepseek-harness"
]);
var identifier = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
var releaseVersion = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
var distributionFile = "distribution.yaml";
var hookTargets = new Set([
  "chatgpt-desktop",
  "antigravity",
  "hermes",
  "deepseek-harness",
  "claude-3p"
]);
var cardTargets = new Set([
  "chatgpt-desktop",
  "antigravity",
  "deepseek-harness"
]);
var standaloneStdioTargets = new Set([
  "chatgpt-desktop",
  "antigravity",
  "hermes",
  "claude-3p",
  "deepseek-harness"
]);
function toolkitRecord(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : undefined;
}
function requiredRecord(value, label) {
  const result = toolkitRecord(value);
  if (!result)
    throw new Error(`${label} must be a mapping`);
  return result;
}
function strings(value, label) {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new Error(`${label} must be a list of strings`);
  }
  const seen = new Set;
  for (const entry of value) {
    if (seen.has(entry))
      throw new Error(`${label} contains duplicate entry: ${entry}`);
    seen.add(entry);
  }
  return value;
}
function resolveToolkitTarget(name) {
  return toolkitTargets.find((candidate) => candidate === name || legacyToolkitTargets[candidate] === name);
}
function declaredTargets(value) {
  const entries = requiredRecord(value, "targets");
  const unknown = Object.keys(entries).filter((name) => !toolkitTargets.some((target) => target === name));
  if (unknown.length)
    throw new Error(`Unknown target: ${unknown.join(", ")}`);
  const missing = toolkitTargets.filter((target) => !Object.hasOwn(entries, target));
  if (missing.length)
    throw new Error(`targets must declare every target; missing: ${missing.join(", ")}`);
  return entries;
}
function selectToolkitTargets(value) {
  if (value === "all")
    return toolkitTargets;
  const target = typeof value === "string" ? resolveToolkitTarget(value) : undefined;
  if (target)
    return [target];
  throw new Error(`Use --target with all or one of ${toolkitTargets.join(", ")}`);
}
function isToolkitReleaseVersion(value) {
  return typeof value === "string" && releaseVersion.test(value);
}
function chatgptToolkitArchivePath(state, version, target = "chatgpt-web") {
  return resolve(state, "artifacts", version, target, `${toolkitId}-${target}-${version}.zip`);
}
async function readToolkitRelease(root) {
  const manifest = requiredRecord($parse(await readFile3(join3(root, "toolkit.yaml"), "utf8")), "toolkit.yaml");
  if (!isToolkitReleaseVersion(manifest.version)) {
    throw new Error("toolkit.yaml version must be a major.minor.patch release");
  }
  const { icon } = manifest;
  if (icon !== undefined && (typeof icon !== "string" || !icon.endsWith(".png")))
    throw new Error("toolkit.yaml icon must be a relative PNG path");
  const oldTargets = Object.values(toolkitRecord(manifest.targets) ?? {});
  if (Object.hasOwn(manifest, "skills") || oldTargets.some((value) => Object.hasOwn(toolkitRecord(value) ?? {}, "skills"))) {
    throw new Error("Move centralized skill definitions and target lists in toolkit.yaml into each skill’s distribution.yaml");
  }
  if (Object.hasOwn(manifest, "targets") || Object.hasOwn(manifest, "bindings"))
    throw new Error("Move centralized MCP definitions in toolkit.yaml into each MCP directory");
  const sourceRoot = await realpath(root);
  const [skills, mcp, hooks] = await Promise.all([
    readDistributions(sourceRoot, "skills", async (name, directory, targets, definition) => {
      rejectUnknownFields(definition, ["targets", "resources", "requires"]);
      return {
        directory,
        name,
        targets,
        resources: strings(definition.resources ?? [], "resources"),
        requires: strings(definition.requires ?? [], "requires")
      };
    }),
    readDistributions(sourceRoot, "mcp", async (name, directory, targets, definition) => {
      rejectUnknownFields(definition, ["targets", "mode"]);
      const mcpFile = join3(directory, "mcp.yaml");
      try {
        const mcp2 = await readDeclaration(directory, "mcp.yaml");
        if (mcp2.transport === "stdio") {
          if (definition.mode === undefined)
            return;
          if (definition.mode !== "standalone")
            throw new Error("stdio mode must be standalone");
          if (targets.some((target) => !standaloneStdioTargets.has(target)))
            throw new Error("Standalone stdio MCP selects a target without a local server adapter");
          rejectUnknownFields(mcp2, [
            "transport",
            "entry",
            "tool",
            "resources",
            "appMessages",
            "claudeCode",
            "antigravityName"
          ]);
          if (typeof mcp2.entry !== "string" || mcp2.tool !== undefined && (typeof mcp2.tool !== "string" || !/^[a-zA-Z0-9_-]+$/.test(mcp2.tool)) || !["deny", "approve", "allow"].includes(String(mcp2.appMessages ?? "deny")))
            throw new Error("Invalid standalone stdio MCP declaration");
          if (mcp2.claudeCode !== undefined && typeof mcp2.claudeCode !== "boolean")
            throw new Error("claudeCode must be true or false");
          if (mcp2.antigravityName !== undefined && (typeof mcp2.antigravityName !== "string" || !identifier.test(mcp2.antigravityName)))
            throw new Error("Invalid standalone MCP Antigravity name");
          return {
            name,
            directory,
            targets,
            entry: mcp2.entry,
            tool: mcp2.tool,
            resources: strings(mcp2.resources ?? [], "resources"),
            appMessages: mcp2.appMessages ?? "deny",
            claudeCode: mcp2.claudeCode,
            antigravityName: mcp2.antigravityName,
            enabledTools: []
          };
        }
        if (definition.mode !== undefined)
          throw new Error("MCP mode is only supported for standalone stdio");
        rejectUnknownFields(mcp2, [
          "transport",
          "urlConfigKey",
          "url",
          "auth",
          "apiKeyConfigKey",
          "enabledTools"
        ]);
        if (mcp2.transport !== "streamable-http")
          throw new Error("transport must be streamable-http");
        const anki = mcp2.urlConfigKey === ankiUrlKey || mcp2.urlConfigKey === "mcp.anki.url";
        const obsidian = mcp2.urlConfigKey === obsidianUrlKey;
        const configured = anki || obsidian;
        const hosted = typeof mcp2.url === "string" && /^https:\/\/[^\s/]+(?:\/[^\s]*)?$/.test(mcp2.url);
        if (mcp2.urlConfigKey !== undefined && !configured || mcp2.url !== undefined && !hosted)
          throw new Error("Unsupported MCP URL source");
        if (configured === hosted)
          throw new Error("Declare exactly one supported MCP URL source");
        if (anki && mcp2.auth !== undefined)
          throw new Error("Anki MCP URLs cannot declare auth");
        if (obsidian && (mcp2.auth !== "bearer" || mcp2.apiKeyConfigKey !== obsidianApiKey))
          throw new Error("Obsidian MCP requires bearer authentication using the local API key");
        if (!obsidian && mcp2.apiKeyConfigKey !== undefined)
          throw new Error("Unsupported MCP API key source");
        if (obsidian && targets.includes("chatgpt-web"))
          throw new Error("Local Obsidian MCP is only available on local targets");
        if (hosted && mcp2.auth !== "oauth")
          throw new Error("Hosted MCP URLs require OAuth");
        if (hosted && targets.some((target) => target !== "hermes" && target !== "claude-3p"))
          throw new Error("Hosted OAuth MCP supports Hermes and Claude 3P");
        const enabledTools = strings(mcp2.enabledTools ?? [], "enabledTools");
        if (anki && !enabledTools.length || (hosted || obsidian) && enabledTools.length || enabledTools.some((tool) => !/^[a-zA-Z0-9_-]+$/.test(tool)))
          throw new Error("enabledTools must match the MCP URL source");
        return {
          name,
          targets,
          ...obsidian ? { urlConfigKey: obsidianUrlKey, auth: "bearer" } : anki ? { urlConfigKey: ankiUrlKey } : { url: mcp2.url, auth: "oauth" },
          enabledTools
        };
      } catch (error) {
        throw new Error(`${mcpFile}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
      }
    }).then((entries) => entries.filter((entry) => entry !== undefined)),
    readDeclaredComponents(sourceRoot, "hooks", async (name, directory, definition) => {
      rejectUnknownFields(definition, ["targets", "resources"]);
      const declared = declaredTargets(definition.targets);
      const targets = {};
      for (const target of toolkitTargets) {
        const selection = declared[target];
        if (selection === false)
          continue;
        const config = requiredRecord(selection, target);
        rejectUnknownFields(config, ["feedback"]);
        if (typeof config.feedback !== "string" || !identifier.test(config.feedback))
          throw new Error(`${target} feedback must be markdown or a companion MCP ID`);
        targets[target] = config.feedback;
      }
      if (!Object.keys(targets).length)
        throw new Error("targets must select at least one target");
      return {
        name,
        directory,
        targets,
        resources: strings(definition.resources ?? [], "resources")
      };
    })
  ]);
  return { root, version: manifest.version, icon, skills, mcp, hooks };
}
function rejectUnknownFields(definition, allowed) {
  const unknown = Object.keys(definition).filter((field) => !allowed.includes(field));
  if (unknown.length)
    throw new Error(`Unknown fields: ${unknown.join(", ")}`);
}
async function readDeclaration(directory, file) {
  return requiredRecord($parse(new TextDecoder().decode(await readComponentFile(directory, file))), file);
}
async function readDistributions(sourceRoot, kind, read) {
  return readDeclaredComponents(sourceRoot, kind, (name, directory, definition) => {
    return read(name, directory, enabledToolkitTargets(definition.targets), definition);
  });
}
function enabledToolkitTargets(value) {
  const declared = declaredTargets(value);
  const targets = toolkitTargets.filter((target) => {
    const selection = declared[target];
    if (typeof selection !== "boolean")
      throw new Error(`${target} must be true or false`);
    return selection;
  });
  if (!targets.length)
    throw new Error("targets must select at least one target");
  return targets;
}
async function readDeclaredComponents(sourceRoot, kind, read) {
  let categoryRoot;
  try {
    categoryRoot = await realpath(join3(sourceRoot, kind));
  } catch (error) {
    if (kind !== "skills" && error.code === "ENOENT")
      return [];
    throw error;
  }
  if (!inside(sourceRoot, categoryRoot) || categoryRoot === sourceRoot)
    throw new Error(`The toolkit ${kind} directory is outside the toolkit source`);
  const entries = await readdir(categoryRoot, { withFileTypes: true });
  const names = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  const components = [];
  for (const name of names) {
    const directory = join3(categoryRoot, name);
    const path = join3(directory, distributionFile);
    try {
      await lstat(path);
    } catch (error) {
      if (error.code === "ENOENT")
        continue;
      throw error;
    }
    try {
      if (!identifier.test(name))
        throw new Error(`Invalid component name: ${name}`);
      const definition = await readDeclaration(directory, distributionFile);
      components.push(await read(name, directory, definition));
    } catch (error) {
      throw new Error(`${path}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
    }
  }
  return components;
}
function inside(root, path) {
  const name = relative(root, path);
  return name !== ".." && !name.startsWith(`..${sep2}`) && !isAbsolute(name);
}
async function readComponentFile(root, resource) {
  if (!resource.split("/").every((part) => /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(part))) {
    throw new Error(`Invalid skill resource path: ${resource}`);
  }
  const path = await realpath(join3(root, resource));
  if (!inside(root, path) || !(await stat(path)).isFile()) {
    throw new Error(`Skill resource must be a file inside its skill directory: ${resource}`);
  }
  return readFile3(path);
}
function selectedToolkitHooks(release, target) {
  return release.hooks.flatMap((hook) => {
    const feedback = hook.targets[target];
    return feedback ? [{ ...hook, feedback }] : [];
  });
}
async function addHookCompanion(root, name, target, files) {
  const prefix = `mcp/${name}`;
  const source = await realpath(root);
  const directory = await realpath(join3(source, prefix));
  if (!inside(join3(source, "mcp"), directory) || directory === join3(source, "mcp"))
    throw new Error(`Companion MCP ${name} is outside the toolkit MCP directory`);
  const distribution = await readDeclaration(directory, distributionFile);
  rejectUnknownFields(distribution, ["targets"]);
  if (!enabledToolkitTargets(distribution.targets).includes(target))
    throw new Error(`Companion MCP ${name} is disabled for ${target} in ${distributionFile}`);
  const definition = await readDeclaration(directory, "mcp.yaml");
  rejectUnknownFields(definition, [
    "transport",
    "entry",
    "resources",
    "tool",
    "antigravityName"
  ]);
  if (definition.transport !== "stdio" || typeof definition.entry !== "string")
    throw new Error(`Companion MCP ${name} must declare a stdio entry script`);
  if (typeof definition.tool !== "string" || !/^[a-zA-Z0-9_-]+$/.test(definition.tool))
    throw new Error(`Companion MCP ${name} must declare its presentation tool`);
  const paths = strings(definition.resources ?? [], "resources");
  const alias = definition.antigravityName;
  if (alias !== undefined && (typeof alias !== "string" || !identifier.test(alias)))
    throw new Error(`Companion MCP ${name} has an invalid Antigravity name`);
  for (const path of new Set([definition.entry, ...paths])) {
    if (["mcp.yaml", distributionFile].includes(path.toLowerCase()))
      throw new Error(`Companion MCP ${name} cannot package declaration ${path}`);
    files[`${prefix}/${path}`] = await readComponentFile(directory, path);
  }
  return {
    entry: `${prefix}/${definition.entry}`,
    tool: definition.tool,
    serverName: target === "antigravity" && typeof alias === "string" ? alias : name
  };
}
async function planToolkitTarget(release, target, paths, readObsidianKey = readObsidianCredential) {
  const selections = release.skills.filter((skill) => skill.targets.includes(target));
  const mcp = release.mcp.filter((server) => server.targets.includes(target));
  if (target === "chatgpt-web" && mcp.length)
    throw new Error(`${target} binding adapter is unavailable for ${mcp.map(({ name }) => name).join(", ")}`);
  let remoteAnkiUrl;
  if (mcp.some(({ urlConfigKey }) => urlConfigKey === ankiUrlKey)) {
    try {
      remoteAnkiUrl = await readAnkiUrl(paths.home) ?? defaultAnkiRemoteUrl;
    } catch {
      throw new Error(`Invalid ${ankiUrlKey}. Run ${ankiUrlSetup}.`);
    }
  }
  const bindingNames = new Set(mcp.map(({ name }) => name));
  const files = {};
  const skills = [];
  const hooks = [];
  const stdioBindings = {};
  for (const {
    name,
    directory: directory2,
    entry,
    tool,
    resources,
    appMessages,
    claudeCode,
    antigravityName
  } of mcp) {
    if (!entry)
      continue;
    if (!directory2)
      throw new Error(`${target} standalone MCP ${name} is incomplete`);
    const prefix = `mcp/${name}`;
    for (const resource of new Set([entry, ...resources ?? []])) {
      if (["mcp.yaml", distributionFile].includes(resource.toLowerCase()))
        throw new Error(`Standalone MCP ${name} cannot package declaration ${resource}`);
      files[`${prefix}/${resource}`] = await readComponentFile(directory2, resource);
    }
    stdioBindings[name] = {
      entry: `${prefix}/${entry}`,
      tool,
      serverName: target === "antigravity" && antigravityName ? antigravityName : name,
      appMessages,
      claudeCode
    };
    if (name === "anki-local") {
      const url = await readAnkiLocalUrl(paths.home) ?? defaultAnkiLocalUrl;
      stdioBindings[name].env = { CTHU_TOOLKIT_ANKI_LOCAL_URL: url };
    }
  }
  for (const { name, directory: directory2, feedback, resources } of selectedToolkitHooks(release, target)) {
    try {
      if (!hookTargets.has(target))
        throw new Error("hook adapter is unavailable");
      const prefix = `hooks/${name}`;
      const adapter = `${target}.mjs`;
      for (const resource of new Set([adapter, ...resources])) {
        if (resource.toLowerCase() === distributionFile)
          throw new Error(`${distributionFile} is reserved for packaging metadata`);
        files[`${prefix}/${resource}`] = await readComponentFile(directory2, resource);
      }
      if (feedback !== "markdown") {
        if (!cardTargets.has(target))
          throw new Error(`Card presentation is unavailable for companion MCP ${feedback}`);
        if (bindingNames.has(feedback) && !Object.hasOwn(stdioBindings, feedback))
          throw new Error(`Companion MCP ${feedback} conflicts with a standalone MCP`);
        if (!Object.hasOwn(stdioBindings, feedback)) {
          const companion = await addHookCompanion(release.root, feedback, target, files);
          if (mcp.some(({ name: name2 }) => name2 === companion.serverName) || Object.values(stdioBindings).some(({ serverName }) => serverName === companion.serverName))
            throw new Error(`Companion MCP ${feedback} shares the server name ${companion.serverName}`);
          stdioBindings[feedback] = companion;
          bindingNames.add(feedback);
        }
      }
      hooks.push({ name, entry: `${prefix}/${adapter}`, feedback });
    } catch (error) {
      throw new Error(`${target} hook ${name} (${feedback}): ${error instanceof Error ? error.message : String(error)}`, { cause: error });
    }
  }
  for (const { directory: directory2, name, requires, resources } of selections) {
    for (const binding of requires) {
      if (!bindingNames.has(binding))
        throw new Error(`${target} has no ${binding} binding for ${name}`);
    }
    try {
      const skill = await readComponentFile(directory2, "SKILL.md");
      const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(new TextDecoder().decode(skill));
      const metadata = requiredRecord(frontmatter && $parse(frontmatter[1]), "SKILL.md frontmatter");
      if (metadata.name !== name || typeof metadata.description !== "string" || !metadata.description.trim()) {
        throw new Error("SKILL.md must have a matching name and a description");
      }
      skills.push({ name, description: metadata.description, resources });
      files[`skills/${name}/SKILL.md`] = skill;
      for (const resource of resources) {
        if (resource.toLowerCase() === distributionFile)
          throw new Error(`${distributionFile} is reserved for packaging metadata`);
        files[`skills/${name}/${resource}`] = await readComponentFile(directory2, resource);
      }
    } catch (error) {
      throw new Error(`${target} skill ${name}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
    }
  }
  const mcpBindings = {};
  for (const {
    name,
    entry,
    urlConfigKey,
    url: hostedUrl,
    auth,
    enabledTools
  } of mcp) {
    if (entry)
      continue;
    if (hostedUrl) {
      mcpBindings[name] = { url: hostedUrl, enabledTools, auth };
      continue;
    }
    if (urlConfigKey === obsidianUrlKey) {
      const settings = obsidianLocalSettings(await readConfig(chcConfigPath(paths.home)));
      const required = `${target} MCP ${name} requires ${obsidianApiKey}. Run chc config set ${obsidianApiKey}.`;
      const apiKey = await readObsidianKey(paths.home, settings).catch(() => {
        throw new Error(required);
      });
      if (!apiKey)
        throw new Error(required);
      mcpBindings[name] = {
        url: settings.url,
        enabledTools,
        auth: "bearer",
        apiKey
      };
      continue;
    }
    if (!remoteAnkiUrl)
      throw new Error(`Run ${ankiUrlSetup}.`);
    mcpBindings[name] = { url: remoteAnkiUrl, enabledTools };
  }
  if (release.icon && toolkitIconTargets.has(target) && (skills.length > 0 || bindingNames.size > 0 || hooks.length > 0)) {
    try {
      files[toolkitIconPath] = await readComponentFile(release.root, release.icon);
    } catch (error) {
      throw new Error(`${target} icon ${release.icon}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
    }
  }
  const pluginIds = {
    "chatgpt-desktop": `${toolkitId}-chatgpt-desktop`,
    "chatgpt-web": `${toolkitId}-chatgpt`
  };
  const pluginId = target === "chatgpt-desktop" || target === "chatgpt-web" ? pluginIds[target] : toolkitId;
  if (target === "claude-3p" && skills.length && !paths.claudeRoot)
    throw new Error("The Claude 3P deployment target requires Windows");
  const parent = resolve(paths.state, "artifacts", release.version, target);
  const directory = target === "chatgpt-desktop" ? join3(parent, "codex", "plugins", pluginId) : join3(parent, pluginId);
  const artifacts = {
    "chatgpt-desktop": parent,
    "chatgpt-web": chatgptToolkitArchivePath(paths.state, release.version),
    antigravity: directory,
    hermes: join3(paths.state, "hermes", pluginId),
    "claude-3p": directory,
    "deepseek-harness": join3(parent, `${pluginId}-${release.version}.tgz`)
  };
  const destinations = {
    "chatgpt-desktop": join3(paths.home, ".codex", "plugins", "cache", "personal", pluginId),
    "chatgpt-web": `Private ChatGPT Web plugin (${pluginId})`,
    antigravity: join3(paths.home, ".gemini", "config", "plugins", pluginId),
    hermes: join3(process.env.HERMES_HOME || join3(paths.home, ".hermes"), "plugins", pluginId),
    "claude-3p": paths.claudeRoot ? join3(paths.claudeRoot, pluginId) : "",
    "deepseek-harness": `DeepSeek Harness profile ${paths.dshProfile}`
  };
  return {
    target,
    version: release.version,
    pluginId,
    skills,
    bindings: [...bindingNames],
    mcpBindings,
    stdioBindings,
    hooks,
    artifact: artifacts[target],
    destination: destinations[target],
    directory,
    files
  };
}

// src/domain/ai-toolkit-package.ts
import { mkdir as mkdir4, readFile as readFile5, writeFile as writeFile4 } from "node:fs/promises";
import { dirname as dirname4, join as join5 } from "node:path";
import { gzipSync } from "node:zlib";

// ../../node_modules/.pnpm/fflate@0.8.2/node_modules/fflate/esm/index.mjs
import { createRequire as createRequire2 } from "module";
var require2 = createRequire2("/");
var Worker;
try {
  Worker = require2("worker_threads").Worker;
} catch (e2) {}
var u8 = Uint8Array;
var u16 = Uint16Array;
var i32 = Int32Array;
var fleb = new u8([0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0, 0, 0, 0]);
var fdeb = new u8([0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 0, 0]);
var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
var freb = function(eb, start) {
  var b2 = new u16(31);
  for (var i2 = 0;i2 < 31; ++i2) {
    b2[i2] = start += 1 << eb[i2 - 1];
  }
  var r3 = new i32(b2[30]);
  for (var i2 = 1;i2 < 30; ++i2) {
    for (var j = b2[i2];j < b2[i2 + 1]; ++j) {
      r3[j] = j - b2[i2] << 5 | i2;
    }
  }
  return { b: b2, r: r3 };
};
var _a = freb(fleb, 2);
var fl = _a.b;
var revfl = _a.r;
fl[28] = 258, revfl[258] = 28;
var _b = freb(fdeb, 0);
var fd = _b.b;
var revfd = _b.r;
var rev = new u16(32768);
for (i2 = 0;i2 < 32768; ++i2) {
  x2 = (i2 & 43690) >> 1 | (i2 & 21845) << 1;
  x2 = (x2 & 52428) >> 2 | (x2 & 13107) << 2;
  x2 = (x2 & 61680) >> 4 | (x2 & 3855) << 4;
  rev[i2] = ((x2 & 65280) >> 8 | (x2 & 255) << 8) >> 1;
}
var x2;
var i2;
var hMap = function(cd, mb, r3) {
  var s2 = cd.length;
  var i3 = 0;
  var l2 = new u16(mb);
  for (;i3 < s2; ++i3) {
    if (cd[i3])
      ++l2[cd[i3] - 1];
  }
  var le2 = new u16(mb);
  for (i3 = 1;i3 < mb; ++i3) {
    le2[i3] = le2[i3 - 1] + l2[i3 - 1] << 1;
  }
  var co;
  if (r3) {
    co = new u16(1 << mb);
    var rvb = 15 - mb;
    for (i3 = 0;i3 < s2; ++i3) {
      if (cd[i3]) {
        var sv = i3 << 4 | cd[i3];
        var r_1 = mb - cd[i3];
        var v2 = le2[cd[i3] - 1]++ << r_1;
        for (var m2 = v2 | (1 << r_1) - 1;v2 <= m2; ++v2) {
          co[rev[v2] >> rvb] = sv;
        }
      }
    }
  } else {
    co = new u16(s2);
    for (i3 = 0;i3 < s2; ++i3) {
      if (cd[i3]) {
        co[i3] = rev[le2[cd[i3] - 1]++] >> 15 - cd[i3];
      }
    }
  }
  return co;
};
var flt = new u8(288);
for (i2 = 0;i2 < 144; ++i2)
  flt[i2] = 8;
var i2;
for (i2 = 144;i2 < 256; ++i2)
  flt[i2] = 9;
var i2;
for (i2 = 256;i2 < 280; ++i2)
  flt[i2] = 7;
var i2;
for (i2 = 280;i2 < 288; ++i2)
  flt[i2] = 8;
var i2;
var fdt = new u8(32);
for (i2 = 0;i2 < 32; ++i2)
  fdt[i2] = 5;
var i2;
var flm = /* @__PURE__ */ hMap(flt, 9, 0);
var flrm = /* @__PURE__ */ hMap(flt, 9, 1);
var fdm = /* @__PURE__ */ hMap(fdt, 5, 0);
var fdrm = /* @__PURE__ */ hMap(fdt, 5, 1);
var max = function(a2) {
  var m2 = a2[0];
  for (var i3 = 1;i3 < a2.length; ++i3) {
    if (a2[i3] > m2)
      m2 = a2[i3];
  }
  return m2;
};
var bits = function(d2, p, m2) {
  var o3 = p / 8 | 0;
  return (d2[o3] | d2[o3 + 1] << 8) >> (p & 7) & m2;
};
var bits16 = function(d2, p) {
  var o3 = p / 8 | 0;
  return (d2[o3] | d2[o3 + 1] << 8 | d2[o3 + 2] << 16) >> (p & 7);
};
var shft = function(p) {
  return (p + 7) / 8 | 0;
};
var slc = function(v2, s2, e2) {
  if (s2 == null || s2 < 0)
    s2 = 0;
  if (e2 == null || e2 > v2.length)
    e2 = v2.length;
  return new u8(v2.subarray(s2, e2));
};
var ec = [
  "unexpected EOF",
  "invalid block type",
  "invalid length/literal",
  "invalid distance",
  "stream finished",
  "no stream handler",
  ,
  "no callback",
  "invalid UTF-8 data",
  "extra field too long",
  "date not in range 1980-2099",
  "filename too long",
  "stream finishing",
  "invalid zip data"
];
var err = function(ind, msg, nt) {
  var e2 = new Error(msg || ec[ind]);
  e2.code = ind;
  if (Error.captureStackTrace)
    Error.captureStackTrace(e2, err);
  if (!nt)
    throw e2;
  return e2;
};
var inflt = function(dat, st, buf, dict) {
  var sl = dat.length, dl = dict ? dict.length : 0;
  if (!sl || st.f && !st.l)
    return buf || new u8(0);
  var noBuf = !buf;
  var resize = noBuf || st.i != 2;
  var noSt = st.i;
  if (noBuf)
    buf = new u8(sl * 3);
  var cbuf = function(l3) {
    var bl = buf.length;
    if (l3 > bl) {
      var nbuf = new u8(Math.max(bl * 2, l3));
      nbuf.set(buf);
      buf = nbuf;
    }
  };
  var final = st.f || 0, pos = st.p || 0, bt = st.b || 0, lm = st.l, dm = st.d, lbt = st.m, dbt = st.n;
  var tbts = sl * 8;
  do {
    if (!lm) {
      final = bits(dat, pos, 1);
      var type = bits(dat, pos + 1, 3);
      pos += 3;
      if (!type) {
        var s2 = shft(pos) + 4, l2 = dat[s2 - 4] | dat[s2 - 3] << 8, t2 = s2 + l2;
        if (t2 > sl) {
          if (noSt)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + l2);
        buf.set(dat.subarray(s2, t2), bt);
        st.b = bt += l2, st.p = pos = t2 * 8, st.f = final;
        continue;
      } else if (type == 1)
        lm = flrm, dm = fdrm, lbt = 9, dbt = 5;
      else if (type == 2) {
        var hLit = bits(dat, pos, 31) + 257, hcLen = bits(dat, pos + 10, 15) + 4;
        var tl = hLit + bits(dat, pos + 5, 31) + 1;
        pos += 14;
        var ldt = new u8(tl);
        var clt = new u8(19);
        for (var i3 = 0;i3 < hcLen; ++i3) {
          clt[clim[i3]] = bits(dat, pos + i3 * 3, 7);
        }
        pos += hcLen * 3;
        var clb = max(clt), clbmsk = (1 << clb) - 1;
        var clm = hMap(clt, clb, 1);
        for (var i3 = 0;i3 < tl; ) {
          var r3 = clm[bits(dat, pos, clbmsk)];
          pos += r3 & 15;
          var s2 = r3 >> 4;
          if (s2 < 16) {
            ldt[i3++] = s2;
          } else {
            var c3 = 0, n2 = 0;
            if (s2 == 16)
              n2 = 3 + bits(dat, pos, 3), pos += 2, c3 = ldt[i3 - 1];
            else if (s2 == 17)
              n2 = 3 + bits(dat, pos, 7), pos += 3;
            else if (s2 == 18)
              n2 = 11 + bits(dat, pos, 127), pos += 7;
            while (n2--)
              ldt[i3++] = c3;
          }
        }
        var lt = ldt.subarray(0, hLit), dt = ldt.subarray(hLit);
        lbt = max(lt);
        dbt = max(dt);
        lm = hMap(lt, lbt, 1);
        dm = hMap(dt, dbt, 1);
      } else
        err(1);
      if (pos > tbts) {
        if (noSt)
          err(0);
        break;
      }
    }
    if (resize)
      cbuf(bt + 131072);
    var lms = (1 << lbt) - 1, dms = (1 << dbt) - 1;
    var lpos = pos;
    for (;; lpos = pos) {
      var c3 = lm[bits16(dat, pos) & lms], sym = c3 >> 4;
      pos += c3 & 15;
      if (pos > tbts) {
        if (noSt)
          err(0);
        break;
      }
      if (!c3)
        err(2);
      if (sym < 256)
        buf[bt++] = sym;
      else if (sym == 256) {
        lpos = pos, lm = null;
        break;
      } else {
        var add = sym - 254;
        if (sym > 264) {
          var i3 = sym - 257, b2 = fleb[i3];
          add = bits(dat, pos, (1 << b2) - 1) + fl[i3];
          pos += b2;
        }
        var d2 = dm[bits16(dat, pos) & dms], dsym = d2 >> 4;
        if (!d2)
          err(3);
        pos += d2 & 15;
        var dt = fd[dsym];
        if (dsym > 3) {
          var b2 = fdeb[dsym];
          dt += bits16(dat, pos) & (1 << b2) - 1, pos += b2;
        }
        if (pos > tbts) {
          if (noSt)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + 131072);
        var end = bt + add;
        if (bt < dt) {
          var shift = dl - dt, dend = Math.min(dt, end);
          if (shift + bt < 0)
            err(3);
          for (;bt < dend; ++bt)
            buf[bt] = dict[shift + bt];
        }
        for (;bt < end; ++bt)
          buf[bt] = buf[bt - dt];
      }
    }
    st.l = lm, st.p = lpos, st.b = bt, st.f = final;
    if (lm)
      final = 1, st.m = lbt, st.d = dm, st.n = dbt;
  } while (!final);
  return bt != buf.length && noBuf ? slc(buf, 0, bt) : buf.subarray(0, bt);
};
var wbits = function(d2, p, v2) {
  v2 <<= p & 7;
  var o3 = p / 8 | 0;
  d2[o3] |= v2;
  d2[o3 + 1] |= v2 >> 8;
};
var wbits16 = function(d2, p, v2) {
  v2 <<= p & 7;
  var o3 = p / 8 | 0;
  d2[o3] |= v2;
  d2[o3 + 1] |= v2 >> 8;
  d2[o3 + 2] |= v2 >> 16;
};
var hTree = function(d2, mb) {
  var t2 = [];
  for (var i3 = 0;i3 < d2.length; ++i3) {
    if (d2[i3])
      t2.push({ s: i3, f: d2[i3] });
  }
  var s2 = t2.length;
  var t22 = t2.slice();
  if (!s2)
    return { t: et, l: 0 };
  if (s2 == 1) {
    var v2 = new u8(t2[0].s + 1);
    v2[t2[0].s] = 1;
    return { t: v2, l: 1 };
  }
  t2.sort(function(a2, b2) {
    return a2.f - b2.f;
  });
  t2.push({ s: -1, f: 25001 });
  var l2 = t2[0], r3 = t2[1], i0 = 0, i1 = 1, i22 = 2;
  t2[0] = { s: -1, f: l2.f + r3.f, l: l2, r: r3 };
  while (i1 != s2 - 1) {
    l2 = t2[t2[i0].f < t2[i22].f ? i0++ : i22++];
    r3 = t2[i0 != i1 && t2[i0].f < t2[i22].f ? i0++ : i22++];
    t2[i1++] = { s: -1, f: l2.f + r3.f, l: l2, r: r3 };
  }
  var maxSym = t22[0].s;
  for (var i3 = 1;i3 < s2; ++i3) {
    if (t22[i3].s > maxSym)
      maxSym = t22[i3].s;
  }
  var tr = new u16(maxSym + 1);
  var mbt = ln(t2[i1 - 1], tr, 0);
  if (mbt > mb) {
    var i3 = 0, dt = 0;
    var lft = mbt - mb, cst2 = 1 << lft;
    t22.sort(function(a2, b2) {
      return tr[b2.s] - tr[a2.s] || a2.f - b2.f;
    });
    for (;i3 < s2; ++i3) {
      var i2_1 = t22[i3].s;
      if (tr[i2_1] > mb) {
        dt += cst2 - (1 << mbt - tr[i2_1]);
        tr[i2_1] = mb;
      } else
        break;
    }
    dt >>= lft;
    while (dt > 0) {
      var i2_2 = t22[i3].s;
      if (tr[i2_2] < mb)
        dt -= 1 << mb - tr[i2_2]++ - 1;
      else
        ++i3;
    }
    for (;i3 >= 0 && dt; --i3) {
      var i2_3 = t22[i3].s;
      if (tr[i2_3] == mb) {
        --tr[i2_3];
        ++dt;
      }
    }
    mbt = mb;
  }
  return { t: new u8(tr), l: mbt };
};
var ln = function(n2, l2, d2) {
  return n2.s == -1 ? Math.max(ln(n2.l, l2, d2 + 1), ln(n2.r, l2, d2 + 1)) : l2[n2.s] = d2;
};
var lc = function(c3) {
  var s2 = c3.length;
  while (s2 && !c3[--s2])
    ;
  var cl = new u16(++s2);
  var cli = 0, cln = c3[0], cls = 1;
  var w2 = function(v2) {
    cl[cli++] = v2;
  };
  for (var i3 = 1;i3 <= s2; ++i3) {
    if (c3[i3] == cln && i3 != s2)
      ++cls;
    else {
      if (!cln && cls > 2) {
        for (;cls > 138; cls -= 138)
          w2(32754);
        if (cls > 2) {
          w2(cls > 10 ? cls - 11 << 5 | 28690 : cls - 3 << 5 | 12305);
          cls = 0;
        }
      } else if (cls > 3) {
        w2(cln), --cls;
        for (;cls > 6; cls -= 6)
          w2(8304);
        if (cls > 2)
          w2(cls - 3 << 5 | 8208), cls = 0;
      }
      while (cls--)
        w2(cln);
      cls = 1;
      cln = c3[i3];
    }
  }
  return { c: cl.subarray(0, cli), n: s2 };
};
var clen = function(cf, cl) {
  var l2 = 0;
  for (var i3 = 0;i3 < cl.length; ++i3)
    l2 += cf[i3] * cl[i3];
  return l2;
};
var wfblk = function(out, pos, dat) {
  var s2 = dat.length;
  var o3 = shft(pos + 2);
  out[o3] = s2 & 255;
  out[o3 + 1] = s2 >> 8;
  out[o3 + 2] = out[o3] ^ 255;
  out[o3 + 3] = out[o3 + 1] ^ 255;
  for (var i3 = 0;i3 < s2; ++i3)
    out[o3 + i3 + 4] = dat[i3];
  return (o3 + 4 + s2) * 8;
};
var wblk = function(dat, out, final, syms, lf, df, eb, li, bs, bl, p) {
  wbits(out, p++, final);
  ++lf[256];
  var _a2 = hTree(lf, 15), dlt = _a2.t, mlb = _a2.l;
  var _b2 = hTree(df, 15), ddt = _b2.t, mdb = _b2.l;
  var _c = lc(dlt), lclt = _c.c, nlc = _c.n;
  var _d = lc(ddt), lcdt = _d.c, ndc = _d.n;
  var lcfreq = new u16(19);
  for (var i3 = 0;i3 < lclt.length; ++i3)
    ++lcfreq[lclt[i3] & 31];
  for (var i3 = 0;i3 < lcdt.length; ++i3)
    ++lcfreq[lcdt[i3] & 31];
  var _e = hTree(lcfreq, 7), lct = _e.t, mlcb = _e.l;
  var nlcc = 19;
  for (;nlcc > 4 && !lct[clim[nlcc - 1]]; --nlcc)
    ;
  var flen = bl + 5 << 3;
  var ftlen = clen(lf, flt) + clen(df, fdt) + eb;
  var dtlen = clen(lf, dlt) + clen(df, ddt) + eb + 14 + 3 * nlcc + clen(lcfreq, lct) + 2 * lcfreq[16] + 3 * lcfreq[17] + 7 * lcfreq[18];
  if (bs >= 0 && flen <= ftlen && flen <= dtlen)
    return wfblk(out, p, dat.subarray(bs, bs + bl));
  var lm, ll, dm, dl;
  wbits(out, p, 1 + (dtlen < ftlen)), p += 2;
  if (dtlen < ftlen) {
    lm = hMap(dlt, mlb, 0), ll = dlt, dm = hMap(ddt, mdb, 0), dl = ddt;
    var llm = hMap(lct, mlcb, 0);
    wbits(out, p, nlc - 257);
    wbits(out, p + 5, ndc - 1);
    wbits(out, p + 10, nlcc - 4);
    p += 14;
    for (var i3 = 0;i3 < nlcc; ++i3)
      wbits(out, p + 3 * i3, lct[clim[i3]]);
    p += 3 * nlcc;
    var lcts = [lclt, lcdt];
    for (var it = 0;it < 2; ++it) {
      var clct = lcts[it];
      for (var i3 = 0;i3 < clct.length; ++i3) {
        var len = clct[i3] & 31;
        wbits(out, p, llm[len]), p += lct[len];
        if (len > 15)
          wbits(out, p, clct[i3] >> 5 & 127), p += clct[i3] >> 12;
      }
    }
  } else {
    lm = flm, ll = flt, dm = fdm, dl = fdt;
  }
  for (var i3 = 0;i3 < li; ++i3) {
    var sym = syms[i3];
    if (sym > 255) {
      var len = sym >> 18 & 31;
      wbits16(out, p, lm[len + 257]), p += ll[len + 257];
      if (len > 7)
        wbits(out, p, sym >> 23 & 31), p += fleb[len];
      var dst = sym & 31;
      wbits16(out, p, dm[dst]), p += dl[dst];
      if (dst > 3)
        wbits16(out, p, sym >> 5 & 8191), p += fdeb[dst];
    } else {
      wbits16(out, p, lm[sym]), p += ll[sym];
    }
  }
  wbits16(out, p, lm[256]);
  return p + ll[256];
};
var deo = /* @__PURE__ */ new i32([65540, 131080, 131088, 131104, 262176, 1048704, 1048832, 2114560, 2117632]);
var et = /* @__PURE__ */ new u8(0);
var dflt = function(dat, lvl, plvl, pre, post, st) {
  var s2 = st.z || dat.length;
  var o3 = new u8(pre + s2 + 5 * (1 + Math.ceil(s2 / 7000)) + post);
  var w2 = o3.subarray(pre, o3.length - post);
  var lst = st.l;
  var pos = (st.r || 0) & 7;
  if (lvl) {
    if (pos)
      w2[0] = st.r >> 3;
    var opt = deo[lvl - 1];
    var n2 = opt >> 13, c3 = opt & 8191;
    var msk_1 = (1 << plvl) - 1;
    var prev = st.p || new u16(32768), head = st.h || new u16(msk_1 + 1);
    var bs1_1 = Math.ceil(plvl / 3), bs2_1 = 2 * bs1_1;
    var hsh = function(i4) {
      return (dat[i4] ^ dat[i4 + 1] << bs1_1 ^ dat[i4 + 2] << bs2_1) & msk_1;
    };
    var syms = new i32(25000);
    var lf = new u16(288), df = new u16(32);
    var lc_1 = 0, eb = 0, i3 = st.i || 0, li = 0, wi = st.w || 0, bs = 0;
    for (;i3 + 2 < s2; ++i3) {
      var hv = hsh(i3);
      var imod = i3 & 32767, pimod = head[hv];
      prev[imod] = pimod;
      head[hv] = imod;
      if (wi <= i3) {
        var rem = s2 - i3;
        if ((lc_1 > 7000 || li > 24576) && (rem > 423 || !lst)) {
          pos = wblk(dat, w2, 0, syms, lf, df, eb, li, bs, i3 - bs, pos);
          li = lc_1 = eb = 0, bs = i3;
          for (var j = 0;j < 286; ++j)
            lf[j] = 0;
          for (var j = 0;j < 30; ++j)
            df[j] = 0;
        }
        var l2 = 2, d2 = 0, ch_1 = c3, dif = imod - pimod & 32767;
        if (rem > 2 && hv == hsh(i3 - dif)) {
          var maxn = Math.min(n2, rem) - 1;
          var maxd = Math.min(32767, i3);
          var ml = Math.min(258, rem);
          while (dif <= maxd && --ch_1 && imod != pimod) {
            if (dat[i3 + l2] == dat[i3 + l2 - dif]) {
              var nl = 0;
              for (;nl < ml && dat[i3 + nl] == dat[i3 + nl - dif]; ++nl)
                ;
              if (nl > l2) {
                l2 = nl, d2 = dif;
                if (nl > maxn)
                  break;
                var mmd = Math.min(dif, nl - 2);
                var md = 0;
                for (var j = 0;j < mmd; ++j) {
                  var ti = i3 - dif + j & 32767;
                  var pti = prev[ti];
                  var cd = ti - pti & 32767;
                  if (cd > md)
                    md = cd, pimod = ti;
                }
              }
            }
            imod = pimod, pimod = prev[imod];
            dif += imod - pimod & 32767;
          }
        }
        if (d2) {
          syms[li++] = 268435456 | revfl[l2] << 18 | revfd[d2];
          var lin = revfl[l2] & 31, din = revfd[d2] & 31;
          eb += fleb[lin] + fdeb[din];
          ++lf[257 + lin];
          ++df[din];
          wi = i3 + l2;
          ++lc_1;
        } else {
          syms[li++] = dat[i3];
          ++lf[dat[i3]];
        }
      }
    }
    for (i3 = Math.max(i3, wi);i3 < s2; ++i3) {
      syms[li++] = dat[i3];
      ++lf[dat[i3]];
    }
    pos = wblk(dat, w2, lst, syms, lf, df, eb, li, bs, i3 - bs, pos);
    if (!lst) {
      st.r = pos & 7 | w2[pos / 8 | 0] << 3;
      pos -= 7;
      st.h = head, st.p = prev, st.i = i3, st.w = wi;
    }
  } else {
    for (var i3 = st.w || 0;i3 < s2 + lst; i3 += 65535) {
      var e2 = i3 + 65535;
      if (e2 >= s2) {
        w2[pos / 8 | 0] = lst;
        e2 = s2;
      }
      pos = wfblk(w2, pos + 1, dat.subarray(i3, e2));
    }
    st.i = s2;
  }
  return slc(o3, 0, pre + shft(pos) + post);
};
var crct = /* @__PURE__ */ function() {
  var t2 = new Int32Array(256);
  for (var i3 = 0;i3 < 256; ++i3) {
    var c3 = i3, k2 = 9;
    while (--k2)
      c3 = (c3 & 1 && -306674912) ^ c3 >>> 1;
    t2[i3] = c3;
  }
  return t2;
}();
var crc = function() {
  var c3 = -1;
  return {
    p: function(d2) {
      var cr = c3;
      for (var i3 = 0;i3 < d2.length; ++i3)
        cr = crct[cr & 255 ^ d2[i3]] ^ cr >>> 8;
      c3 = cr;
    },
    d: function() {
      return ~c3;
    }
  };
};
var dopt = function(dat, opt, pre, post, st) {
  if (!st) {
    st = { l: 1 };
    if (opt.dictionary) {
      var dict = opt.dictionary.subarray(-32768);
      var newDat = new u8(dict.length + dat.length);
      newDat.set(dict);
      newDat.set(dat, dict.length);
      dat = newDat;
      st.w = dict.length;
    }
  }
  return dflt(dat, opt.level == null ? 6 : opt.level, opt.mem == null ? st.l ? Math.ceil(Math.max(8, Math.min(13, Math.log(dat.length))) * 1.5) : 20 : 12 + opt.mem, pre, post, st);
};
var mrg = function(a2, b2) {
  var o3 = {};
  for (var k2 in a2)
    o3[k2] = a2[k2];
  for (var k2 in b2)
    o3[k2] = b2[k2];
  return o3;
};
var b2 = function(d2, b3) {
  return d2[b3] | d2[b3 + 1] << 8;
};
var b4 = function(d2, b3) {
  return (d2[b3] | d2[b3 + 1] << 8 | d2[b3 + 2] << 16 | d2[b3 + 3] << 24) >>> 0;
};
var b8 = function(d2, b3) {
  return b4(d2, b3) + b4(d2, b3 + 4) * 4294967296;
};
var wbytes = function(d2, b3, v2) {
  for (;v2; ++b3)
    d2[b3] = v2, v2 >>>= 8;
};
function deflateSync(data, opts) {
  return dopt(data, opts || {}, 0, 0);
}
function inflateSync(data, opts) {
  return inflt(data, { i: 2 }, opts && opts.out, opts && opts.dictionary);
}
var fltn = function(d2, p, t2, o3) {
  for (var k2 in d2) {
    var val = d2[k2], n2 = p + k2, op = o3;
    if (Array.isArray(val))
      op = mrg(o3, val[1]), val = val[0];
    if (val instanceof u8)
      t2[n2] = [val, op];
    else {
      t2[n2 += "/"] = [new u8(0), op];
      fltn(val, n2, t2, o3);
    }
  }
};
var te = typeof TextEncoder != "undefined" && /* @__PURE__ */ new TextEncoder;
var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder;
var tds = 0;
try {
  td.decode(et, { stream: true });
  tds = 1;
} catch (e2) {}
var dutf8 = function(d2) {
  for (var r3 = "", i3 = 0;; ) {
    var c3 = d2[i3++];
    var eb = (c3 > 127) + (c3 > 223) + (c3 > 239);
    if (i3 + eb > d2.length)
      return { s: r3, r: slc(d2, i3 - 1) };
    if (!eb)
      r3 += String.fromCharCode(c3);
    else if (eb == 3) {
      c3 = ((c3 & 15) << 18 | (d2[i3++] & 63) << 12 | (d2[i3++] & 63) << 6 | d2[i3++] & 63) - 65536, r3 += String.fromCharCode(55296 | c3 >> 10, 56320 | c3 & 1023);
    } else if (eb & 1)
      r3 += String.fromCharCode((c3 & 31) << 6 | d2[i3++] & 63);
    else
      r3 += String.fromCharCode((c3 & 15) << 12 | (d2[i3++] & 63) << 6 | d2[i3++] & 63);
  }
};
function strToU8(str, latin1) {
  if (latin1) {
    var ar_1 = new u8(str.length);
    for (var i3 = 0;i3 < str.length; ++i3)
      ar_1[i3] = str.charCodeAt(i3);
    return ar_1;
  }
  if (te)
    return te.encode(str);
  var l2 = str.length;
  var ar = new u8(str.length + (str.length >> 1));
  var ai = 0;
  var w2 = function(v2) {
    ar[ai++] = v2;
  };
  for (var i3 = 0;i3 < l2; ++i3) {
    if (ai + 5 > ar.length) {
      var n2 = new u8(ai + 8 + (l2 - i3 << 1));
      n2.set(ar);
      ar = n2;
    }
    var c3 = str.charCodeAt(i3);
    if (c3 < 128 || latin1)
      w2(c3);
    else if (c3 < 2048)
      w2(192 | c3 >> 6), w2(128 | c3 & 63);
    else if (c3 > 55295 && c3 < 57344)
      c3 = 65536 + (c3 & 1023 << 10) | str.charCodeAt(++i3) & 1023, w2(240 | c3 >> 18), w2(128 | c3 >> 12 & 63), w2(128 | c3 >> 6 & 63), w2(128 | c3 & 63);
    else
      w2(224 | c3 >> 12), w2(128 | c3 >> 6 & 63), w2(128 | c3 & 63);
  }
  return slc(ar, 0, ai);
}
function strFromU8(dat, latin1) {
  if (latin1) {
    var r3 = "";
    for (var i3 = 0;i3 < dat.length; i3 += 16384)
      r3 += String.fromCharCode.apply(null, dat.subarray(i3, i3 + 16384));
    return r3;
  } else if (td) {
    return td.decode(dat);
  } else {
    var _a2 = dutf8(dat), s2 = _a2.s, r3 = _a2.r;
    if (r3.length)
      err(8);
    return s2;
  }
}
var slzh = function(d2, b3) {
  return b3 + 30 + b2(d2, b3 + 26) + b2(d2, b3 + 28);
};
var zh = function(d2, b3, z2) {
  var fnl = b2(d2, b3 + 28), fn = strFromU8(d2.subarray(b3 + 46, b3 + 46 + fnl), !(b2(d2, b3 + 8) & 2048)), es = b3 + 46 + fnl, bs = b4(d2, b3 + 20);
  var _a2 = z2 && bs == 4294967295 ? z64e(d2, es) : [bs, b4(d2, b3 + 24), b4(d2, b3 + 42)], sc = _a2[0], su = _a2[1], off = _a2[2];
  return [b2(d2, b3 + 10), sc, su, fn, es + b2(d2, b3 + 30) + b2(d2, b3 + 32), off];
};
var z64e = function(d2, b3) {
  for (;b2(d2, b3) != 1; b3 += 4 + b2(d2, b3 + 2))
    ;
  return [b8(d2, b3 + 12), b8(d2, b3 + 4), b8(d2, b3 + 20)];
};
var exfl = function(ex) {
  var le2 = 0;
  if (ex) {
    for (var k2 in ex) {
      var l2 = ex[k2].length;
      if (l2 > 65535)
        err(9);
      le2 += l2 + 4;
    }
  }
  return le2;
};
var wzh = function(d2, b3, f3, fn, u3, c3, ce2, co) {
  var fl2 = fn.length, ex = f3.extra, col = co && co.length;
  var exl = exfl(ex);
  wbytes(d2, b3, ce2 != null ? 33639248 : 67324752), b3 += 4;
  if (ce2 != null)
    d2[b3++] = 20, d2[b3++] = f3.os;
  d2[b3] = 20, b3 += 2;
  d2[b3++] = f3.flag << 1 | (c3 < 0 && 8), d2[b3++] = u3 && 8;
  d2[b3++] = f3.compression & 255, d2[b3++] = f3.compression >> 8;
  var dt = new Date(f3.mtime == null ? Date.now() : f3.mtime), y3 = dt.getFullYear() - 1980;
  if (y3 < 0 || y3 > 119)
    err(10);
  wbytes(d2, b3, y3 << 25 | dt.getMonth() + 1 << 21 | dt.getDate() << 16 | dt.getHours() << 11 | dt.getMinutes() << 5 | dt.getSeconds() >> 1), b3 += 4;
  if (c3 != -1) {
    wbytes(d2, b3, f3.crc);
    wbytes(d2, b3 + 4, c3 < 0 ? -c3 - 2 : c3);
    wbytes(d2, b3 + 8, f3.size);
  }
  wbytes(d2, b3 + 12, fl2);
  wbytes(d2, b3 + 14, exl), b3 += 16;
  if (ce2 != null) {
    wbytes(d2, b3, col);
    wbytes(d2, b3 + 6, f3.attrs);
    wbytes(d2, b3 + 10, ce2), b3 += 14;
  }
  d2.set(fn, b3);
  b3 += fl2;
  if (exl) {
    for (var k2 in ex) {
      var exf = ex[k2], l2 = exf.length;
      wbytes(d2, b3, +k2);
      wbytes(d2, b3 + 2, l2);
      d2.set(exf, b3 + 4), b3 += 4 + l2;
    }
  }
  if (col)
    d2.set(co, b3), b3 += col;
  return b3;
};
var wzf = function(o3, b3, c3, d2, e2) {
  wbytes(o3, b3, 101010256);
  wbytes(o3, b3 + 8, c3);
  wbytes(o3, b3 + 10, c3);
  wbytes(o3, b3 + 12, d2);
  wbytes(o3, b3 + 16, e2);
};
function zipSync(data, opts) {
  if (!opts)
    opts = {};
  var r3 = {};
  var files = [];
  fltn(data, "", r3, opts);
  var o3 = 0;
  var tot = 0;
  for (var fn in r3) {
    var _a2 = r3[fn], file = _a2[0], p = _a2[1];
    var compression = p.level == 0 ? 0 : 8;
    var f3 = strToU8(fn), s2 = f3.length;
    var com = p.comment, m2 = com && strToU8(com), ms = m2 && m2.length;
    var exl = exfl(p.extra);
    if (s2 > 65535)
      err(11);
    var d2 = compression ? deflateSync(file, p) : file, l2 = d2.length;
    var c3 = crc();
    c3.p(file);
    files.push(mrg(p, {
      size: file.length,
      crc: c3.d(),
      c: d2,
      f: f3,
      m: m2,
      u: s2 != fn.length || m2 && com.length != ms,
      o: o3,
      compression
    }));
    o3 += 30 + s2 + exl + l2;
    tot += 76 + 2 * (s2 + exl) + (ms || 0) + l2;
  }
  var out = new u8(tot + 22), oe = o3, cdl = tot - o3;
  for (var i3 = 0;i3 < files.length; ++i3) {
    var f3 = files[i3];
    wzh(out, f3.o, f3, f3.f, f3.u, f3.c.length);
    var badd = 30 + f3.f.length + exfl(f3.extra);
    out.set(f3.c, f3.o + badd);
    wzh(out, o3, f3, f3.f, f3.u, f3.c.length, f3.o, f3.m), o3 += 16 + badd + (f3.m ? f3.m.length : 0);
  }
  wzf(out, o3, files.length, cdl, oe);
  return out;
}
function unzipSync(data, opts) {
  var files = {};
  var e2 = data.length - 22;
  for (;b4(data, e2) != 101010256; --e2) {
    if (!e2 || data.length - e2 > 65558)
      err(13);
  }
  var c3 = b2(data, e2 + 8);
  if (!c3)
    return {};
  var o3 = b4(data, e2 + 16);
  var z2 = o3 == 4294967295 || c3 == 65535;
  if (z2) {
    var ze = b4(data, e2 - 12);
    z2 = b4(data, ze) == 101075792;
    if (z2) {
      c3 = b4(data, ze + 32);
      o3 = b4(data, ze + 48);
    }
  }
  var fltr = opts && opts.filter;
  for (var i3 = 0;i3 < c3; ++i3) {
    var _a2 = zh(data, o3, z2), c_2 = _a2[0], sc = _a2[1], su = _a2[2], fn = _a2[3], no = _a2[4], off = _a2[5], b3 = slzh(data, off);
    o3 = no;
    if (!fltr || fltr({
      name: fn,
      size: sc,
      originalSize: su,
      compression: c_2
    })) {
      if (!c_2)
        files[fn] = slc(data, b3, b3 + sc);
      else if (c_2 == 8)
        files[fn] = inflateSync(data.subarray(b3, b3 + sc), { out: new u8(su) });
      else
        err(14, "unknown compression type " + c_2);
    }
  }
  return files;
}

// src/infra/ai-toolkit-files.ts
import { randomUUID as randomUUID3 } from "node:crypto";
import {
  cp,
  lstat as lstat2,
  mkdir as mkdir3,
  mkdtemp,
  readdir as readdir2,
  readFile as readFile4,
  rename as rename3,
  rm as rm2,
  writeFile as writeFile3
} from "node:fs/promises";
import { dirname as dirname3, join as join4 } from "node:path";
function toolkitMissing(error) {
  return error.code === "ENOENT";
}
async function readToolkitRecord(path) {
  try {
    return toolkitRecord(JSON.parse(await readFile4(path, "utf8")));
  } catch (error) {
    if (toolkitMissing(error))
      return;
    throw error;
  }
}
async function writeToolkitFile(path, data, mode) {
  const temporary = `${path}.${randomUUID3()}.tmp`;
  await mkdir3(dirname3(path), { recursive: true });
  try {
    await writeFile3(temporary, data, { mode });
    await rename3(temporary, path);
  } finally {
    await rm2(temporary, { force: true });
  }
}
function toolkitJson(value) {
  return `${JSON.stringify(value, null, 2)}
`;
}
async function replaceToolkitDirectory(target, populate, stagingParent = dirname3(target)) {
  await mkdir3(dirname3(target), { recursive: true });
  const work = await mkdtemp(join4(stagingParent, ".cthu-ai-toolkit-"));
  const next = join4(work, "next");
  const previous = join4(work, "previous");
  let backedUp = false;
  try {
    await mkdir3(next);
    await populate(next);
    try {
      await rename3(target, previous);
      backedUp = true;
    } catch (error) {
      if (!toolkitMissing(error))
        throw error;
    }
    try {
      await rename3(next, target);
    } catch (error) {
      if (backedUp) {
        await rename3(previous, target);
        backedUp = false;
      }
      throw error;
    }
    backedUp = false;
  } finally {
    if (!backedUp)
      await rm2(work, { recursive: true, force: true });
  }
}
async function deployToolkitDirectory(source, destination) {
  if (await toolkitDirectoryMatches(destination, await toolkitFiles(source)))
    return;
  return replaceToolkitDirectory(destination, (staging) => cp(source, staging, { recursive: true }), dirname3(dirname3(destination)));
}
async function toolkitFiles(root, prefix = "") {
  const files = new Map;
  const directory = join4(root, prefix);
  if (!(await lstat2(directory)).isDirectory())
    throw new Error(`Expected ordinary directory: ${directory}`);
  for (const entry of await readdir2(directory, { withFileTypes: true })) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      for (const [name, bytes] of await toolkitFiles(root, path))
        files.set(name, bytes);
    } else if (entry.isFile()) {
      files.set(path, await readFile4(join4(root, path)));
    } else {
      throw new Error(`Unsupported entry in toolkit directory: ${path}`);
    }
  }
  return files;
}
async function toolkitDirectoryMatches(directory, expected) {
  try {
    const current = await toolkitFiles(directory);
    return current.size === expected.size && [...expected].every(([path, bytes]) => current.get(path)?.equals(bytes));
  } catch (error) {
    if (toolkitMissing(error))
      return false;
    throw error;
  }
}
async function updateToolkitFiles(source, destination, manifest, id) {
  const previous = await toolkitFiles(destination);
  if (JSON.parse(previous.get(manifest)?.toString() ?? "{}").name !== id) {
    throw new Error(`The installed directory does not belong to ${id}`);
  }
  const next = await toolkitFiles(source);
  const changed = [];
  const paths = new Set([...previous.keys(), ...next.keys()]);
  paths.delete(manifest);
  paths.add(manifest);
  const apply = async (file, data) => {
    const path = join4(destination, file);
    if (data) {
      const privateConfig = [
        ".mcp.json",
        "mcp_config.json",
        "cordis.patch.yml"
      ].includes(file);
      await writeToolkitFile(path, data, privateConfig ? 384 : undefined);
    } else
      await rm2(path, { force: true });
  };
  try {
    for (const file of paths) {
      const data = next.get(file);
      if (data && previous.get(file)?.equals(data))
        continue;
      await apply(file, data);
      changed.push(file);
    }
  } catch (error) {
    for (const file of changed.reverse())
      await apply(file, previous.get(file));
    throw error;
  }
}

// src/domain/ai-toolkit-package.ts
var portableSchema = "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json";
var portableMcpSchema = "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json";
var description = "CthuTool workflows distributed to supported AI tools.";
var toolkitMcpBridgeFile = "mcp/anki-bridge.mjs";
var hermesObsidianKeyEnv = "CTHU_TOOLKIT_OBSIDIAN_API_KEY";
function claudeCodePluginDirectory(plan) {
  return join5(dirname4(plan.directory), `${plan.pluginId}-code`);
}
function localMcpServer(enabledTools, args) {
  return {
    command: "node",
    args,
    env: { CTHU_TOOLKIT_ANKI_TOOLS: JSON.stringify(enabledTools) }
  };
}
function embeddedStdioModule(source) {
  const compressed = gzipSync(source).toString("base64");
  return [
    "--input-type=module",
    "--eval",
    "import { gunzipSync } from 'node:zlib'; " + "await import('data:text/javascript;base64,' + " + `gunzipSync(Buffer.from('${compressed}', 'base64')).toString('base64'));`
  ];
}
function removedChatgptSkillPaths(previous, plan) {
  const prefix = `${plan.pluginId}/`;
  const removed = new Set;
  unzipSync(previous, {
    filter({ name }) {
      const path = name.slice(prefix.length);
      if (name.startsWith(prefix) && /^skills\/[a-z0-9]+(?:-[a-z0-9]+)*\/(?:[a-zA-Z0-9][a-zA-Z0-9._-]*\/)*[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(path) && !Object.hasOwn(plan.files, path))
        removed.add(path);
      return false;
    }
  });
  return [...removed].sort();
}
async function buildToolkitPackage(plan, source) {
  const files = { ...plan.files };
  const manifest = { name: plan.pluginId, version: plan.version, description };
  const hasIcon = Object.hasOwn(files, toolkitIconPath);
  const openAiIcon = hasIcon ? { logo: `./${toolkitIconPath}`, composerIcon: `./${toolkitIconPath}` } : {};
  const add = (path, data) => {
    files[path] = strToU8(toolkitJson(data));
  };
  const mcp = Object.entries(plan.mcpBindings);
  const localMcp = mcp.filter(([, binding]) => binding.auth === undefined);
  const oauthMcp = mcp.filter(([, binding]) => binding.auth === "oauth");
  const bearerMcp = mcp.filter(([, binding]) => binding.auth === "bearer");
  const bearerHeaders = (apiKey) => {
    if (!apiKey)
      throw new Error("Missing MCP bearer credential");
    return { Authorization: `Bearer ${apiKey}` };
  };
  const claudeBearerMcp = bearerMcp.map(([name, binding]) => [
    name,
    { type: "http", url: binding.url, headers: bearerHeaders(binding.apiKey) }
  ]);
  const stdio = Object.entries(plan.stdioBindings);
  const readBridge = () => readFile5(join5(source, "mcp/anki/bridge.mjs"));
  const hookCommand = (root, { entry, feedback }, serverName) => ({
    type: "command",
    command: `node "${root}/${entry}"${feedback === "markdown" ? "" : " card"}${serverName ? ` ${plan.pluginId}_${serverName}` : ""}`,
    timeout: 5
  });
  switch (plan.target) {
    case "chatgpt-desktop": {
      const mcpServers = Object.fromEntries([
        ...mcp.map(([name, binding]) => [
          name,
          {
            url: binding.url,
            ...binding.auth === "bearer" ? { http_headers: bearerHeaders(binding.apiKey) } : {}
          }
        ]),
        ...stdio.map(([name, { entry, env: env2 }]) => [
          name,
          {
            command: "node",
            args: [`./${entry}`],
            env: { CTHU_TOOLKIT_TARGET: plan.target, ...env2 }
          }
        ])
      ]);
      const hasMcp = Object.keys(mcpServers).length > 0;
      if (hasMcp)
        add(".mcp.json", { mcpServers });
      if (plan.hooks.length)
        add("hooks/hooks.json", {
          hooks: {
            UserPromptSubmit: [
              {
                hooks: plan.hooks.map((hook) => ({
                  ...hookCommand("<PLUGIN_ROOT>", hook),
                  statusMessage: "Preparing language coaching"
                }))
              }
            ]
          }
        });
      add(".codex-plugin/plugin.json", {
        ...manifest,
        ...plan.skills.length ? { skills: "./skills/" } : {},
        ...hasMcp ? { mcpServers: "./.mcp.json" } : {},
        interface: {
          displayName: toolkitName,
          shortDescription: description,
          ...openAiIcon
        }
      });
      break;
    }
    case "chatgpt-web":
      add("plugin.json", {
        $schema: portableSchema,
        ...manifest,
        extensions: {
          "com.openai": {
            interface: {
              displayName: toolkitName,
              shortDescription: "CthuTool workflows",
              ...openAiIcon
            }
          }
        }
      });
      break;
    case "hermes":
      add("plugin.json", { $schema: portableSchema, ...manifest });
      if (mcp.length || stdio.length) {
        if (localMcp.length)
          files[toolkitMcpBridgeFile] = await readBridge();
        add("mcp.json", {
          $schema: portableMcpSchema,
          mcpServers: Object.fromEntries([
            ...localMcp.map(([name, binding]) => [
              name,
              {
                type: "stdio",
                ...localMcpServer(binding.enabledTools, [
                  `\${PLUGIN_ROOT}/${toolkitMcpBridgeFile}`
                ])
              }
            ]),
            ...oauthMcp.map(([name, binding]) => [
              name,
              { type: "streamable-http", url: binding.url }
            ]),
            ...bearerMcp.map(([name, binding]) => [
              name,
              {
                type: "streamable-http",
                url: binding.url,
                headers: bearerHeaders(`\${${hermesObsidianKeyEnv}}`)
              }
            ]),
            ...stdio.map(([name, { entry, env: env2 }]) => [
              name,
              {
                type: "stdio",
                command: "node",
                args: [`\${PLUGIN_ROOT}/${entry}`],
                ...env2 ? { env: env2 } : {}
              }
            ])
          ])
        });
      }
      break;
    case "antigravity":
      add("plugin.json", {
        $schema: "https://antigravity.google/schemas/v1/plugin.json",
        ...manifest,
        displayName: toolkitName,
        ...hasIcon ? { logo: toolkitIconPath } : {}
      });
      if (plan.hooks.length)
        add("hooks.json", Object.fromEntries(plan.hooks.map((hook) => [
          `${plan.pluginId}-${hook.name}`,
          {
            PreInvocation: [
              hookCommand(".", hook, plan.stdioBindings[hook.feedback]?.serverName)
            ]
          }
        ])));
      if (mcp.length || stdio.length)
        add("mcp_config.json", {
          mcpServers: Object.fromEntries([
            ...mcp.map(([name, { url, enabledTools, auth, apiKey }]) => [
              name,
              {
                serverUrl: url,
                ...auth === "bearer" ? { headers: bearerHeaders(apiKey) } : { enabledTools }
              }
            ]),
            ...stdio.map(([, { entry, serverName, tool, env: env2 }]) => [
              serverName,
              {
                command: "node",
                args: [`\${PLUGIN_ROOT}/${entry}`],
                ...env2 ? { env: env2 } : {},
                ...tool ? { tools: { [tool]: { eager: true } } } : {}
              }
            ])
          ])
        });
      break;
    case "claude-3p":
      add(".claude-plugin/plugin.json", {
        ...manifest,
        installationPreference: "auto_install"
      });
      add("version.json", { version: plan.version });
      if (plan.hooks.length)
        add("hooks/hooks.json", {
          hooks: {
            UserPromptSubmit: [
              {
                hooks: plan.hooks.map((hook) => ({
                  type: "command",
                  command: "node",
                  args: [`\${CLAUDE_PLUGIN_ROOT}/${hook.entry}`],
                  timeout: 5
                }))
              }
            ]
          }
        });
      if (mcp.length || stdio.length) {
        if (localMcp.length)
          files[toolkitMcpBridgeFile] = await readBridge();
        add(".mcp.json", {
          mcpServers: Object.fromEntries([
            ...localMcp.map(([name, binding]) => [
              name,
              {
                type: "stdio",
                ...localMcpServer(binding.enabledTools, [
                  `\${CLAUDE_PLUGIN_ROOT}/${toolkitMcpBridgeFile}`
                ])
              }
            ]),
            ...oauthMcp.map(([name, binding]) => [
              name,
              { type: "http", url: binding.url, oauth: true }
            ]),
            ...claudeBearerMcp,
            ...stdio.map(([name, { entry, env: env2 }]) => [
              name,
              {
                type: "stdio",
                command: "node",
                args: [`\${CLAUDE_PLUGIN_ROOT}/${entry}`],
                ...env2 ? { env: env2 } : {}
              }
            ])
          ])
        });
      }
      break;
    case "deepseek-harness": {
      const panels = stdio.filter(([, { tool }]) => tool);
      const hasCard = panels.length > 0;
      const mcpAppsConfig = "dsh-mcp-apps.yml";
      const hookEntries = plan.hooks.map((hook) => ({
        ...hook,
        exportName: `./hooks/${hook.name}`
      }));
      if (hasCard)
        files[mcpAppsConfig] = strToU8($stringify([
          {
            id: "mcp-apps",
            name: "dsh-mcp-apps",
            config: {
              servers: Object.fromEntries(panels.map(([, { entry, serverName, appMessages }]) => [
                serverName,
                {
                  transport: "stdio",
                  command: "node",
                  args: [
                    {
                      __jsExpr: `process.getBuiltinModule('node:url').fileURLToPath(new URL(${JSON.stringify(entry)}, baseUrl))`
                    }
                  ],
                  allowAppToolCalls: "deny",
                  allowAppMessages: appMessages ?? "deny"
                }
              ]))
            }
          }
        ]));
      add("package.json", {
        ...manifest,
        type: "module",
        exports: {
          ".": "./provider.mjs",
          "./cordis.patch.yml": "./cordis.patch.yml",
          "./package.json": "./package.json",
          ...Object.fromEntries(hookEntries.map(({ exportName, entry }) => [
            exportName,
            `./${entry}`
          ]))
        },
        ...hasCard ? { dependencies: { "dsh-mcp-apps": "0.3.1" } } : {},
        ...hasIcon ? { icon: `./${toolkitIconPath}` } : {},
        files: [
          "provider.mjs",
          "catalog.json",
          "cordis.patch.yml",
          ...Object.keys(files)
        ],
        dsh: { bundle: { patch: "./cordis.patch.yml" } }
      });
      add("catalog.json", plan.skills.map(({ name, description: description2 }) => ({ name, description: description2 })));
      const bridge = localMcp.length ? (await readBridge()).toString("utf8") : "";
      files["cordis.patch.yml"] = strToU8($stringify([
        {
          insert: [
            { id: plan.pluginId, name: plan.pluginId },
            ...hasCard ? [
              {
                id: `${plan.pluginId}-mcp-apps`,
                name: "@deepseek-ai/cordis-plugin-include",
                config: {
                  path: `./node_modules/${plan.pluginId}/${mcpAppsConfig}`
                }
              }
            ] : [],
            ...hookEntries.map(({ name, exportName, feedback }) => ({
              id: `${plan.pluginId}-${name}`,
              name: `${plan.pluginId}${exportName.slice(1)}`,
              ...feedback === "markdown" ? {} : { config: { card: true } }
            })),
            ...localMcp.map(([name, binding]) => ({
              id: `${plan.pluginId}-mcp-${name}`,
              name: "@deepseek-ai/dsh-mcp-client",
              config: {
                transport: "stdio",
                serverName: name,
                ...localMcpServer(binding.enabledTools, [
                  "--input-type=module",
                  "--eval",
                  bridge
                ])
              }
            })),
            ...bearerMcp.map(([name, binding]) => ({
              id: `${plan.pluginId}-mcp-${name}`,
              name: "@deepseek-ai/dsh-mcp-client",
              config: {
                transport: "streamable-http",
                serverName: name,
                url: binding.url,
                headers: bearerHeaders(binding.apiKey)
              }
            })),
            ...stdio.filter(([, { tool }]) => !tool).map(([name, { entry, env: env2 }]) => ({
              id: `${plan.pluginId}-mcp-${name}`,
              name: "@deepseek-ai/dsh-mcp-client",
              config: {
                transport: "stdio",
                serverName: name,
                command: "node",
                args: embeddedStdioModule(files[entry]),
                ...env2 ? { env: env2 } : {}
              }
            }))
          ]
        }
      ]));
      files["provider.mjs"] = await readFile5(join5(source, "deepseek-harness", "provider.mjs"));
      break;
    }
  }
  if (plan.target === "chatgpt-web") {
    const members = {};
    for (const [path, data] of Object.entries(files)) {
      members[`${plan.pluginId}/${path}`] = [
        data,
        { mtime: new Date(2000, 0, 1) }
      ];
    }
    await writeToolkitFile(plan.artifact, zipSync(members));
    return Object.keys(files);
  }
  const writePackage = async (directory, packageFiles) => {
    const members = new Map(Object.entries(packageFiles));
    if (await toolkitDirectoryMatches(directory, members))
      return;
    await replaceToolkitDirectory(directory, async (staging) => {
      for (const [path, data] of members) {
        const target = join5(staging, path);
        await mkdir4(dirname4(target), { recursive: true });
        const containsCredential = bearerMcp.length > 0 && [".mcp.json", "mcp_config.json", "cordis.patch.yml"].includes(path);
        await writeFile4(target, data, {
          mode: containsCredential ? 384 : undefined
        });
      }
    });
  };
  await writePackage(plan.directory, files);
  if (plan.target === "claude-3p") {
    const codeStdio = stdio.filter(([, binding]) => binding.claudeCode !== false);
    const codeFiles = {
      ...files,
      ".claude-plugin/plugin.json": strToU8(toolkitJson(manifest))
    };
    if (oauthMcp.length || codeStdio.length !== stdio.length) {
      if (localMcp.length || bearerMcp.length || codeStdio.length)
        codeFiles[".mcp.json"] = strToU8(toolkitJson({
          mcpServers: Object.fromEntries([
            ...localMcp.map(([name, binding]) => [
              name,
              {
                type: "stdio",
                ...localMcpServer(binding.enabledTools, [
                  `\${CLAUDE_PLUGIN_ROOT}/${toolkitMcpBridgeFile}`
                ])
              }
            ]),
            ...claudeBearerMcp,
            ...codeStdio.map(([name, { entry, env: env2 }]) => [
              name,
              {
                type: "stdio",
                command: "node",
                args: [`\${CLAUDE_PLUGIN_ROOT}/${entry}`],
                ...env2 ? { env: env2 } : {}
              }
            ])
          ])
        }));
      else
        delete codeFiles[".mcp.json"];
    }
    await writePackage(claudeCodePluginDirectory(plan), codeFiles);
  }
  return Object.keys(files);
}

// src/domain/self-update-manager.ts
import { spawn } from "node:child_process";
import { existsSync as existsSync2, readFileSync, statSync } from "node:fs";
import { mkdir as mkdir5 } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname as dirname6, join as join7, resolve as resolve3 } from "node:path";
import { fileURLToPath } from "node:url";

// src/infra/node-command.ts
import { existsSync } from "node:fs";
import { dirname as dirname5, join as join6 } from "node:path";
function resolveNodeCommand(command, args, platform2 = process.platform, node = process.execPath) {
  if (platform2 === "win32" && /^(?:npm|npm\.cmd)$/i.test(command)) {
    const cli = join6(dirname5(node), "node_modules/npm/bin/npm-cli.js");
    if (!existsSync(cli))
      throw new Error("The Node 24 runtime is missing its npm CLI; reinstall the complete Node/npm archive before relinking chc.");
    return { command: node, args: [cli, ...args] };
  }
  return { command, args: [...args] };
}

// src/domain/cli-source-id.ts
import { createHash as createHash2 } from "node:crypto";
import { resolve as resolve2 } from "node:path";
function createWorktreeSourceId(path) {
  const digest = createHash2("sha256").update(normalizeSourcePath(path)).digest("hex").slice(0, 12);
  return `worktree:${digest}`;
}
function normalizeSourcePath(path) {
  const normalized = resolve2(path);
  return process.platform === "win32" ? normalized.toLowerCase() : normalized;
}
function sameSourcePath(left, right) {
  return normalizeSourcePath(left) === normalizeSourcePath(right);
}

// src/domain/self-update-manager.ts
var defaultSelfUpdateRepo = "https://github.com/mickmetalholic/CthuTool.git";
var defaultSelfUpdateRef = "main";
var committedCliBundlePath = "apps/cli/dist/index.js";
var maxChangeHighlights = 5;
var maxSubjectLength = 120;
var maxDetailLines = 8;
var maxDetailLineLength = 240;
function isLinkedLocalSource(source) {
  return source.mode === "local" && resolve3(source.installDir) === resolve3(source.runtimeRoot);
}
function checkoutStatusArgs(source) {
  return [
    "status",
    "--porcelain",
    isLinkedLocalSource(source) ? "--untracked-files=no" : "--untracked-files=normal"
  ];
}

class SelfUpdateError extends Error {
  phase;
  summary;
  causeText;
  hint;
  result;
  constructor(options) {
    const summary = redactSelfUpdateText(options.summary);
    const causeText = options.cause ? redactSelfUpdateText(options.cause) : undefined;
    const hint = redactSelfUpdateText(options.hint);
    const cause = causeText ? `
Cause: ${causeText}` : "";
    super(`${summary}${cause}
Next: ${hint}`);
    this.name = "SelfUpdateError";
    this.phase = options.phase;
    this.summary = summary;
    this.causeText = causeText;
    this.hint = hint;
    this.result = options.result ? redactCommandResult(options.result) : undefined;
  }
}
function getDefaultSelfUpdateInstallDir(home = homedir()) {
  return join7(home, ".cthutool", "source", "CthuTool");
}
function createSelfUpdateDeps(onEvent) {
  return {
    exists: existsSync2,
    mkdir: async (path) => {
      await mkdir5(path, { recursive: true });
    },
    run: runCommand2,
    env: process.env,
    home: homedir,
    runtimeRoot: findRepoRootFromModule,
    onEvent
  };
}
function getCliVersion() {
  return readPackageVersion(findRepoRootFromModule());
}
function getCliRuntimeRoot() {
  return findRepoRootFromModule();
}
async function resolveSelfUpdateSource(options, deps) {
  const runtimeRoot = deps.runtimeRoot();
  const managedRoot = getDefaultSelfUpdateInstallDir(deps.home());
  const envInstallDir = nonEmpty(deps.env.CHC_INSTALL_DIR);
  const explicitInstallDir = options.installDir !== undefined || envInstallDir !== undefined;
  const installDir = options.installDir ?? envInstallDir ?? runtimeRoot;
  const mode = resolve3(runtimeRoot) === resolve3(managedRoot) ? "remote" : "local";
  const gitRoot = join7(installDir, ".git");
  const canInspectCheckout = deps.exists(gitRoot);
  const repoOverride = options.repo ?? nonEmpty(deps.env.CHC_REPO_URL) ?? nonEmpty(deps.env.CHC_REPO);
  const refOverride = options.ref ?? nonEmpty(deps.env.CHC_REF);
  const installedRepo = canInspectCheckout && repoOverride === undefined ? await runOptional(deps, "git", ["remote", "get-url", "origin"], {
    cwd: installDir
  }) : undefined;
  const installedRef = canInspectCheckout && refOverride === undefined ? await readInstalledRef(deps, installDir) : undefined;
  return {
    repo: repoOverride ?? installedRepo ?? defaultSelfUpdateRepo,
    ref: refOverride ?? installedRef ?? defaultSelfUpdateRef,
    installDir,
    runtimeRoot,
    managedRoot,
    mode,
    explicitInstallDir
  };
}
async function readInstalledRef(deps, installDir) {
  const branch = await runOptional(deps, "git", ["symbolic-ref", "--quiet", "--short", "HEAD"], { cwd: installDir });
  if (branch)
    return branch;
  const tags = await runOptional(deps, "git", ["tag", "--points-at", "HEAD", "--sort=refname"], { cwd: installDir });
  const exactTag = tags?.split(/\r?\n/).map((value) => value.trim()).filter(Boolean).sort((left, right) => left.localeCompare(right))[0];
  if (exactTag)
    return exactTag;
  return runOptional(deps, "git", ["rev-parse", "--verify", "HEAD^{commit}"], {
    cwd: installDir
  });
}
function nonEmpty(value) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}
function emit(deps, event) {
  deps.onEvent?.(event);
}
async function runPhase(deps, phase, action) {
  emit(deps, { type: "phase_started", phase });
  try {
    const value = await action();
    emit(deps, { type: "phase_completed", phase });
    return value;
  } catch (error) {
    const failure = toPhaseError(error, phase);
    emit(deps, {
      type: "failure",
      phase: failure.phase,
      summary: failure.summary,
      cause: failure.causeText,
      hint: failure.hint
    });
    throw failure;
  }
}
function phaseHint(phase) {
  switch (phase) {
    case "preflight":
      return "Check the selected directory and local Git state, then retry.";
    case "check_remote":
      return "Check the repository URL, ref, network access, and Git credentials.";
    case "clone":
      return "Check repository access and permissions for the managed source directory.";
    case "fetch":
      return "Check network access and the configured origin, then retry.";
    case "checkout":
      return "Inspect the checkout state and selected ref before retrying.";
    case "verify_bundle":
      return `Select a ref containing ${committedCliBundlePath}.`;
    case "install_global":
      return "Check npm global-install permissions, then retry the update.";
  }
}
function toPhaseError(error, phase) {
  if (error instanceof SelfUpdateError) {
    return error;
  }
  return new SelfUpdateError({
    phase,
    summary: `Update failed during ${formatPhase(phase)}.`,
    cause: boundedText(redactSelfUpdateText(error instanceof Error ? error.message : String(error))),
    hint: phaseHint(phase)
  });
}
function commandFailure(phase, result) {
  return new SelfUpdateError({
    phase,
    summary: `Update failed during ${formatPhase(phase)}.`,
    cause: boundedCommandOutput(result) || `Command exited with code ${result.code}.`,
    hint: phaseHint(phase),
    result
  });
}
async function execute(deps, phase, command, args, options = {}) {
  let result;
  try {
    result = await deps.run(command, args, options);
  } catch (error) {
    throw new SelfUpdateError({
      phase,
      summary: `Unable to start ${command} during ${formatPhase(phase)}.`,
      cause: boundedText(error instanceof Error ? error.message : String(error)),
      hint: phaseHint(phase)
    });
  }
  emit(deps, {
    type: "command",
    phase,
    command,
    args: redactArgs(args),
    cwd: options.cwd,
    code: result.code,
    stdout: boundedText(redactSelfUpdateText(result.stdout)),
    stderr: boundedText(redactSelfUpdateText(result.stderr))
  });
  if (result.code !== 0 && options.allowFailure !== true) {
    throw commandFailure(phase, result);
  }
  return result;
}
async function requiredOutput(deps, phase, args, cwd) {
  const result = await execute(deps, phase, "git", args, { cwd });
  const value = result.stdout.trim();
  if (value.length === 0) {
    throw new SelfUpdateError({
      phase,
      summary: `Git returned no identity during ${formatPhase(phase)}.`,
      hint: phaseHint(phase)
    });
  }
  return value;
}
async function readIdentity(deps, phase, cwd, fallbackRef, revision = "HEAD") {
  const commit = await requiredOutput(deps, phase, ["rev-parse", "--verify", `${revision}^{commit}`], cwd);
  const refResult = revision === "HEAD" ? await execute(deps, phase, "git", ["symbolic-ref", "--quiet", "--short", "HEAD"], { cwd, allowFailure: true }) : undefined;
  return {
    ref: refResult?.code === 0 ? refResult.stdout.trim() || fallbackRef : fallbackRef,
    commit,
    shortCommit: commit.slice(0, 7)
  };
}
function finishPlan(deps, plan) {
  emit(deps, { type: "plan", plan });
  return plan;
}
async function planSelfUpdate(options = {}, deps = createSelfUpdateDeps()) {
  const resolved = await resolveSelfUpdateSource(options, deps);
  const publicResolved = {
    repo: redactSelfUpdateText(resolved.repo),
    ref: resolved.ref,
    installDir: resolved.installDir
  };
  const phases = [];
  const gitRoot = join7(resolved.installDir, ".git");
  if (isLinkedLocalSource(resolved) && !deps.exists(gitRoot)) {
    phases.push("preflight");
    return finishPlan(deps, {
      status: "blocked",
      ...publicResolved,
      block: {
        kind: "local_source_not_git",
        message: `The running chc command is linked to a non-Git local source at ${resolved.runtimeRoot}.`,
        hint: "Use a Git checkout as the local source, or select a different checkout with --install-dir."
      },
      phases
    });
  }
  const initial = await runPhase(deps, "preflight", async () => {
    if (!deps.exists(gitRoot)) {
      return;
    }
    const status = await execute(deps, "preflight", "git", checkoutStatusArgs(resolved), { cwd: resolved.installDir });
    if (status.stdout.trim().length > 0) {
      return "dirty";
    }
    return readIdentity(deps, "preflight", resolved.installDir, resolved.ref);
  });
  phases.push("preflight");
  if (initial === undefined) {
    return finishPlan(deps, {
      status: "install_required",
      ...publicResolved,
      phases
    });
  }
  if (initial === "dirty") {
    return finishPlan(deps, {
      status: "blocked",
      ...publicResolved,
      block: {
        kind: "dirty_checkout",
        message: "The selected checkout has uncommitted or untracked changes.",
        hint: "Commit, stash, or remove the local changes, then retry."
      },
      phases
    });
  }
  const remote = await runPhase(deps, "check_remote", async () => {
    await execute(deps, "check_remote", "git", ["fetch", "--no-tags", resolved.repo, resolved.ref], { cwd: resolved.installDir });
    const target = await readIdentity(deps, "check_remote", resolved.installDir, resolved.ref, "FETCH_HEAD");
    const branch = await execute(deps, "check_remote", "git", ["ls-remote", "--exit-code", "--heads", resolved.repo, resolved.ref], { cwd: resolved.installDir, allowFailure: true });
    return {
      target,
      isBranch: branch.code === 0 && branch.stdout.trim().length > 0
    };
  });
  phases.push("check_remote");
  const targetBundle = await execute(deps, "check_remote", "git", ["cat-file", "-e", `${remote.target.commit}:${committedCliBundlePath}`], { cwd: resolved.installDir, allowFailure: true });
  if (targetBundle.code !== 0) {
    return finishPlan(deps, {
      status: "blocked",
      ...publicResolved,
      before: initial,
      target: remote.target,
      block: {
        kind: "missing_target_bundle",
        message: `The selected target does not contain ${committedCliBundlePath}.`,
        hint: `Select a ref containing ${committedCliBundlePath}.`
      },
      phases
    });
  }
  if (initial.commit === remote.target.commit) {
    return finishPlan(deps, {
      status: "up_to_date",
      ...publicResolved,
      before: initial,
      target: remote.target,
      targetKind: remote.isBranch ? "branch" : "detached",
      relinkRequired: resolve3(resolved.installDir) !== resolve3(resolved.runtimeRoot),
      phases
    });
  }
  if (remote.isBranch) {
    const ancestor = await execute(deps, "check_remote", "git", ["merge-base", "--is-ancestor", initial.commit, remote.target.commit], { cwd: resolved.installDir, allowFailure: true });
    if (ancestor.code === 1) {
      return finishPlan(deps, {
        status: "blocked",
        ...publicResolved,
        before: initial,
        target: remote.target,
        targetKind: "branch",
        block: {
          kind: "diverged_branch",
          message: "The selected checkout cannot fast-forward to the remote branch.",
          hint: "Reconcile the local branch manually, then retry."
        },
        phases
      });
    }
    if (ancestor.code !== 0) {
      throw commandFailure("check_remote", ancestor);
    }
  }
  const changes = await loadChangeSummary(deps, resolved.installDir, initial.commit, remote.target.commit);
  return finishPlan(deps, {
    status: "update_available",
    ...publicResolved,
    before: initial,
    target: remote.target,
    targetKind: remote.isBranch ? "branch" : "detached",
    changes,
    phases
  });
}
async function loadChangeSummary(deps, cwd, before, target) {
  const countResult = await execute(deps, "check_remote", "git", ["rev-list", "--count", `${before}..${target}`], { cwd, allowFailure: true });
  const parsedCount = Number.parseInt(countResult.stdout.trim(), 10);
  const count = countResult.code === 0 && Number.isFinite(parsedCount) ? parsedCount : 0;
  const logResult = await execute(deps, "check_remote", "git", [
    "log",
    `--max-count=${maxChangeHighlights}`,
    "--format=%h%x09%s",
    `${before}..${target}`
  ], { cwd, allowFailure: true });
  const highlights = logResult.code === 0 ? logResult.stdout.split(/\r?\n/).filter(Boolean).slice(0, maxChangeHighlights).map((line) => {
    const [commit = "", ...subject] = line.split("\t");
    return {
      commit: commit.slice(0, 12),
      subject: boundedLine(subject.join("\t"), maxSubjectLength)
    };
  }) : [];
  return {
    count: Math.max(count, highlights.length),
    highlights,
    omitted: Math.max(0, count - highlights.length)
  };
}
function blockedError(plan) {
  return new SelfUpdateError({
    phase: "preflight",
    summary: `Update blocked: ${plan.block?.message ?? "The selected checkout is not safe to update."}`,
    hint: plan.block?.hint ?? phaseHint("preflight")
  });
}
function assertSelfUpdatePlanReady(plan) {
  if (plan.status === "blocked") {
    throw blockedError(plan);
  }
}
async function runSelfUpdate(options = {}, deps = createSelfUpdateDeps()) {
  const resolved = await resolveSelfUpdateSource(options, deps);
  const plan = await planSelfUpdate(options, deps);
  assertSelfUpdatePlanReady(plan);
  if (plan.status === "up_to_date") {
    if (plan.relinkRequired) {
      await runPhase(deps, "install_global", async () => {
        await execute(deps, "install_global", "npm", [
          "install",
          "-g",
          "--ignore-scripts",
          plan.installDir
        ]);
      });
      return {
        status: "installed",
        repo: plan.repo,
        ref: plan.ref,
        installDir: plan.installDir,
        before: plan.before,
        target: plan.target,
        after: plan.before,
        phases: [...plan.phases, "install_global"],
        steps: ["install-global"]
      };
    }
    return {
      status: "up_to_date",
      repo: plan.repo,
      ref: plan.ref,
      installDir: plan.installDir,
      before: plan.before,
      target: plan.target,
      after: plan.before,
      phases: plan.phases,
      steps: []
    };
  }
  const phases = [...plan.phases];
  const steps = [];
  const isInstall = plan.status === "install_required";
  if (isInstall) {
    await runPhase(deps, "clone", async () => {
      await deps.mkdir(dirname6(plan.installDir));
      await execute(deps, "clone", "git", [
        "clone",
        resolved.repo,
        plan.installDir
      ]);
    });
    phases.push("clone");
    steps.push("clone");
  } else {
    await runPhase(deps, "preflight", async () => {
      const status = await execute(deps, "preflight", "git", checkoutStatusArgs(resolved), { cwd: plan.installDir });
      if (status.stdout.trim().length > 0) {
        throw new SelfUpdateError({
          phase: "preflight",
          summary: "Update blocked: the checkout changed after preflight.",
          hint: "Preserve the new local changes, then retry."
        });
      }
    });
  }
  if (!isInstall) {
    await runPhase(deps, "fetch", async () => {
      await execute(deps, "fetch", "git", ["remote", "set-url", "origin", resolved.repo], { cwd: plan.installDir });
      await execute(deps, "fetch", "git", ["fetch", "--tags", "origin"], {
        cwd: plan.installDir
      });
    });
    phases.push("fetch");
    steps.push("fetch");
  }
  await runPhase(deps, "checkout", async () => {
    if (!isInstall && plan.target) {
      if (plan.targetKind === "branch") {
        await execute(deps, "checkout", "git", ["checkout", plan.ref], {
          cwd: plan.installDir
        });
        steps.push("checkout");
        await execute(deps, "checkout", "git", ["merge", "--ff-only", plan.target.commit], { cwd: plan.installDir });
        steps.push("pull");
      } else {
        await execute(deps, "checkout", "git", ["checkout", "--detach", plan.target.commit], { cwd: plan.installDir });
        steps.push("checkout");
      }
      return;
    }
    await execute(deps, "checkout", "git", ["checkout", plan.ref], {
      cwd: plan.installDir
    });
    steps.push("checkout");
    const remoteBranch = await execute(deps, "checkout", "git", ["rev-parse", "--verify", `origin/${plan.ref}`], { cwd: plan.installDir, allowFailure: true });
    if (remoteBranch.code === 0) {
      await execute(deps, "checkout", "git", ["pull", "--ff-only", "origin", plan.ref], { cwd: plan.installDir });
      steps.push("pull");
    }
  });
  phases.push("checkout");
  await runPhase(deps, "verify_bundle", async () => {
    verifyCommittedBundle(deps, plan.installDir);
  });
  phases.push("verify_bundle");
  steps.push("verify-bundle");
  if (!isLinkedLocalSource(resolved)) {
    await runPhase(deps, "install_global", async () => {
      await execute(deps, "install_global", "npm", [
        "install",
        "-g",
        "--ignore-scripts",
        plan.installDir
      ]);
    });
    phases.push("install_global");
    steps.push("install-global");
  }
  const after = await readIdentity(deps, "checkout", plan.installDir, plan.ref);
  return {
    status: isInstall ? "installed" : "updated",
    repo: plan.repo,
    ref: plan.ref,
    installDir: plan.installDir,
    before: plan.before,
    target: plan.target ?? after,
    after,
    changes: plan.changes,
    phases,
    steps
  };
}
async function getCliInstallationStatus(options = {}, deps = createSelfUpdateDeps()) {
  const resolved = await resolveSelfUpdateSource(options, deps);
  const bundlePath = join7(resolved.installDir, committedCliBundlePath);
  const gitRoot = join7(resolved.installDir, ".git");
  const canInspectCheckout = deps.exists(gitRoot);
  const mode = resolve3(resolved.installDir) === resolve3(resolved.managedRoot) ? "remote" : "local";
  const repo = canInspectCheckout ? await runOptional(deps, "git", ["remote", "get-url", "origin"], {
    cwd: resolved.installDir
  }) ?? resolved.repo : resolved.repo;
  const ref = canInspectCheckout ? await readInstalledRef(deps, resolved.installDir) ?? resolved.ref : resolved.ref;
  const commit = canInspectCheckout ? await runOptional(deps, "git", ["rev-parse", "--short", "HEAD"], {
    cwd: resolved.installDir
  }) : undefined;
  const commitMetadata = mode === "local" && canInspectCheckout ? parseStatusCommitMetadata(await runOptional(deps, "git", ["show", "-s", "--format=%cI%x00%s", "HEAD"], { cwd: resolved.installDir })) : {};
  const { sourceKind, sourceId } = describeCliSource(resolved.installDir, resolved.managedRoot);
  const worktreeBranch = deps.exists(gitRoot) && sourceKind === "worktree" ? await runOptional(deps, "git", ["symbolic-ref", "--quiet", "--short", "HEAD"], { cwd: resolved.installDir }) : undefined;
  const dirty = deps.exists(gitRoot) ? await readCheckoutDirtyState(deps, resolved.installDir) : undefined;
  return {
    version: getCliVersion(),
    mode,
    sourceKind,
    sourceId,
    installDir: resolved.installDir,
    repo,
    ref,
    commit,
    ...commitMetadata,
    bundlePath,
    bundlePresent: deps.exists(bundlePath),
    dirty,
    detached: sourceKind === "worktree" ? worktreeBranch === undefined : undefined
  };
}
function parseStatusCommitMetadata(value) {
  if (!value)
    return {};
  const separatorIndex = value.indexOf("\x00");
  if (separatorIndex < 0)
    return {};
  const time = value.slice(0, separatorIndex).trim();
  const message = sanitizeCommitSubject(value.slice(separatorIndex + 1));
  const commitTime = isStrictIsoDateTime(time) ? time : undefined;
  return {
    ...commitTime ? { commitTime } : {},
    ...message ? { commitMessage: message } : {}
  };
}
function isStrictIsoDateTime(value) {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) && !Number.isNaN(Date.parse(value));
}
function sanitizeCommitSubject(value) {
  const safe = Array.from(value, (character) => {
    const codePoint = character.codePointAt(0) ?? 0;
    return codePoint < 32 || codePoint >= 127 && codePoint <= 159 ? " " : character;
  }).join("").replaceAll(/\s+/g, " ").trim();
  if (!safe)
    return;
  const characters = Array.from(safe);
  return characters.length <= maxSubjectLength ? safe : `${characters.slice(0, maxSubjectLength - 1).join("")}…`;
}
function describeCliSource(installDir, managedRoot) {
  if (resolve3(installDir) === resolve3(managedRoot))
    return { sourceKind: "managed", sourceId: "remote" };
  try {
    if (statSync(join7(installDir, ".git")).isFile())
      return {
        sourceKind: "worktree",
        sourceId: createWorktreeSourceId(installDir)
      };
  } catch {}
  return { sourceKind: "main", sourceId: "local" };
}
async function readCheckoutDirtyState(deps, cwd) {
  const result = await deps.run("git", ["status", "--porcelain", "--untracked-files=normal"], { cwd, allowFailure: true });
  return result.code === 0 ? result.stdout.trim().length > 0 : undefined;
}
async function runOptional(deps, command, args, options) {
  const result = await deps.run(command, args, {
    ...options,
    allowFailure: true
  });
  if (result.code !== 0) {
    return;
  }
  const value = result.stdout.trim();
  return value.length > 0 ? value : undefined;
}
function verifyCommittedBundle(deps, installDir) {
  const bundlePath = join7(installDir, committedCliBundlePath);
  if (!deps.exists(bundlePath)) {
    throw new SelfUpdateError({
      phase: "verify_bundle",
      summary: "The selected ref does not contain the committed CLI bundle.",
      cause: `Missing ${bundlePath}.`,
      hint: phaseHint("verify_bundle")
    });
  }
}
function formatPhase(phase) {
  return phase.replaceAll("_", " ");
}
function boundedLine(value, maxLength) {
  const normalized = value.replaceAll(/\s+/g, " ").trim();
  return normalized.length <= maxLength ? normalized : `${normalized.slice(0, maxLength - 1)}…`;
}
function boundedText(value) {
  const lines = value.split(/\r?\n/).map((line) => boundedLine(line, maxDetailLineLength)).filter(Boolean).slice(0, maxDetailLines);
  return lines.length > 0 ? lines.join(`
`) : undefined;
}
function boundedCommandOutput(result) {
  return boundedText(redactSelfUpdateText(`${result.stderr}
${result.stdout}`));
}
function redactArgs(args) {
  return args.map(redactSelfUpdateText);
}
function redactSelfUpdateText(value) {
  return value.replace(/:\/\/[^/\s]+@/g, "://***@");
}
function redactCommandResult(result) {
  return {
    ...result,
    args: redactArgs(result.args),
    stdout: redactSelfUpdateText(result.stdout),
    stderr: redactSelfUpdateText(result.stderr)
  };
}
function runCommand2(command, args, options = {}) {
  return new Promise((resolvePromise, reject) => {
    const invocation = resolveNodeCommand(command, args);
    const child = spawn(invocation.command, invocation.args, {
      cwd: options.cwd,
      stdio: ["ignore", "pipe", "pipe"]
    });
    let stdout2 = "";
    let stderr = "";
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      stdout2 += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", (error) => {
      reject(error);
    });
    child.on("close", (code) => {
      resolvePromise({
        command,
        args,
        cwd: options.cwd,
        code: code ?? 1,
        stdout: stdout2,
        stderr
      });
    });
  });
}
function findRepoRootFromModule() {
  let current = dirname6(fileURLToPath(import.meta.url));
  while (true) {
    if (isCthuToolRoot(current)) {
      return current;
    }
    const parent = dirname6(current);
    if (parent === current) {
      throw new Error("Unable to locate CthuTool package root.");
    }
    current = parent;
  }
}
function isCthuToolRoot(path) {
  try {
    const pkg = JSON.parse(readFileSync(join7(path, "package.json"), "utf8"));
    return pkg.name === "cthutool";
  } catch {
    return false;
  }
}
function readPackageVersion(root) {
  const pkg = JSON.parse(readFileSync(join7(root, "package.json"), "utf8"));
  if (typeof pkg.version !== "string" || pkg.version.trim().length === 0) {
    throw new Error(`Package version is missing: ${join7(root, "package.json")}`);
  }
  return pkg.version;
}

// src/infra/ai-toolkit-claude-code.ts
import { cp as cp2, readFile as readFile6, stat as stat2 } from "node:fs/promises";
import { join as join8, resolve as resolve4 } from "node:path";
var marketplaceName = "cthu-ai-toolkit";
var pluginId = `cthu-ai-toolkit@${marketplaceName}`;
function claudeCodeMarketplacePath(paths) {
  return join8(paths.state, "claude-code-marketplace");
}
async function cli(run, args) {
  const result = await run("claude", args);
  if (result.code !== 0)
    throw new Error(`claude ${args.slice(0, 3).join(" ")} exited with ${result.code}: ${(result.stderr || result.stdout).trim().slice(-1000)}`);
  return result.stdout;
}
function rows(stdout2, label) {
  const value = JSON.parse(stdout2);
  if (!Array.isArray(value) || value.some((row) => !toolkitRecord(row)))
    throw new Error(`Claude returned an unexpected ${label} inventory`);
  return value;
}
async function installedPlugin(run) {
  return rows(await cli(run, ["plugin", "list", "--json"]), "plugin").find((entry) => entry.id === pluginId);
}
async function registeredMarketplace(run, path) {
  const market = rows(await cli(run, ["plugin", "marketplace", "list", "--json"]), "marketplace").find((entry) => entry.name === marketplaceName);
  if (market && (market.source !== "directory" || typeof market.path !== "string" || resolve4(market.path) !== resolve4(path)))
    throw new Error(`Claude marketplace ${marketplaceName} already points to another source`);
  return Boolean(market);
}
async function assertOwnedMarketplace(path) {
  try {
    await stat2(path);
  } catch (error) {
    if (toolkitMissing(error))
      return;
    throw error;
  }
  try {
    const manifest = toolkitRecord(JSON.parse(await readFile6(join8(path, ".claude-plugin", "marketplace.json"), "utf8")));
    const entries = manifest?.plugins;
    if (manifest?.name !== marketplaceName || toolkitRecord(manifest.owner)?.name !== "CthuTool" || !Array.isArray(entries) || entries.length !== 1 || toolkitRecord(entries[0])?.name !== "cthu-ai-toolkit" || toolkitRecord(entries[0])?.source !== "./plugins/cthu-ai-toolkit")
      throw new Error(`Local Claude marketplace is not Toolkit-owned: ${path}`);
  } catch (error) {
    if (toolkitMissing(error))
      throw new Error(`Local Claude marketplace is not Toolkit-owned: ${path}`);
    throw error;
  }
}
async function stageMarketplace(plan, paths, run) {
  const path = claudeCodeMarketplacePath(paths);
  await assertOwnedMarketplace(path);
  await replaceToolkitDirectory(path, async (staging) => {
    await cp2(claudeCodePluginDirectory(plan), join8(staging, "plugins", plan.pluginId), {
      recursive: true
    });
    await writeToolkitFile(join8(staging, ".claude-plugin", "marketplace.json"), toolkitJson({
      name: marketplaceName,
      owner: { name: "CthuTool" },
      plugins: [
        {
          source: `./plugins/${plan.pluginId}`,
          name: plan.pluginId,
          description: "Cthu AI Toolkit"
        }
      ]
    }));
    await cli(run, ["plugin", "validate", staging]);
  });
  return path;
}
async function installClaudeCodeToolkit(plan, paths, run) {
  const marketplace = claudeCodeMarketplacePath(paths);
  const artifact = claudeCodePluginDirectory(plan);
  const destination = `Claude Code user plugin ${pluginId}`;
  try {
    const registered = await registeredMarketplace(run, marketplace);
    const before = await installedPlugin(run);
    if (before && before.scope !== "user")
      throw new Error(`${pluginId} is installed at ${before.scope} scope`);
    await cli(run, ["plugin", "validate", artifact]);
    await stageMarketplace(plan, paths, run);
    if (registered)
      await cli(run, ["plugin", "marketplace", "update", marketplaceName]);
    else
      await cli(run, ["plugin", "marketplace", "add", marketplace]);
    if (!before)
      await cli(run, ["plugin", "install", pluginId, "--scope", "user"]);
    else if (before.version !== plan.version)
      await cli(run, ["plugin", "update", pluginId]);
    else if (Object.values(plan.mcpBindings).some(({ auth }) => auth === "bearer")) {
      if (typeof before.installPath !== "string")
        throw new Error("Claude Code did not report its Toolkit installation path");
      await updateToolkitFiles(artifact, before.installPath, ".claude-plugin/plugin.json", plan.pluginId);
    }
    let after = await installedPlugin(run);
    if (after?.enabled === false) {
      await cli(run, ["plugin", "enable", pluginId, "--scope", "user"]);
      after = await installedPlugin(run);
    }
    if (after?.id !== pluginId || after.version !== plan.version || after.enabled !== true || after.scope !== "user" || Array.isArray(after.errors) && after.errors.length > 0)
      throw new Error(`Claude Code did not report ${pluginId} ${plan.version} as enabled at user scope`);
    return {
      status: "installed",
      version: plan.version,
      artifact,
      destination,
      marketplace
    };
  } catch (error) {
    return {
      status: "failed",
      version: plan.version,
      artifact,
      destination,
      marketplace,
      detail: `${error instanceof Error ? error.message : String(error)}. Check the Claude Code CLI, then retry chc ai-toolkit distribute --target claude-3p.`
    };
  }
}
async function inspectClaudeCodeToolkit(_paths, run) {
  const destination = `Claude Code user plugin ${pluginId}`;
  try {
    const entry = await installedPlugin(run);
    if (!entry)
      return {
        status: "pending_install",
        destination,
        detail: "Run chc ai-toolkit distribute --target claude-3p to install the Code plugin."
      };
    if (entry.scope !== "user" || entry.enabled !== true)
      return {
        status: "pending_install",
        version: typeof entry.version === "string" ? entry.version : undefined,
        destination,
        detail: `Claude Code plugin ${pluginId} is not enabled at user scope. Retry distribution.`
      };
    if (Array.isArray(entry.errors) && entry.errors.length > 0)
      return {
        status: "failed",
        version: typeof entry.version === "string" ? entry.version : undefined,
        destination,
        detail: `Claude Code reports plugin load errors for ${pluginId}. Retry distribution.`
      };
    return {
      status: "installed",
      version: typeof entry.version === "string" ? entry.version : undefined,
      destination
    };
  } catch (error) {
    return {
      status: "failed",
      destination,
      detail: `${error instanceof Error ? error.message : String(error)}. Install or repair the Claude Code CLI, then retry distribution.`
    };
  }
}

// src/infra/ai-toolkit-installers.ts
import { access as access2, chmod, cp as cp4, mkdir as mkdir7, readFile as readFile13, stat as stat5 } from "node:fs/promises";
import { homedir as homedir4 } from "node:os";
import { basename as basename2, dirname as dirname11, isAbsolute as isAbsolute4, join as join14 } from "node:path";
import { pathToFileURL } from "node:url";

// src/domain/codex-plugin-install-manager.ts
import { readFile as readFile8 } from "node:fs/promises";
import { basename, join as join10, resolve as resolve7 } from "node:path";

// src/infra/codex-config-paths.ts
import { existsSync as existsSync3, readFileSync as readFileSync2 } from "node:fs";
import { homedir as homedir2 } from "node:os";
import { dirname as dirname7, isAbsolute as isAbsolute2, join as join9, relative as relative2, resolve as resolve5 } from "node:path";
function createCodexConfigPaths(options = {}) {
  const repoRoot = resolve5(options.repoRoot ?? getDefaultRepoRoot());
  const homeRoot = resolve5(options.homeRoot ?? homedir2());
  const localCodexRoot = resolve5(options.codexHome ?? join9(homeRoot, ".codex"));
  return {
    repoRoot,
    repoCodexRoot: resolve5(repoRoot, "codex"),
    homeRoot,
    localCodexRoot,
    marketplacePath: resolve5(options.marketplace ?? join9(homeRoot, ".agents", "plugins", "marketplace.json")),
    pluginsRoot: resolve5(options.pluginsRoot ?? join9(repoRoot, "codex", "plugins")),
    cacheRoot: resolve5(options.cacheRoot ?? join9(homeRoot, ".codex", "plugins", "cache", "personal"))
  };
}
function assertPathInside(parent, child) {
  const parentPath = resolve5(parent);
  const childPath = resolve5(child);
  const childRelative = relative2(parentPath, childPath);
  if (childRelative.startsWith("..") || isAbsolute2(childRelative)) {
    throw new Error(`Refusing to write outside ${parentPath}: ${childPath}`);
  }
}
function getDefaultRepoRoot() {
  const start = resolve5(process.cwd());
  let current = start;
  while (true) {
    if (isWorkspaceRoot(current)) {
      return current;
    }
    const parent = dirname7(current);
    if (parent === current) {
      return start;
    }
    current = parent;
  }
}
function isWorkspaceRoot(path) {
  if (existsSync3(join9(path, "pnpm-workspace.yaml"))) {
    return true;
  }
  try {
    const pkg = JSON.parse(readFileSync2(join9(path, "package.json"), "utf8"));
    return pkg.name === "cthutool";
  } catch {
    return false;
  }
}

// src/domain/codex-plugin-manager.ts
import { cp as cp3, mkdir as mkdir6, readdir as readdir3, readFile as readFile7, rm as rm3, writeFile as writeFile5 } from "node:fs/promises";
import { dirname as dirname8, isAbsolute as isAbsolute3, relative as relative3, resolve as resolve6 } from "node:path";

class CodexPluginCacheBusyError extends Error {
  cachePath;
  constructor(cachePath, cause) {
    super(`Codex plugin cache is busy: ${cachePath}. Exit Codex completely, then rerun Toolkit distribution to finish syncing.`, { cause });
    this.name = "CodexPluginCacheBusyError";
    this.cachePath = cachePath;
  }
}
async function discoverCodexPlugins(pluginsRoot) {
  let entries;
  try {
    entries = await readdir3(pluginsRoot, { withFileTypes: true });
  } catch {
    return [];
  }
  const plugins = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) {
      continue;
    }
    const root = resolve6(pluginsRoot, entry.name);
    const manifest = await readPluginManifest(root);
    if (!manifest?.name) {
      continue;
    }
    plugins.push({
      name: manifest.name,
      displayName: manifest.displayName ?? manifest.name,
      root,
      marketplacePath: ""
    });
  }
  return plugins.sort((a2, b3) => a2.name.localeCompare(b3.name));
}
async function readMarketplace(marketplacePath) {
  try {
    const raw = await readFile7(marketplacePath, "utf8");
    const parsed = JSON.parse(raw);
    return {
      name: typeof parsed.name === "string" ? parsed.name : "personal",
      interface: parsed.interface && typeof parsed.interface === "object" ? parsed.interface : { displayName: "Personal" },
      plugins: Array.isArray(parsed.plugins) ? parsed.plugins : []
    };
  } catch {
    return {
      name: "personal",
      interface: { displayName: "Personal" },
      plugins: []
    };
  }
}
async function installCodexPlugins(options) {
  const plugins = options.plugins.map((plugin) => ({
    ...plugin,
    marketplacePath: plugin.marketplacePath || toHomeRelativeMarketplacePath(plugin.root, options.homeRoot)
  }));
  const marketplace = await readMarketplace(options.marketplacePath);
  const results = [];
  for (const plugin of plugins) {
    if (!options.selectedNames.includes(plugin.name)) {
      continue;
    }
    const existing = marketplace.plugins.find((p) => p.name === plugin.name);
    const entry = createMarketplaceEntry(plugin);
    if (existing) {
      existing.source = entry.source;
      existing.policy = entry.policy;
      existing.category = entry.category;
      results.push({ name: plugin.name, action: "updated" });
    } else {
      marketplace.plugins.push(entry);
      results.push({ name: plugin.name, action: "installed" });
    }
  }
  await mkdir6(dirname8(options.marketplacePath), { recursive: true });
  await writeFile5(options.marketplacePath, `${JSON.stringify(marketplace, null, 2)}
`, "utf8");
  await enableCodexPlugins(options.configPath, results.map((result) => `${result.name}@personal`));
  return results;
}
async function syncCodexPluginCache(options, dependencies = {}) {
  const version = options.bumpPatch ? await bumpPluginPatchVersion(options.plugin.root) : await readPluginVersion(options.plugin.root);
  const cacheRoot = resolve6(options.cacheRoot);
  const pluginCacheRoot = resolve6(cacheRoot, options.plugin.name);
  const versionCacheRoot = resolve6(pluginCacheRoot, version);
  assertPathInside2(cacheRoot, pluginCacheRoot);
  assertPathInside2(pluginCacheRoot, versionCacheRoot);
  try {
    await mkdir6(cacheRoot, { recursive: true });
    if (dependencies.removeExistingCache) {
      await dependencies.removeExistingCache(pluginCacheRoot);
    } else {
      await rm3(pluginCacheRoot, { recursive: true, force: true });
    }
    await mkdir6(pluginCacheRoot, { recursive: true });
    await cp3(options.plugin.root, versionCacheRoot, {
      recursive: true,
      force: true
    });
    await normalizePluginHookCommands(versionCacheRoot, options.plugin.root);
    await normalizePluginMcpServers(versionCacheRoot);
  } catch (error) {
    if (isBusyFileError(error)) {
      throw new CodexPluginCacheBusyError(typeof error.path === "string" && error.path.length > 0 ? error.path : pluginCacheRoot, error);
    }
    throw error;
  }
  return {
    name: options.plugin.name,
    version,
    action: "synced"
  };
}
function isBusyFileError(error) {
  return !!error && typeof error === "object" && "code" in error && error.code === "EBUSY";
}
function createMarketplaceEntry(plugin) {
  return {
    name: plugin.name,
    source: {
      source: "local",
      path: plugin.marketplacePath
    },
    policy: {
      installation: "AVAILABLE",
      authentication: "ON_INSTALL"
    },
    category: "Productivity"
  };
}
function toHomeRelativeMarketplacePath(pluginRoot, homeRoot) {
  const absolutePluginRoot = resolve6(pluginRoot);
  const absoluteHomeRoot = resolve6(homeRoot);
  const homeRelative = relative3(absoluteHomeRoot, absolutePluginRoot);
  if (!homeRelative.startsWith("..") && !isAbsolute3(homeRelative)) {
    return `./${homeRelative.replaceAll("\\", "/")}`;
  }
  return absolutePluginRoot.replaceAll("\\", "/");
}
async function bumpPluginPatchVersion(pluginRoot) {
  const manifestPath = resolve6(pluginRoot, ".codex-plugin", "plugin.json");
  const manifest = JSON.parse(await readFile7(manifestPath, "utf8"));
  const nextVersion = incrementPatchVersion(typeof manifest.version === "string" ? manifest.version : "0.0.0");
  manifest.version = nextVersion;
  await writeJsonFile(manifestPath, manifest);
  const packageJsonPath = resolve6(pluginRoot, "package.json");
  try {
    const packageJson = JSON.parse(await readFile7(packageJsonPath, "utf8"));
    packageJson.version = nextVersion;
    await writeJsonFile(packageJsonPath, packageJson);
  } catch {}
  return nextVersion;
}
function incrementPatchVersion(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!match) {
    throw new Error(`Unsupported plugin version: ${version}`);
  }
  const major = Number(match[1]);
  const minor = Number(match[2]);
  const patch = Number(match[3]) + 1;
  return `${major}.${minor}.${patch}`;
}
async function readPluginVersion(pluginRoot) {
  const raw = await readFile7(resolve6(pluginRoot, ".codex-plugin", "plugin.json"), "utf8");
  const parsed = JSON.parse(raw);
  if (typeof parsed.version !== "string" || parsed.version.trim() === "") {
    throw new Error(`Plugin manifest is missing a version: ${pluginRoot}`);
  }
  return parsed.version;
}
async function writeJsonFile(path, value) {
  await writeFile5(path, `${JSON.stringify(value, null, 2)}
`, "utf8");
}
async function enableCodexPlugins(configPath, pluginIds) {
  if (pluginIds.length === 0) {
    return;
  }
  let raw;
  try {
    raw = await readFile7(configPath, "utf8");
  } catch {
    raw = "";
  }
  let lines = raw.length > 0 ? raw.split(/\r?\n/) : [];
  if (lines.length > 0 && lines.at(-1) === "") {
    lines = lines.slice(0, -1);
  }
  for (const pluginId2 of pluginIds) {
    lines = upsertEnabledPluginSection(lines, pluginId2);
  }
  const newline = raw.includes(`\r
`) ? `\r
` : `
`;
  const updated2 = `${lines.join(newline)}${newline}`;
  if (updated2 === raw)
    return;
  await mkdir6(dirname8(configPath), { recursive: true });
  await writeFile5(configPath, updated2, "utf8");
}
function upsertEnabledPluginSection(lines, pluginId2) {
  const heading = `[plugins."${escapeTomlString(pluginId2)}"]`;
  const start = lines.findIndex((line) => line.trim() === heading);
  if (start === -1) {
    return [
      ...lines,
      ...lines.length > 0 ? [""] : [],
      heading,
      "enabled = true"
    ];
  }
  let end = lines.length;
  for (let index = start + 1;index < lines.length; index += 1) {
    if (/^\s*\[/.test(lines[index] ?? "")) {
      end = index;
      break;
    }
  }
  const enabledIndex = lines.findIndex((line, index) => index > start && index < end && /^\s*enabled\s*=/.test(line));
  const next = [...lines];
  if (enabledIndex === -1) {
    next.splice(start + 1, 0, "enabled = true");
  } else {
    next[enabledIndex] = "enabled = true";
  }
  return next;
}
function escapeTomlString(value) {
  return value.replaceAll("\\", "\\\\").replaceAll('"', "\\\"");
}
async function normalizePluginHookCommands(runtimePluginRoot, sourcePluginRoot) {
  const hooksPath = resolve6(runtimePluginRoot, "hooks", "hooks.json");
  let raw;
  try {
    raw = await readFile7(hooksPath, "utf8");
  } catch {
    return;
  }
  const normalizedRoot = resolve6(sourcePluginRoot).replaceAll("\\", "/");
  await writeFile5(hooksPath, raw.replaceAll("<PLUGIN_ROOT>", normalizedRoot), "utf8");
}
async function normalizePluginMcpServers(runtimePluginRoot) {
  const mcpPath = resolve6(runtimePluginRoot, ".mcp.json");
  let raw;
  try {
    raw = await readFile7(mcpPath, "utf8");
  } catch {
    return;
  }
  const parsed = JSON.parse(raw);
  if (!parsed.mcpServers || typeof parsed.mcpServers !== "object") {
    return;
  }
  const normalizedRoot = resolve6(runtimePluginRoot).replaceAll("\\", "/");
  let changed = false;
  for (const [name, server] of Object.entries(parsed.mcpServers)) {
    if (!server || typeof server !== "object" || Array.isArray(server)) {
      continue;
    }
    const normalizedServer = server;
    if (typeof normalizedServer.url === "string")
      continue;
    if (typeof normalizedServer.cwd !== "string") {
      normalizedServer.cwd = normalizedRoot;
      changed = true;
    } else if (normalizedServer.cwd.includes("<PLUGIN_ROOT>")) {
      normalizedServer.cwd = normalizedServer.cwd.replaceAll("<PLUGIN_ROOT>", normalizedRoot);
      changed = true;
    }
    parsed.mcpServers[name] = normalizedServer;
  }
  if (changed) {
    await writeJsonFile(mcpPath, parsed);
  }
}
function assertPathInside2(parent, child) {
  const parentPath = resolve6(parent);
  const childPath = resolve6(child);
  const childRelative = relative3(parentPath, childPath);
  if (childRelative.startsWith("..") || isAbsolute3(childRelative)) {
    throw new Error(`Refusing to write outside ${parentPath}: ${childPath}`);
  }
}
async function readPluginManifest(pluginRoot) {
  try {
    const raw = await readFile7(resolve6(pluginRoot, ".codex-plugin", "plugin.json"), "utf8");
    const parsed = JSON.parse(raw);
    if (typeof parsed.name !== "string" || parsed.name.trim().length === 0) {
      return;
    }
    const displayName = parsed.interface?.displayName;
    return {
      name: parsed.name,
      displayName: typeof displayName === "string" ? displayName : undefined
    };
  } catch {
    return;
  }
}

// src/domain/codex-plugin-install-manager.ts
async function installRepositoryCodexPlugins(paths) {
  const plugins = await discoverEnabledRepositoryCodexPlugins(paths);
  const selectedNames = plugins.map((plugin) => plugin.name);
  const installedPlugins = await installCodexPlugins({
    homeRoot: paths.homeRoot,
    configPath: join10(paths.localCodexRoot, "config.toml"),
    marketplacePath: paths.marketplacePath,
    plugins,
    selectedNames
  });
  const syncedPluginCaches = await Promise.all(plugins.map((plugin) => syncCodexPluginCache({ cacheRoot: paths.cacheRoot, plugin })));
  return { installedPlugins, syncedPluginCaches };
}
async function discoverEnabledRepositoryCodexPlugins(paths) {
  const manifest = await readPluginManifest2(paths.repoCodexRoot);
  const discovered = await discoverCodexPlugins(paths.pluginsRoot);
  const disabledNames = new Set(manifest.plugins.filter((plugin) => plugin.enabled === false).map((plugin) => plugin.name));
  const configured = manifest.plugins.filter((plugin) => plugin.enabled && plugin.source === "repo");
  const configuredNames = new Set(configured.map((plugin) => plugin.name));
  return Promise.all([
    ...configured.map(async (entry) => {
      const root = resolve7(paths.repoRoot, entry.path);
      assertPathInside(paths.repoCodexRoot, root);
      return {
        name: entry.name,
        displayName: await readPluginDisplayName(root),
        root,
        marketplacePath: ""
      };
    }),
    ...discovered.filter((plugin) => !configuredNames.has(plugin.name) && !disabledNames.has(plugin.name))
  ]);
}
async function readPluginManifest2(repoCodexRoot) {
  const path = join10(repoCodexRoot, "plugins.manifest.json");
  try {
    const value = JSON.parse(await readFile8(path, "utf8"));
    if (!isRecord(value) || value.version !== 1 || !Array.isArray(value.plugins)) {
      throw new Error("expected version 1 and a plugins array");
    }
    return {
      version: 1,
      plugins: value.plugins.map((entry, index) => validatePluginManifestEntry(entry, index))
    };
  } catch (error) {
    if (isMissingFileError(error)) {
      return { version: 1, plugins: [] };
    }
    throw new Error(`Invalid Codex plugins manifest: ${path}`, {
      cause: error
    });
  }
}
function validatePluginManifestEntry(value, index) {
  if (!isRecord(value) || typeof value.name !== "string" || typeof value.source !== "string" || typeof value.path !== "string" || typeof value.enabled !== "boolean") {
    throw new Error(`Invalid Codex plugin manifest entry at index ${index}.`);
  }
  return {
    name: value.name,
    source: value.source,
    path: value.path,
    enabled: value.enabled
  };
}
async function readPluginDisplayName(root) {
  try {
    const value = JSON.parse(await readFile8(join10(root, ".codex-plugin", "plugin.json"), "utf8"));
    return typeof value.interface?.displayName === "string" ? value.interface.displayName : basename(root);
  } catch {
    return basename(root);
  }
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isMissingFileError(error) {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

// src/infra/ai-toolkit-hermes-hooks.ts
import { readFile as readFile9, realpath as realpath2, stat as stat3 } from "node:fs/promises";
import { dirname as dirname9, join as join11 } from "node:path";
var eventPath = ["hooks", "pre_llm_call"];
function quotePosixArg(value) {
  return `'${value.replaceAll("'", `'"'"'`)}'`;
}
function quoteHookPath(value) {
  return process.platform === "win32" ? `"${value}"` : quotePosixArg(value);
}
async function configureHermesToolkitHooks(plan) {
  const expectedPath = join11(dirname9(dirname9(plan.destination)), "config.yaml");
  let configPath = expectedPath;
  let original = "";
  let mode = 384;
  try {
    configPath = await realpath2(expectedPath);
    original = await readFile9(configPath, "utf8");
    mode = (await stat3(configPath)).mode & 511;
  } catch (error) {
    if (!toolkitMissing(error))
      throw error;
    if (!plan.hooks.length)
      return;
  }
  const document = $parseDocument(original);
  if (document.errors.length || document.contents && !$isMap(document.contents))
    throw new Error(`Review the Hermes profile YAML before updating Toolkit hooks: ${configPath}`);
  const root = document.get("hooks", true);
  const entries = document.getIn(eventPath, true);
  if (root !== undefined && !$isMap(root) || entries !== undefined && !$isSeq(entries))
    throw new Error(`Review hooks.pre_llm_call in the Hermes profile: ${configPath}`);
  const hooksDirectory = join11(plan.destination, "hooks");
  const normalized = hooksDirectory.replaceAll("\\", "/");
  const pathPrefix = process.platform === "win32" ? normalized : hooksDirectory;
  const commandPrefix = `node ${quoteHookPath(`${pathPrefix}/`).slice(0, -1)}`;
  const endQuote = process.platform === "win32" ? '"' : "'";
  const legacyPrefix = `node ${quotePosixArg(normalized)}/`;
  const desired = new Map(plan.hooks.map(({ entry }) => {
    const relativeEntry = entry.slice("hooks/".length);
    return [relativeEntry, `${commandPrefix}${relativeEntry}${endQuote}`];
  }));
  let changed = false;
  if ($isSeq(entries)) {
    for (let index = 0;index < entries.items.length; ) {
      const item = entries.get(index);
      const command = $isMap(item) ? item.get("command") : toolkitRecord(item)?.command;
      const relativeEntry = typeof command === "string" && command.startsWith(commandPrefix) && command.endsWith(endQuote) ? command.slice(commandPrefix.length, -1) : typeof command === "string" && command.startsWith(legacyPrefix) ? command.slice(legacyPrefix.length) : "";
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*\/hermes\.mjs$/.test(relativeEntry)) {
        index++;
        continue;
      }
      const replacement = desired.get(relativeEntry);
      if (replacement && $isMap(item)) {
        if (command !== replacement) {
          item.set("command", replacement);
          changed = true;
        }
        desired.delete(relativeEntry);
        index++;
      } else {
        entries.delete(index);
        changed = true;
      }
    }
  }
  for (const command of desired.values()) {
    const entry = { command, timeout: 5 };
    if (document.hasIn(eventPath))
      document.addIn(eventPath, entry);
    else
      document.setIn(eventPath, [entry]);
    changed = true;
  }
  if (changed) {
    const next = document.toString({ lineWidth: 0 });
    await writeToolkitFile(configPath, original.includes(`\r
`) ? next.replaceAll(`
`, `\r
`) : next, mode);
  }
}

// src/infra/ai-toolkit-hermes-mcp.ts
import { readFile as readFile10, realpath as realpath3, stat as stat4 } from "node:fs/promises";
import { dirname as dirname10, join as join12 } from "node:path";
async function configureHermesToolkitCredential(plan) {
  const apiKey = Object.values(plan.mcpBindings).find(({ auth }) => auth === "bearer")?.apiKey;
  if (!apiKey)
    return;
  const expectedPath = join12(dirname10(dirname10(plan.destination)), ".env");
  let path = expectedPath;
  let original = "";
  try {
    path = await realpath3(expectedPath);
    original = await readFile10(path, "utf8");
  } catch (error) {
    if (!toolkitMissing(error))
      throw error;
  }
  const eol = original.includes(`\r
`) ? `\r
` : `
`;
  const assignment = `${hermesObsidianKeyEnv}=${apiKey}`;
  const setting = new RegExp(`^\\s*(?:export\\s+)?${hermesObsidianKeyEnv}\\s*=`);
  const lines = original.split(/\r?\n/);
  const matches = lines.filter((line) => setting.test(line));
  if (matches.length === 1 && matches[0] === assignment)
    return;
  const retained = lines.filter((line) => !setting.test(line));
  if (retained.at(-1) === "")
    retained.pop();
  await writeToolkitFile(path, [...retained, assignment, ""].join(eol), 384);
}
async function configureHermesToolkitMcp(plan, replaceExisting = new Set) {
  const servers = Object.entries(plan.mcpBindings).filter(([, binding]) => binding.auth === "oauth");
  if (!servers.length)
    return [];
  const expectedPath = join12(dirname10(dirname10(plan.destination)), "config.yaml");
  let configPath = expectedPath;
  let original = "";
  let mode = 384;
  try {
    configPath = await realpath3(expectedPath);
    original = await readFile10(configPath, "utf8");
    mode = (await stat4(configPath)).mode & 511;
  } catch (error) {
    if (!toolkitMissing(error))
      throw error;
  }
  const document = $parseDocument(original);
  const root = document.get("mcp_servers", true);
  if (document.errors.length || document.contents && !$isMap(document.contents) || root !== undefined && !$isMap(root))
    throw new Error(`Review the Hermes MCP configuration: ${configPath}`);
  const conflicts = servers.flatMap(([name, binding]) => {
    const current = document.getIn(["mcp_servers", name], true);
    if (current === undefined || replaceExisting.has(name))
      return [];
    return $isMap(current) && current.get("url") === binding.url && current.get("auth") === "oauth" ? [] : [name];
  });
  if (conflicts.length)
    return conflicts;
  let changed = false;
  for (const [name, binding] of servers) {
    if (document.hasIn(["mcp_servers", name]) && !replaceExisting.has(name))
      continue;
    if (!document.has("mcp_servers"))
      document.set("mcp_servers", document.createNode({}));
    document.setIn(["mcp_servers", name], {
      url: binding.url,
      auth: "oauth"
    });
    changed = true;
  }
  if (changed) {
    const next = document.toString({ lineWidth: 0 });
    await writeToolkitFile(configPath, original.includes(`\r
`) ? next.replaceAll(`
`, `\r
`) : next, mode);
  }
  return [];
}

// src/infra/codex-toolkit-mcp-policy.ts
import { readFile as readFile11 } from "node:fs/promises";

// ../../node_modules/.pnpm/smol-toml@1.6.1/node_modules/smol-toml/dist/error.js
/*!
 * Copyright (c) Squirrel Chat et al., All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the
 *    documentation and/or other materials provided with the distribution.
 * 3. Neither the name of the copyright holder nor the names of its contributors
 *    may be used to endorse or promote products derived from this software without
 *    specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
 * ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
 * WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */
function getLineColFromPtr(string, ptr) {
  let lines = string.slice(0, ptr).split(/\r\n|\n|\r/g);
  return [lines.length, lines.pop().length + 1];
}
function makeCodeBlock(string, line, column) {
  let lines = string.split(/\r\n|\n|\r/g);
  let codeblock = "";
  let numberLen = (Math.log10(line + 1) | 0) + 1;
  for (let i3 = line - 1;i3 <= line + 1; i3++) {
    let l2 = lines[i3 - 1];
    if (!l2)
      continue;
    codeblock += i3.toString().padEnd(numberLen, " ");
    codeblock += ":  ";
    codeblock += l2;
    codeblock += `
`;
    if (i3 === line) {
      codeblock += " ".repeat(numberLen + column + 2);
      codeblock += `^
`;
    }
  }
  return codeblock;
}

class TomlError extends Error {
  line;
  column;
  codeblock;
  constructor(message, options) {
    const [line, column] = getLineColFromPtr(options.toml, options.ptr);
    const codeblock = makeCodeBlock(options.toml, line, column);
    super(`Invalid TOML document: ${message}

${codeblock}`, options);
    this.line = line;
    this.column = column;
    this.codeblock = codeblock;
  }
}

// ../../node_modules/.pnpm/smol-toml@1.6.1/node_modules/smol-toml/dist/util.js
/*!
 * Copyright (c) Squirrel Chat et al., All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the
 *    documentation and/or other materials provided with the distribution.
 * 3. Neither the name of the copyright holder nor the names of its contributors
 *    may be used to endorse or promote products derived from this software without
 *    specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
 * ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
 * WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */
function isEscaped(str, ptr) {
  let i3 = 0;
  while (str[ptr - ++i3] === "\\")
    ;
  return --i3 && i3 % 2;
}
function indexOfNewline(str, start = 0, end = str.length) {
  let idx = str.indexOf(`
`, start);
  if (str[idx - 1] === "\r")
    idx--;
  return idx <= end ? idx : -1;
}
function skipComment(str, ptr) {
  for (let i3 = ptr;i3 < str.length; i3++) {
    let c3 = str[i3];
    if (c3 === `
`)
      return i3;
    if (c3 === "\r" && str[i3 + 1] === `
`)
      return i3 + 1;
    if (c3 < " " && c3 !== "\t" || c3 === "") {
      throw new TomlError("control characters are not allowed in comments", {
        toml: str,
        ptr
      });
    }
  }
  return str.length;
}
function skipVoid(str, ptr, banNewLines, banComments) {
  let c3;
  while (true) {
    while ((c3 = str[ptr]) === " " || c3 === "\t" || !banNewLines && (c3 === `
` || c3 === "\r" && str[ptr + 1] === `
`))
      ptr++;
    if (banComments || c3 !== "#")
      break;
    ptr = skipComment(str, ptr);
  }
  return ptr;
}
function skipUntil(str, ptr, sep3, end, banNewLines = false) {
  if (!end) {
    ptr = indexOfNewline(str, ptr);
    return ptr < 0 ? str.length : ptr;
  }
  for (let i3 = ptr;i3 < str.length; i3++) {
    let c3 = str[i3];
    if (c3 === "#") {
      i3 = indexOfNewline(str, i3);
    } else if (c3 === sep3) {
      return i3 + 1;
    } else if (c3 === end || banNewLines && (c3 === `
` || c3 === "\r" && str[i3 + 1] === `
`)) {
      return i3;
    }
  }
  throw new TomlError("cannot find end of structure", {
    toml: str,
    ptr
  });
}
function getStringEnd(str, seek) {
  let first = str[seek];
  let target = first === str[seek + 1] && str[seek + 1] === str[seek + 2] ? str.slice(seek, seek + 3) : first;
  seek += target.length - 1;
  do
    seek = str.indexOf(target, ++seek);
  while (seek > -1 && first !== "'" && isEscaped(str, seek));
  if (seek > -1) {
    seek += target.length;
    if (target.length > 1) {
      if (str[seek] === first)
        seek++;
      if (str[seek] === first)
        seek++;
    }
  }
  return seek;
}

// ../../node_modules/.pnpm/smol-toml@1.6.1/node_modules/smol-toml/dist/date.js
/*!
 * Copyright (c) Squirrel Chat et al., All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the
 *    documentation and/or other materials provided with the distribution.
 * 3. Neither the name of the copyright holder nor the names of its contributors
 *    may be used to endorse or promote products derived from this software without
 *    specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
 * ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
 * WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */
var DATE_TIME_RE = /^(\d{4}-\d{2}-\d{2})?[T ]?(?:(\d{2}):\d{2}(?::\d{2}(?:\.\d+)?)?)?(Z|[-+]\d{2}:\d{2})?$/i;

class TomlDate extends Date {
  #hasDate = false;
  #hasTime = false;
  #offset = null;
  constructor(date) {
    let hasDate = true;
    let hasTime = true;
    let offset = "Z";
    if (typeof date === "string") {
      let match = date.match(DATE_TIME_RE);
      if (match) {
        if (!match[1]) {
          hasDate = false;
          date = `0000-01-01T${date}`;
        }
        hasTime = !!match[2];
        hasTime && date[10] === " " && (date = date.replace(" ", "T"));
        if (match[2] && +match[2] > 23) {
          date = "";
        } else {
          offset = match[3] || null;
          date = date.toUpperCase();
          if (!offset && hasTime)
            date += "Z";
        }
      } else {
        date = "";
      }
    }
    super(date);
    if (!isNaN(this.getTime())) {
      this.#hasDate = hasDate;
      this.#hasTime = hasTime;
      this.#offset = offset;
    }
  }
  isDateTime() {
    return this.#hasDate && this.#hasTime;
  }
  isLocal() {
    return !this.#hasDate || !this.#hasTime || !this.#offset;
  }
  isDate() {
    return this.#hasDate && !this.#hasTime;
  }
  isTime() {
    return this.#hasTime && !this.#hasDate;
  }
  isValid() {
    return this.#hasDate || this.#hasTime;
  }
  toISOString() {
    let iso = super.toISOString();
    if (this.isDate())
      return iso.slice(0, 10);
    if (this.isTime())
      return iso.slice(11, 23);
    if (this.#offset === null)
      return iso.slice(0, -1);
    if (this.#offset === "Z")
      return iso;
    let offset = +this.#offset.slice(1, 3) * 60 + +this.#offset.slice(4, 6);
    offset = this.#offset[0] === "-" ? offset : -offset;
    let offsetDate = new Date(this.getTime() - offset * 60000);
    return offsetDate.toISOString().slice(0, -1) + this.#offset;
  }
  static wrapAsOffsetDateTime(jsDate, offset = "Z") {
    let date = new TomlDate(jsDate);
    date.#offset = offset;
    return date;
  }
  static wrapAsLocalDateTime(jsDate) {
    let date = new TomlDate(jsDate);
    date.#offset = null;
    return date;
  }
  static wrapAsLocalDate(jsDate) {
    let date = new TomlDate(jsDate);
    date.#hasTime = false;
    date.#offset = null;
    return date;
  }
  static wrapAsLocalTime(jsDate) {
    let date = new TomlDate(jsDate);
    date.#hasDate = false;
    date.#offset = null;
    return date;
  }
}

// ../../node_modules/.pnpm/smol-toml@1.6.1/node_modules/smol-toml/dist/primitive.js
/*!
 * Copyright (c) Squirrel Chat et al., All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the
 *    documentation and/or other materials provided with the distribution.
 * 3. Neither the name of the copyright holder nor the names of its contributors
 *    may be used to endorse or promote products derived from this software without
 *    specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
 * ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
 * WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */
var INT_REGEX = /^((0x[0-9a-fA-F](_?[0-9a-fA-F])*)|(([+-]|0[ob])?\d(_?\d)*))$/;
var FLOAT_REGEX = /^[+-]?\d(_?\d)*(\.\d(_?\d)*)?([eE][+-]?\d(_?\d)*)?$/;
var LEADING_ZERO = /^[+-]?0[0-9_]/;
var ESCAPE_REGEX = /^[0-9a-f]{2,8}$/i;
var ESC_MAP = {
  b: "\b",
  t: "\t",
  n: `
`,
  f: "\f",
  r: "\r",
  e: "\x1B",
  '"': '"',
  "\\": "\\"
};
function parseString(str, ptr = 0, endPtr = str.length) {
  let isLiteral = str[ptr] === "'";
  let isMultiline = str[ptr++] === str[ptr] && str[ptr] === str[ptr + 1];
  if (isMultiline) {
    endPtr -= 2;
    if (str[ptr += 2] === "\r")
      ptr++;
    if (str[ptr] === `
`)
      ptr++;
  }
  let tmp = 0;
  let isEscape;
  let parsed = "";
  let sliceStart = ptr;
  while (ptr < endPtr - 1) {
    let c3 = str[ptr++];
    if (c3 === `
` || c3 === "\r" && str[ptr] === `
`) {
      if (!isMultiline) {
        throw new TomlError("newlines are not allowed in strings", {
          toml: str,
          ptr: ptr - 1
        });
      }
    } else if (c3 < " " && c3 !== "\t" || c3 === "") {
      throw new TomlError("control characters are not allowed in strings", {
        toml: str,
        ptr: ptr - 1
      });
    }
    if (isEscape) {
      isEscape = false;
      if (c3 === "x" || c3 === "u" || c3 === "U") {
        let code = str.slice(ptr, ptr += c3 === "x" ? 2 : c3 === "u" ? 4 : 8);
        if (!ESCAPE_REGEX.test(code)) {
          throw new TomlError("invalid unicode escape", {
            toml: str,
            ptr: tmp
          });
        }
        try {
          parsed += String.fromCodePoint(parseInt(code, 16));
        } catch {
          throw new TomlError("invalid unicode escape", {
            toml: str,
            ptr: tmp
          });
        }
      } else if (isMultiline && (c3 === `
` || c3 === " " || c3 === "\t" || c3 === "\r")) {
        ptr = skipVoid(str, ptr - 1, true);
        if (str[ptr] !== `
` && str[ptr] !== "\r") {
          throw new TomlError("invalid escape: only line-ending whitespace may be escaped", {
            toml: str,
            ptr: tmp
          });
        }
        ptr = skipVoid(str, ptr);
      } else if (c3 in ESC_MAP) {
        parsed += ESC_MAP[c3];
      } else {
        throw new TomlError("unrecognized escape sequence", {
          toml: str,
          ptr: tmp
        });
      }
      sliceStart = ptr;
    } else if (!isLiteral && c3 === "\\") {
      tmp = ptr - 1;
      isEscape = true;
      parsed += str.slice(sliceStart, tmp);
    }
  }
  return parsed + str.slice(sliceStart, endPtr - 1);
}
function parseValue(value, toml, ptr, integersAsBigInt) {
  if (value === "true")
    return true;
  if (value === "false")
    return false;
  if (value === "-inf")
    return -Infinity;
  if (value === "inf" || value === "+inf")
    return Infinity;
  if (value === "nan" || value === "+nan" || value === "-nan")
    return NaN;
  if (value === "-0")
    return integersAsBigInt ? 0n : 0;
  let isInt = INT_REGEX.test(value);
  if (isInt || FLOAT_REGEX.test(value)) {
    if (LEADING_ZERO.test(value)) {
      throw new TomlError("leading zeroes are not allowed", {
        toml,
        ptr
      });
    }
    value = value.replace(/_/g, "");
    let numeric = +value;
    if (isNaN(numeric)) {
      throw new TomlError("invalid number", {
        toml,
        ptr
      });
    }
    if (isInt) {
      if ((isInt = !Number.isSafeInteger(numeric)) && !integersAsBigInt) {
        throw new TomlError("integer value cannot be represented losslessly", {
          toml,
          ptr
        });
      }
      if (isInt || integersAsBigInt === true)
        numeric = BigInt(value);
    }
    return numeric;
  }
  const date = new TomlDate(value);
  if (!date.isValid()) {
    throw new TomlError("invalid value", {
      toml,
      ptr
    });
  }
  return date;
}

// ../../node_modules/.pnpm/smol-toml@1.6.1/node_modules/smol-toml/dist/extract.js
/*!
 * Copyright (c) Squirrel Chat et al., All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the
 *    documentation and/or other materials provided with the distribution.
 * 3. Neither the name of the copyright holder nor the names of its contributors
 *    may be used to endorse or promote products derived from this software without
 *    specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
 * ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
 * WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */
function sliceAndTrimEndOf(str, startPtr, endPtr) {
  let value = str.slice(startPtr, endPtr);
  let commentIdx = value.indexOf("#");
  if (commentIdx > -1) {
    skipComment(str, commentIdx);
    value = value.slice(0, commentIdx);
  }
  return [value.trimEnd(), commentIdx];
}
function extractValue(str, ptr, end, depth, integersAsBigInt) {
  if (depth === 0) {
    throw new TomlError("document contains excessively nested structures. aborting.", {
      toml: str,
      ptr
    });
  }
  let c3 = str[ptr];
  if (c3 === "[" || c3 === "{") {
    let [value, endPtr2] = c3 === "[" ? parseArray(str, ptr, depth, integersAsBigInt) : parseInlineTable(str, ptr, depth, integersAsBigInt);
    if (end) {
      endPtr2 = skipVoid(str, endPtr2);
      if (str[endPtr2] === ",")
        endPtr2++;
      else if (str[endPtr2] !== end) {
        throw new TomlError("expected comma or end of structure", {
          toml: str,
          ptr: endPtr2
        });
      }
    }
    return [value, endPtr2];
  }
  let endPtr;
  if (c3 === '"' || c3 === "'") {
    endPtr = getStringEnd(str, ptr);
    let parsed = parseString(str, ptr, endPtr);
    if (end) {
      endPtr = skipVoid(str, endPtr);
      if (str[endPtr] && str[endPtr] !== "," && str[endPtr] !== end && str[endPtr] !== `
` && str[endPtr] !== "\r") {
        throw new TomlError("unexpected character encountered", {
          toml: str,
          ptr: endPtr
        });
      }
      endPtr += +(str[endPtr] === ",");
    }
    return [parsed, endPtr];
  }
  endPtr = skipUntil(str, ptr, ",", end);
  let slice = sliceAndTrimEndOf(str, ptr, endPtr - +(str[endPtr - 1] === ","));
  if (!slice[0]) {
    throw new TomlError("incomplete key-value declaration: no value specified", {
      toml: str,
      ptr
    });
  }
  if (end && slice[1] > -1) {
    endPtr = skipVoid(str, ptr + slice[1]);
    endPtr += +(str[endPtr] === ",");
  }
  return [
    parseValue(slice[0], str, ptr, integersAsBigInt),
    endPtr
  ];
}

// ../../node_modules/.pnpm/smol-toml@1.6.1/node_modules/smol-toml/dist/struct.js
/*!
 * Copyright (c) Squirrel Chat et al., All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the
 *    documentation and/or other materials provided with the distribution.
 * 3. Neither the name of the copyright holder nor the names of its contributors
 *    may be used to endorse or promote products derived from this software without
 *    specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
 * ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
 * WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */
var KEY_PART_RE = /^[a-zA-Z0-9-_]+[ \t]*$/;
function parseKey(str, ptr, end = "=") {
  let dot = ptr - 1;
  let parsed = [];
  let endPtr = str.indexOf(end, ptr);
  if (endPtr < 0) {
    throw new TomlError("incomplete key-value: cannot find end of key", {
      toml: str,
      ptr
    });
  }
  do {
    let c3 = str[ptr = ++dot];
    if (c3 !== " " && c3 !== "\t") {
      if (c3 === '"' || c3 === "'") {
        if (c3 === str[ptr + 1] && c3 === str[ptr + 2]) {
          throw new TomlError("multiline strings are not allowed in keys", {
            toml: str,
            ptr
          });
        }
        let eos = getStringEnd(str, ptr);
        if (eos < 0) {
          throw new TomlError("unfinished string encountered", {
            toml: str,
            ptr
          });
        }
        dot = str.indexOf(".", eos);
        let strEnd = str.slice(eos, dot < 0 || dot > endPtr ? endPtr : dot);
        let newLine = indexOfNewline(strEnd);
        if (newLine > -1) {
          throw new TomlError("newlines are not allowed in keys", {
            toml: str,
            ptr: ptr + dot + newLine
          });
        }
        if (strEnd.trimStart()) {
          throw new TomlError("found extra tokens after the string part", {
            toml: str,
            ptr: eos
          });
        }
        if (endPtr < eos) {
          endPtr = str.indexOf(end, eos);
          if (endPtr < 0) {
            throw new TomlError("incomplete key-value: cannot find end of key", {
              toml: str,
              ptr
            });
          }
        }
        parsed.push(parseString(str, ptr, eos));
      } else {
        dot = str.indexOf(".", ptr);
        let part = str.slice(ptr, dot < 0 || dot > endPtr ? endPtr : dot);
        if (!KEY_PART_RE.test(part)) {
          throw new TomlError("only letter, numbers, dashes and underscores are allowed in keys", {
            toml: str,
            ptr
          });
        }
        parsed.push(part.trimEnd());
      }
    }
  } while (dot + 1 && dot < endPtr);
  return [parsed, skipVoid(str, endPtr + 1, true, true)];
}
function parseInlineTable(str, ptr, depth, integersAsBigInt) {
  let res = {};
  let seen = new Set;
  let c3;
  ptr++;
  while ((c3 = str[ptr++]) !== "}" && c3) {
    if (c3 === ",") {
      throw new TomlError("expected value, found comma", {
        toml: str,
        ptr: ptr - 1
      });
    } else if (c3 === "#")
      ptr = skipComment(str, ptr);
    else if (c3 !== " " && c3 !== "\t" && c3 !== `
` && c3 !== "\r") {
      let k2;
      let t2 = res;
      let hasOwn = false;
      let [key, keyEndPtr] = parseKey(str, ptr - 1);
      for (let i3 = 0;i3 < key.length; i3++) {
        if (i3)
          t2 = hasOwn ? t2[k2] : t2[k2] = {};
        k2 = key[i3];
        if ((hasOwn = Object.hasOwn(t2, k2)) && (typeof t2[k2] !== "object" || seen.has(t2[k2]))) {
          throw new TomlError("trying to redefine an already defined value", {
            toml: str,
            ptr
          });
        }
        if (!hasOwn && k2 === "__proto__") {
          Object.defineProperty(t2, k2, { enumerable: true, configurable: true, writable: true });
        }
      }
      if (hasOwn) {
        throw new TomlError("trying to redefine an already defined value", {
          toml: str,
          ptr
        });
      }
      let [value, valueEndPtr] = extractValue(str, keyEndPtr, "}", depth - 1, integersAsBigInt);
      seen.add(value);
      t2[k2] = value;
      ptr = valueEndPtr;
    }
  }
  if (!c3) {
    throw new TomlError("unfinished table encountered", {
      toml: str,
      ptr
    });
  }
  return [res, ptr];
}
function parseArray(str, ptr, depth, integersAsBigInt) {
  let res = [];
  let c3;
  ptr++;
  while ((c3 = str[ptr++]) !== "]" && c3) {
    if (c3 === ",") {
      throw new TomlError("expected value, found comma", {
        toml: str,
        ptr: ptr - 1
      });
    } else if (c3 === "#")
      ptr = skipComment(str, ptr);
    else if (c3 !== " " && c3 !== "\t" && c3 !== `
` && c3 !== "\r") {
      let e2 = extractValue(str, ptr - 1, "]", depth - 1, integersAsBigInt);
      res.push(e2[0]);
      ptr = e2[1];
    }
  }
  if (!c3) {
    throw new TomlError("unfinished array encountered", {
      toml: str,
      ptr
    });
  }
  return [res, ptr];
}

// ../../node_modules/.pnpm/smol-toml@1.6.1/node_modules/smol-toml/dist/parse.js
/*!
 * Copyright (c) Squirrel Chat et al., All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the
 *    documentation and/or other materials provided with the distribution.
 * 3. Neither the name of the copyright holder nor the names of its contributors
 *    may be used to endorse or promote products derived from this software without
 *    specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
 * ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
 * WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */
function peekTable(key, table, meta, type) {
  let t2 = table;
  let m2 = meta;
  let k2;
  let hasOwn = false;
  let state;
  for (let i3 = 0;i3 < key.length; i3++) {
    if (i3) {
      t2 = hasOwn ? t2[k2] : t2[k2] = {};
      m2 = (state = m2[k2]).c;
      if (type === 0 && (state.t === 1 || state.t === 2)) {
        return null;
      }
      if (state.t === 2) {
        let l2 = t2.length - 1;
        t2 = t2[l2];
        m2 = m2[l2].c;
      }
    }
    k2 = key[i3];
    if ((hasOwn = Object.hasOwn(t2, k2)) && m2[k2]?.t === 0 && m2[k2]?.d) {
      return null;
    }
    if (!hasOwn) {
      if (k2 === "__proto__") {
        Object.defineProperty(t2, k2, { enumerable: true, configurable: true, writable: true });
        Object.defineProperty(m2, k2, { enumerable: true, configurable: true, writable: true });
      }
      m2[k2] = {
        t: i3 < key.length - 1 && type === 2 ? 3 : type,
        d: false,
        i: 0,
        c: {}
      };
    }
  }
  state = m2[k2];
  if (state.t !== type && !(type === 1 && state.t === 3)) {
    return null;
  }
  if (type === 2) {
    if (!state.d) {
      state.d = true;
      t2[k2] = [];
    }
    t2[k2].push(t2 = {});
    state.c[state.i++] = state = { t: 1, d: false, i: 0, c: {} };
  }
  if (state.d) {
    return null;
  }
  state.d = true;
  if (type === 1) {
    t2 = hasOwn ? t2[k2] : t2[k2] = {};
  } else if (type === 0 && hasOwn) {
    return null;
  }
  return [k2, t2, state.c];
}
function parse(toml, { maxDepth = 1000, integersAsBigInt } = {}) {
  let res = {};
  let meta = {};
  let tbl = res;
  let m2 = meta;
  for (let ptr = skipVoid(toml, 0);ptr < toml.length; ) {
    if (toml[ptr] === "[") {
      let isTableArray = toml[++ptr] === "[";
      let k2 = parseKey(toml, ptr += +isTableArray, "]");
      if (isTableArray) {
        if (toml[k2[1] - 1] !== "]") {
          throw new TomlError("expected end of table declaration", {
            toml,
            ptr: k2[1] - 1
          });
        }
        k2[1]++;
      }
      let p = peekTable(k2[0], res, meta, isTableArray ? 2 : 1);
      if (!p) {
        throw new TomlError("trying to redefine an already defined table or value", {
          toml,
          ptr
        });
      }
      m2 = p[2];
      tbl = p[1];
      ptr = k2[1];
    } else {
      let k2 = parseKey(toml, ptr);
      let p = peekTable(k2[0], tbl, m2, 0);
      if (!p) {
        throw new TomlError("trying to redefine an already defined table or value", {
          toml,
          ptr
        });
      }
      let v2 = extractValue(toml, k2[1], undefined, maxDepth, integersAsBigInt);
      p[1][p[0]] = v2[0];
      ptr = v2[1];
    }
    ptr = skipVoid(toml, ptr, true);
    if (toml[ptr] && toml[ptr] !== `
` && toml[ptr] !== "\r") {
      throw new TomlError("each key-value declaration must be followed by an end-of-line", {
        toml,
        ptr
      });
    }
    ptr = skipVoid(toml, ptr);
  }
  return res;
}

// ../../node_modules/.pnpm/smol-toml@1.6.1/node_modules/smol-toml/dist/stringify.js
/*!
 * Copyright (c) Squirrel Chat et al., All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the
 *    documentation and/or other materials provided with the distribution.
 * 3. Neither the name of the copyright holder nor the names of its contributors
 *    may be used to endorse or promote products derived from this software without
 *    specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
 * ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
 * WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */
var BARE_KEY = /^[a-z0-9-_]+$/i;
function extendedTypeOf(obj) {
  let type = typeof obj;
  if (type === "object") {
    if (Array.isArray(obj))
      return "array";
    if (obj instanceof Date)
      return "date";
  }
  return type;
}
function isArrayOfTables(obj) {
  for (let i3 = 0;i3 < obj.length; i3++) {
    if (extendedTypeOf(obj[i3]) !== "object")
      return false;
  }
  return obj.length != 0;
}
function formatString(s2) {
  return JSON.stringify(s2).replace(/\x7f/g, "\\u007f");
}
function stringifyValue(val, type, depth, numberAsFloat) {
  if (depth === 0) {
    throw new Error("Could not stringify the object: maximum object depth exceeded");
  }
  if (type === "number") {
    if (isNaN(val))
      return "nan";
    if (val === Infinity)
      return "inf";
    if (val === -Infinity)
      return "-inf";
    if (numberAsFloat && Number.isInteger(val))
      return val.toFixed(1);
    return val.toString();
  }
  if (type === "bigint" || type === "boolean") {
    return val.toString();
  }
  if (type === "string") {
    return formatString(val);
  }
  if (type === "date") {
    if (isNaN(val.getTime())) {
      throw new TypeError("cannot serialize invalid date");
    }
    return val.toISOString();
  }
  if (type === "object") {
    return stringifyInlineTable(val, depth, numberAsFloat);
  }
  if (type === "array") {
    return stringifyArray(val, depth, numberAsFloat);
  }
}
function stringifyInlineTable(obj, depth, numberAsFloat) {
  let keys = Object.keys(obj);
  if (keys.length === 0)
    return "{}";
  let res = "{ ";
  for (let i3 = 0;i3 < keys.length; i3++) {
    let k2 = keys[i3];
    if (i3)
      res += ", ";
    res += BARE_KEY.test(k2) ? k2 : formatString(k2);
    res += " = ";
    res += stringifyValue(obj[k2], extendedTypeOf(obj[k2]), depth - 1, numberAsFloat);
  }
  return res + " }";
}
function stringifyArray(array, depth, numberAsFloat) {
  if (array.length === 0)
    return "[]";
  let res = "[ ";
  for (let i3 = 0;i3 < array.length; i3++) {
    if (i3)
      res += ", ";
    if (array[i3] === null || array[i3] === undefined) {
      throw new TypeError("arrays cannot contain null or undefined values");
    }
    res += stringifyValue(array[i3], extendedTypeOf(array[i3]), depth - 1, numberAsFloat);
  }
  return res + " ]";
}
function stringifyArrayTable(array, key, depth, numberAsFloat) {
  if (depth === 0) {
    throw new Error("Could not stringify the object: maximum object depth exceeded");
  }
  let res = "";
  for (let i3 = 0;i3 < array.length; i3++) {
    res += `${res && `
`}[[${key}]]
`;
    res += stringifyTable(0, array[i3], key, depth, numberAsFloat);
  }
  return res;
}
function stringifyTable(tableKey, obj, prefix, depth, numberAsFloat) {
  if (depth === 0) {
    throw new Error("Could not stringify the object: maximum object depth exceeded");
  }
  let preamble = "";
  let tables = "";
  let keys = Object.keys(obj);
  for (let i3 = 0;i3 < keys.length; i3++) {
    let k2 = keys[i3];
    if (obj[k2] !== null && obj[k2] !== undefined) {
      let type = extendedTypeOf(obj[k2]);
      if (type === "symbol" || type === "function") {
        throw new TypeError(`cannot serialize values of type '${type}'`);
      }
      let key = BARE_KEY.test(k2) ? k2 : formatString(k2);
      if (type === "array" && isArrayOfTables(obj[k2])) {
        tables += (tables && `
`) + stringifyArrayTable(obj[k2], prefix ? `${prefix}.${key}` : key, depth - 1, numberAsFloat);
      } else if (type === "object") {
        let tblKey = prefix ? `${prefix}.${key}` : key;
        tables += (tables && `
`) + stringifyTable(tblKey, obj[k2], tblKey, depth - 1, numberAsFloat);
      } else {
        preamble += key;
        preamble += " = ";
        preamble += stringifyValue(obj[k2], type, depth, numberAsFloat);
        preamble += `
`;
      }
    }
  }
  if (tableKey && (preamble || !tables))
    preamble = preamble ? `[${tableKey}]
${preamble}` : `[${tableKey}]`;
  return preamble && tables ? `${preamble}
${tables}` : preamble || tables;
}
function stringify(obj, { maxDepth = 1000, numbersAsFloat = false } = {}) {
  if (extendedTypeOf(obj) !== "object") {
    throw new TypeError("stringify can only be called with an object");
  }
  let str = stringifyTable(0, obj, "", maxDepth, numbersAsFloat);
  if (str[str.length - 1] !== `
`)
    return str + `
`;
  return str;
}

// ../../node_modules/.pnpm/smol-toml@1.6.1/node_modules/smol-toml/dist/index.js
/*!
 * Copyright (c) Squirrel Chat et al., All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the
 *    documentation and/or other materials provided with the distribution.
 * 3. Neither the name of the copyright holder nor the names of its contributors
 *    may be used to endorse or promote products derived from this software without
 *    specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
 * ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
 * WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */

// src/infra/codex-toolkit-mcp-policy.ts
function serverPolicy(content, pluginId2, server) {
  const plugins = toolkitRecord(parse(content).plugins);
  const plugin = toolkitRecord(plugins?.[pluginId2]);
  const servers = toolkitRecord(plugin?.mcp_servers);
  return toolkitRecord(servers?.[server]);
}
async function configureCodexToolkitMcpPolicy(configPath, pluginId2, bindings) {
  if (!Object.keys(bindings).length)
    return;
  let original;
  try {
    original = await readFile11(configPath, "utf8");
  } catch (error) {
    if (!toolkitMissing(error))
      throw error;
    original = "";
  }
  const eol = original.includes(`\r
`) ? `\r
` : `
`;
  let next = original;
  for (const [server, { enabledTools }] of Object.entries(bindings)) {
    if (!enabledTools.length)
      continue;
    const heading = `[plugins.${JSON.stringify(pluginId2)}.mcp_servers.${JSON.stringify(server)}]`;
    const current = serverPolicy(next, pluginId2, server);
    const existing = current?.enabled_tools;
    if (existing !== undefined) {
      if (!Array.isArray(existing) || existing.some((tool) => typeof tool !== "string" || !enabledTools.includes(tool))) {
        throw new Error(`Review enabled_tools under ${heading} before installing Cthu AI Toolkit`);
      }
      continue;
    }
    const lines = next.split(/\r?\n/);
    const section = lines.findIndex((line) => {
      if (!line.trimStart().startsWith("[") || !line.includes(pluginId2))
        return false;
      try {
        const policy = serverPolicy(line, pluginId2, server);
        return policy !== undefined && Object.keys(policy).length === 0;
      } catch {
        return false;
      }
    });
    const setting = `enabled_tools = ${JSON.stringify(enabledTools)}`;
    if (section >= 0) {
      lines.splice(section + 1, 0, setting);
      next = lines.join(eol);
    } else {
      const separator = next ? next.endsWith(eol) ? eol : eol + eol : "";
      next = `${next}${separator}${heading}${eol}${setting}${eol}`;
    }
    try {
      if (!Array.isArray(serverPolicy(next, pluginId2, server)?.enabled_tools))
        throw new Error("The scoped policy was not found");
    } catch (error) {
      throw new Error(`Cannot apply the Toolkit tool allowlist under ${heading}`, { cause: error });
    }
  }
  if (next !== original)
    await writeToolkitFile(configPath, next);
}

// src/infra/dotfiles/system.ts
import { spawn as spawn2 } from "node:child_process";
import { access, constants, readFile as readFile12 } from "node:fs/promises";
import { homedir as homedir3, release } from "node:os";
import { delimiter, join as join13 } from "node:path";
function createDotfilesSystem(home = homedir3()) {
  return {
    home,
    environment: process.env,
    os: process.platform === "win32" ? "windows" : process.platform,
    wsl: process.platform === "linux" && (/microsoft/i.test(release()) || !!process.env.WSL_DISTRO_NAME),
    arch: process.arch,
    fetch: globalThis.fetch,
    async which(command) {
      for (const dir of [
        ...(process.env.PATH ?? "").split(delimiter),
        join13(home, ".local/bin")
      ])
        for (const ext of process.platform === "win32" ? ["", ".exe", ".cmd", ".bat"] : [""]) {
          const p = join13(dir, command + ext);
          try {
            await access(p, constants.X_OK);
            return p;
          } catch {}
        }
      return;
    },
    run(command, args, options = {}) {
      return new Promise((resolve8, reject) => {
        const invocation = resolveNodeCommand(command, command === "sudo" && !options.live ? ["-n", ...args] : args);
        const environment = { ...options.env ?? process.env };
        delete environment.NOTION_TOKEN;
        let executablePath = environment.PATH;
        if (process.platform === "win32") {
          for (const key of Object.keys(environment)) {
            if (key.toUpperCase() !== "PATH")
              continue;
            executablePath ??= environment[key];
            delete environment[key];
          }
        }
        environment.PATH = `${executablePath ?? ""}${delimiter}${join13(home, ".local/bin")}`;
        const p = spawn2(invocation.command, invocation.args, {
          cwd: options.cwd,
          env: environment,
          windowsHide: true,
          stdio: options.terminal ? "inherit" : [options.live ? "inherit" : "pipe", "pipe", "pipe"]
        });
        const timer = options.terminal ? undefined : setTimeout(() => p.kill("SIGTERM"), options.timeoutMs ?? 300000);
        timer?.unref();
        let stdout2 = "";
        let stderr = "";
        p.stdout?.on("data", (c3) => {
          stdout2 += c3;
          if (options.live)
            process.stderr.write(c3);
        });
        p.stderr?.on("data", (c3) => {
          stderr += c3;
          if (options.live)
            process.stderr.write(c3);
        });
        p.on("error", (error) => {
          clearTimeout(timer);
          reject(error);
        });
        p.on("close", (code) => {
          clearTimeout(timer);
          resolve8({ code: code ?? 1, stdout: stdout2, stderr });
        });
        p.stdin?.end(options.input);
      });
    }
  };
}
async function readOptional(path) {
  try {
    return await readFile12(path, "utf8");
  } catch (e2) {
    if (e2.code === "ENOENT")
      return;
    throw e2;
  }
}
async function checkedRun(system, command, args, options) {
  const r3 = await system.run(command, args, options);
  if (r3.code !== 0)
    throw new Error(`${command} failed (${r3.code}): ${r3.stderr.slice(0, 2000)}`);
  return r3.stdout;
}

// src/infra/ai-toolkit-installers.ts
function toolkitPathsFor(profile, home = homedir4()) {
  return {
    home,
    state: join14(home, ".cthutool", "ai-toolkit"),
    claudeRoot: process.platform === "win32" ? join14(process.env.ProgramFiles || "C:\\Program Files", "Claude", "org-plugins") : null,
    dshProfile: profile
  };
}
function hostRunner(home, environment, timeoutMs) {
  const system = createDotfilesSystem(home);
  return async (command, args, cwd) => {
    if (process.platform === "win32" && (command === "dsh" || command === "claude" || isAbsolute4(command) && command.endsWith(".cmd"))) {
      const script = "$ErrorActionPreference='Stop'; & " + [command, ...args].map((arg) => `'${arg.replaceAll("'", "''")}'`).join(" ") + "; exit $LASTEXITCODE";
      return system.run("powershell.exe", [
        "-NoProfile",
        "-NonInteractive",
        "-EncodedCommand",
        Buffer.from(script, "utf16le").toString("base64")
      ], { cwd, env: environment, timeoutMs });
    }
    const executable = command === "npm" ? command : await system.which(command);
    if (!executable)
      throw new Error(`Could not find ${command} on PATH`);
    return system.run(executable, args, { cwd, env: environment, timeoutMs });
  };
}
async function requireSuccess(run, command, args, cwd) {
  const result = await run(command, args, cwd);
  if (result.code !== 0) {
    throw new Error(`${command} exited with ${result.code}: ${(result.stderr || result.stdout).trim().slice(-1800)}`);
  }
  return result.stdout;
}
function inventoryEntry(stdout2, id) {
  const result = JSON.parse(stdout2);
  const rows2 = Array.isArray(result) ? result : toolkitRecord(result)?.plugins;
  if (!Array.isArray(rows2))
    throw new Error("Installer returned an unexpected plugin inventory");
  return rows2.map(toolkitRecord).find((entry) => entry?.name === id || entry?.id === id);
}
function enabledAtVersion(entry, version) {
  return entry?.version === version && (entry.enabled === true || entry.status === "enabled");
}
function needsActivation(entry) {
  return entry?.enabled === false || entry?.disabled === true || entry?.status === "disabled";
}
async function installAntigravity(plan, run) {
  const check = async () => inventoryEntry(await requireSuccess(run, "agy", ["plugin", "list", "--json"]), plan.pluginId);
  await requireSuccess(run, "agy", [
    "plugin",
    "validate",
    "--strict",
    plan.directory
  ]);
  const before = await check();
  if (before?.version !== plan.version) {
    try {
      await requireSuccess(run, "agy", ["plugin", "install", plan.directory]);
    } catch (error) {
      if (process.platform !== "win32" || !(error instanceof Error) || !/failed to copy plugin:.*rename .*Access is denied/i.test(error.message)) {
        throw error;
      }
      if (before) {
        await updateToolkitFiles(plan.directory, plan.destination, "plugin.json", plan.pluginId);
      } else {
        await replaceToolkitDirectory(plan.destination, (staging) => cp4(plan.directory, staging, { recursive: true }));
      }
    }
  } else if (Object.keys(plan.mcpBindings).length || plan.hooks.length) {
    await updateToolkitFiles(plan.directory, plan.destination, "plugin.json", plan.pluginId);
  }
  if (needsActivation(await check())) {
    await requireSuccess(run, "agy", ["plugin", "enable", plan.pluginId]);
  }
  if (!enabledAtVersion(await check(), plan.version)) {
    throw new Error(`Antigravity did not report ${plan.pluginId} ${plan.version} as enabled`);
  }
  return { status: "installed" };
}
async function prepareHermesRevision(plan, files, run) {
  const repo = plan.artifact;
  const git = (args) => requireSuccess(run, "git", args, repo);
  await mkdir7(repo, { recursive: true });
  await git(["init", "--quiet"]);
  const tracked = (await git(["ls-files", "-z"])).split("\x00").filter(Boolean);
  const removed = tracked.filter((path) => !files.includes(path));
  if (removed.some((path) => path !== "mcp.json" && path !== toolkitMcpBridgeFile && path !== "mcp/obsidian/bridge.mjs" && !/^(?:skills|hooks)\/[a-z0-9-]+\/(?:[a-zA-Z0-9][a-zA-Z0-9._-]*\/)*[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(path))) {
    throw new Error(`Unexpected tracked files in toolkit staging repository: ${repo}`);
  }
  if (removed.length)
    await git(["rm", "-f", "--", ...removed]);
  for (const path of files) {
    const target = join14(repo, path);
    await mkdir7(dirname11(target), { recursive: true });
    await cp4(join14(plan.directory, path), target);
  }
  await git(["add", "--", ...files]);
  if (await git(["diff", "--cached", "--name-only"])) {
    await git([
      "-c",
      "user.name=Cthu AI Toolkit",
      "-c",
      "user.email=toolkit@cthutool.local",
      "-c",
      "commit.gpgSign=false",
      "-c",
      "core.hooksPath=/dev/null",
      "commit",
      "--quiet",
      "-m",
      `Release ${plan.version}`
    ]);
  }
  return (await git(["rev-parse", "HEAD"])).trim();
}
async function installHermes(plan, files, run) {
  const revision = await prepareHermesRevision(plan, files, run);
  await configureHermesToolkitCredential(plan);
  const check = async () => inventoryEntry(await requireSuccess(run, "hermes", [
    "plugins",
    "list",
    "--user",
    "--json"
  ]), plan.pluginId);
  const before = await check();
  const installedRevision = typeof before?.source === "string" && before.source.startsWith("git pinned@") ? before.source.slice("git pinned@".length) : undefined;
  if (before?.version !== plan.version || installedRevision !== undefined && !revision.startsWith(installedRevision)) {
    await requireSuccess(run, "hermes", [
      "plugins",
      "install",
      pathToFileURL(plan.artifact).href,
      "--ref",
      revision,
      "--enable",
      ...before ? ["--force"] : []
    ]);
  } else if (before.status !== "enabled") {
    await requireSuccess(run, "hermes", ["plugins", "enable", plan.pluginId]);
  }
  if (!enabledAtVersion(await check(), plan.version)) {
    throw new Error(`Hermes did not report ${plan.pluginId} ${plan.version} as enabled`);
  }
  await configureHermesToolkitHooks(plan);
  const mcpConflicts = await configureHermesToolkitMcp(plan);
  if (mcpConflicts.length)
    return {
      status: "pending_install",
      revision,
      detail: `Hermes already has a different ${mcpConflicts.join(", ")} MCP server. Keep that entry or replace it manually before retrying Toolkit distribution.`
    };
  const guidance = [
    ...plan.hooks.length ? [
      "Review the Toolkit pre_llm_call hook in Hermes and approve it for this profile before use."
    ] : [],
    ...Object.values(plan.mcpBindings).some(({ auth }) => auth === "oauth") ? [
      "Authorize Notion with hermes mcp login notion, then reload MCP in Hermes."
    ] : []
  ];
  return {
    status: "installed",
    revision,
    ...guidance.length ? { detail: guidance.join(" ") } : {}
  };
}
async function readDshDesktopToolkit(paths, id) {
  const root = join14(process.env.DSH_HOME || join14(paths.home, ".dsh"), "profiles", "desktop");
  try {
    const profile = JSON.parse(await readFile13(join14(root, "package.json"), "utf8"));
    const installed = JSON.parse(await readFile13(join14(root, "node_modules", id, "package.json"), "utf8"));
    return {
      version: installed.version,
      directory: join14(root, "node_modules", id),
      enabled: Array.isArray(profile.dsh?.profile?.bundles) && profile.dsh.profile.bundles.includes(id)
    };
  } catch (error) {
    if (toolkitMissing(error))
      return;
    throw error;
  }
}
async function isDshDesktopToolkitInstalled(paths, id, version) {
  const installed = await readDshDesktopToolkit(paths, id);
  return installed?.version === version && installed?.enabled === true;
}
async function findDshDesktopCli(home) {
  const roots = process.platform === "win32" ? [
    join14(process.env.LOCALAPPDATA || join14(home, "AppData", "Local"), "Programs"),
    process.env.ProgramFiles
  ] : process.platform === "darwin" ? [join14(home, "Applications"), "/Applications"] : [];
  const app = process.platform === "win32" ? "DeepSeek Harness/resources" : "DeepSeek Harness.app/Contents/Resources";
  const launcher = process.platform === "win32" ? "dsh.cmd" : "dsh";
  for (const root of roots) {
    if (!root)
      continue;
    const path = join14(root, app, "runtime", "cli", "bin", launcher);
    try {
      if ((await stat5(path)).isFile())
        return path;
    } catch (error) {
      if (!toolkitMissing(error))
        throw error;
    }
  }
}
async function isDshDesktopRunning(run) {
  if (process.platform === "win32") {
    const processes = await requireSuccess(run, "tasklist.exe", [
      "/FI",
      "IMAGENAME eq DeepSeek Harness.exe",
      "/FO",
      "CSV",
      "/NH"
    ]);
    return /^"DeepSeek Harness\.exe",/im.test(processes);
  }
  const result = await run("pgrep", [
    "-f",
    String.raw`/DeepSeek Harness\.app/Contents/MacOS/DeepSeek Harness( |$)`
  ]);
  if (result.code > 1)
    throw new Error(`Could not check if DeepSeek Harness Desktop is running: ${result.stderr.trim()}`);
  return result.code === 0;
}
async function installDshDesktop(plan, paths, run, reportProgress) {
  const { pluginId: pluginId2, version, artifact } = plan;
  reportProgress?.("Checking Desktop profile");
  let installed = await readDshDesktopToolkit(paths, pluginId2);
  const requiresCredentialRefresh = installed?.version === version && Object.values(plan.mcpBindings).some(({ auth }) => auth === "bearer") && !(await readFile13(join14(installed.directory, "cordis.patch.yml")).catch((error) => {
    if (toolkitMissing(error))
      return;
    throw error;
  }))?.equals(await readFile13(join14(plan.directory, "cordis.patch.yml")));
  if (installed?.version !== version || requiresCredentialRefresh) {
    const launcher = await findDshDesktopCli(paths.home);
    if (!launcher) {
      return {
        status: "pending_install",
        detail: "DeepSeek Harness Desktop CLI was not found. Use Plugins → Add plugin with this tarball, then enable the toolkit."
      };
    }
    if (await isDshDesktopRunning(run)) {
      return {
        status: "pending_install",
        detail: "Fully quit DeepSeek Harness Desktop from the application menu or system tray, then run chc ai-toolkit distribute again."
      };
    }
    reportProgress?.("Installing plugin and dependencies");
    await requireSuccess(run, launcher, ["plugin", "--profile", "desktop", "add", `file:./${basename2(artifact)}`], dirname11(artifact));
    reportProgress?.("Checking installed plugin");
    installed = await readDshDesktopToolkit(paths, pluginId2);
  }
  if (installed?.version !== version)
    throw new Error(`DeepSeek Harness Desktop did not install ${pluginId2} ${version}`);
  if (Object.values(plan.mcpBindings).some(({ auth }) => auth === "bearer") && !(await readFile13(join14(installed.directory, "cordis.patch.yml"))).equals(await readFile13(join14(plan.directory, "cordis.patch.yml")))) {
    throw new Error("DeepSeek Harness Desktop did not refresh the Toolkit MCP configuration. Retry distribution after fully quitting Desktop.");
  }
  if (!installed?.enabled) {
    return {
      status: "pending_install",
      detail: "Open DeepSeek Harness Desktop and enable Cthu AI Toolkit under Plugins."
    };
  }
  return { status: "installed" };
}
async function installDsh(plan, paths, run, reportProgress) {
  reportProgress?.("Packing plugin archive");
  await requireSuccess(run, "npm", ["pack", "--ignore-scripts", "--pack-destination", dirname11(plan.artifact)], plan.directory);
  await access2(plan.artifact);
  if (Object.values(plan.mcpBindings).some(({ auth }) => auth === "bearer"))
    await chmod(plan.artifact, 384);
  if (paths.dshProfile.toLowerCase() === "desktop")
    return installDshDesktop(plan, paths, run, reportProgress);
  reportProgress?.("Installing plugin and dependencies");
  await requireSuccess(run, "dsh", [
    "plugin",
    "--profile",
    paths.dshProfile,
    "add",
    plan.artifact
  ]);
  reportProgress?.("Checking installed plugin");
  const composed = $parse(await requireSuccess(run, "dsh", [
    "--profile",
    paths.dshProfile,
    "--dump-config"
  ]), { logLevel: "silent" });
  if (!Array.isArray(composed) || !composed.some((row) => row?.id === plan.pluginId && !row.disabled)) {
    throw new Error(`DeepSeek Harness did not enable ${plan.pluginId} in ${paths.dshProfile}`);
  }
  return { status: "installed" };
}
async function installToolkitTarget(plan, source, paths, run = hostRunner(paths.home), reportProgress) {
  reportProgress?.("Building package");
  const files = await buildToolkitPackage(plan, source);
  if (plan.target !== "chatgpt-web" && plan.target !== "deepseek-harness")
    reportProgress?.("Installing or updating plugin");
  switch (plan.target) {
    case "chatgpt-desktop": {
      const codexPaths = createCodexConfigPaths({
        repoRoot: plan.artifact,
        homeRoot: paths.home
      });
      await configureCodexToolkitMcpPolicy(join14(codexPaths.localCodexRoot, "config.toml"), `${plan.pluginId}@personal`, plan.mcpBindings);
      const result = await installRepositoryCodexPlugins(codexPaths);
      if (result.syncedPluginCaches.length !== 1 || result.syncedPluginCaches[0].name !== plan.pluginId) {
        throw new Error("The ChatGPT Desktop installer did not report exactly one toolkit cache");
      }
      return {
        status: "installed",
        ...plan.hooks.length ? {
          detail: "Review and trust the new Toolkit hook in ChatGPT Desktop before use."
        } : {}
      };
    }
    case "chatgpt-web":
      return {
        status: "pending_publication",
        detail: "Publish this ZIP to the private ChatGPT Web toolkit plugin through Plugin Creator."
      };
    case "antigravity":
      return installAntigravity(plan, run);
    case "hermes":
      return installHermes(plan, files, run);
    case "claude-3p": {
      let desktop;
      try {
        await deployToolkitDirectory(plan.directory, plan.destination);
        desktop = {
          status: "pending_sync",
          version: plan.version,
          artifact: plan.artifact,
          destination: plan.destination,
          detail: "Open Work in Claude Desktop and confirm that the Toolkit has synced."
        };
      } catch (error) {
        const code2 = error.code;
        desktop = {
          status: "failed",
          version: plan.version,
          artifact: plan.artifact,
          destination: plan.destination,
          detail: code2 === "EACCES" || code2 === "EPERM" ? `Administrator access is required to deploy to ${plan.destination}` : error instanceof Error ? error.message : String(error)
        };
      }
      const code = await installClaudeCodeToolkit(plan, paths, run);
      return {
        status: desktop.status === "failed" || code.status === "failed" ? "failed" : "pending_sync",
        detail: [desktop.detail, code.detail].filter(Boolean).join(" "),
        surfaces: { desktop, code }
      };
    }
    case "deepseek-harness":
      return installDsh(plan, paths, run, reportProgress);
  }
}

// src/runtime/cli-context.ts
var cliContractArgs = {
  json: {
    type: "boolean",
    description: "Print one machine-readable JSON value to stdout"
  },
  noInteractive: {
    type: "boolean",
    alias: "no-interactive",
    description: "Disable prompts even when stdin is a TTY"
  },
  quiet: {
    type: "boolean",
    description: "Suppress non-essential human status output"
  }
};
function createCliContext(args, deps = {
  isTty: () => process.stdin.isTTY === true
}) {
  const isTty = deps.isTty();
  return {
    isTty,
    interactive: isTty && args.noInteractive !== true,
    json: args.json === true,
    quiet: args.quiet === true
  };
}

// src/runtime/cli-error.ts
class CliCommandError extends Error {
  code;
  exitCode;
  constructor(code, message, exitCode = 1) {
    super(message);
    this.name = "CliCommandError";
    this.code = code;
    this.exitCode = exitCode;
  }
}
function createCliError(code, message, exitCode = 1) {
  return new CliCommandError(code, message, exitCode);
}
function isCliCommandError(value) {
  return value instanceof CliCommandError;
}

// src/runtime/observability.ts
import { basename as basename3, dirname as dirname12, sep as sep3 } from "node:path";
var CLI_DIAGNOSTICS_ENV = "CHC_CLI_DIAGNOSTICS";
var REDACTED = "[redacted]";
var MAX_STRING_LENGTH = 160;
var MAX_OBJECT_KEYS = 16;
function isCliDiagnosticsEnabled(env2 = process.env) {
  const raw = env2[CLI_DIAGNOSTICS_ENV];
  return raw === "1" || raw === "true" || raw === "yes";
}
function createCliDiagnostics(context, output, base = {}, deps = {}) {
  const now = deps.now ?? (() => new Date);
  const isEnabled = deps.isEnabled ?? (() => isCliDiagnosticsEnabled());
  const diagnostics = {
    isEnabled,
    child: (childBase) => createCliDiagnostics(context, output, { ...base, ...childBase }, { isEnabled, now }),
    emit: (input) => {
      if (!isEnabled() || isSuppressed(context, input.level)) {
        return;
      }
      const event = {
        source: "cthutool.cli",
        timestamp: now().toISOString(),
        ...base,
        ...input,
        message: input.message === undefined ? undefined : sanitizeDiagnosticMessage(input.message),
        details: input.details ? sanitizeDiagnosticDetails(input.details) : undefined
      };
      output.stderr.write(`${JSON.stringify(dropUndefined(event))}
`);
    }
  };
  return diagnostics;
}
function createCliCommandDiagnostics(context, output, base, deps = {}) {
  const nowMs = deps.nowMs ?? (() => Date.now());
  const startedAt = nowMs();
  const diagnostics = createCliDiagnostics(context, output, base, deps);
  diagnostics.emit({
    level: "debug",
    event: "cli.command_started",
    phase: "start",
    details: modeDetails(context)
  });
  return {
    complete: (input = {}) => {
      diagnostics.emit({
        level: "info",
        event: "cli.command_completed",
        phase: "complete",
        durationMs: Math.max(0, nowMs() - startedAt),
        exitCode: input.exitCode ?? 0,
        details: { ...modeDetails(context), ...input.details }
      });
    },
    fail: (error, input = {}) => {
      diagnostics.emit({
        level: "error",
        event: "cli.command_failed",
        phase: "failure",
        durationMs: Math.max(0, nowMs() - startedAt),
        exitCode: error.exitCode,
        errorCode: error.code,
        message: error.message,
        details: { ...modeDetails(context), ...input.details }
      });
    }
  };
}
function summarizeScriptArgs(args) {
  const keys = Object.keys(args).sort();
  return {
    argumentCount: keys.length,
    argumentKeys: keys
  };
}
function sanitizeDiagnosticDetails(details) {
  return sanitizeObject(details, 0);
}
function modeDetails(context) {
  return {
    interactive: context.interactive,
    isTty: context.isTty,
    json: context.json,
    quiet: context.quiet
  };
}
function isSuppressed(context, level) {
  return context.quiet && (level === "debug" || level === "info");
}
function sanitizeObject(value, depth) {
  const entries = Object.entries(value).slice(0, MAX_OBJECT_KEYS);
  return Object.fromEntries(entries.map(([key, item]) => [key, sanitizeValue(key, item, depth)]));
}
function sanitizeValue(key, value, depth) {
  if (isSensitiveKey(key)) {
    return REDACTED;
  }
  if (typeof value === "string") {
    return isPathKey(key) ? summarizePath(value) : truncate(redactUrlUserinfo(value));
  }
  if (typeof value === "number" || typeof value === "boolean" || value === null || value === undefined) {
    return value;
  }
  if (Array.isArray(value)) {
    if (value.length <= 8 && value.every((item) => ["string", "number", "boolean"].includes(typeof item))) {
      return value.map((item, index) => sanitizeValue(`${key}.${index}`, item, depth + 1));
    }
    return {
      itemCount: value.length,
      items: value.slice(0, 8).map((item, index) => sanitizeValue(`${key}.${index}`, item, depth + 1))
    };
  }
  if (typeof value === "object") {
    if (depth >= 2) {
      return "[object]";
    }
    return sanitizeObject(value, depth + 1);
  }
  return String(value);
}
function isSensitiveKey(key) {
  return /token|secret|password|passwd|cookie|authorization|credential|storage.?state/i.test(key);
}
function isPathKey(key) {
  return /path|dir|directory|root|file/i.test(key);
}
function summarizePath(value) {
  const normalized = value.replaceAll("\\", sep3);
  const name = basename3(normalized);
  const parent = basename3(dirname12(normalized));
  return parent && parent !== "." ? `${parent}${sep3}${name}` : name;
}
function truncate(value) {
  if (value.length <= MAX_STRING_LENGTH) {
    return value;
  }
  return `${value.slice(0, MAX_STRING_LENGTH - 3)}...`;
}
function sanitizeDiagnosticMessage(value) {
  return truncate(redactUrlUserinfo(value).replace(/(token|secret|password|passwd|cookie|authorization|credential)=([^&\s]+)/gi, "$1=[redacted]"));
}
function redactUrlUserinfo(value) {
  return value.replace(/:\/\/[^/\s]+@/g, "://***@");
}
function dropUndefined(value) {
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined));
}

// src/runtime/output.ts
var processOutput = {
  stdout: process.stdout,
  stderr: process.stderr
};
function writeJsonValue(output, value) {
  output.stdout.write(`${JSON.stringify(value)}
`);
}
function writeCommandError(context, output, error) {
  if (context.json) {
    writeJsonValue(output, {
      ok: false,
      error: {
        code: error.code,
        message: error.message
      }
    });
    return;
  }
  output.stderr.write(`${error.message}
`);
}
function writeWarning(output, message) {
  output.stderr.write(`${message}
`);
}
function writeHumanStatus(context, output, message = "") {
  if (context.json || context.quiet) {
    return;
  }
  output.stdout.write(`${message}
`);
}

// src/runtime/command-diagnostics.ts
async function runObservedCliCommand(args, base, run, deps = {}) {
  const context = createCliContext(args, deps.isTty ? { isTty: deps.isTty } : undefined);
  const diagnostics = deps.diagnostics ?? createCliCommandDiagnostics(context, processOutput, base);
  let finalized = false;
  const scope = {
    context,
    complete: (input = {}) => {
      diagnostics.complete({
        ...input,
        exitCode: input.exitCode ?? numericProcessExitCode()
      });
      finalized = true;
    },
    fail: (error, input = {}) => {
      diagnostics.fail(error, input);
      finalized = true;
    }
  };
  try {
    await run(scope);
    if (!finalized) {
      scope.complete();
    }
  } catch (error) {
    if (!finalized) {
      scope.fail(toDiagnosticCliError(error));
    }
    throw error;
  }
}
function numericProcessExitCode() {
  return typeof process.exitCode === "number" ? process.exitCode : 0;
}
function toDiagnosticCliError(error) {
  if (isCliCommandError(error)) {
    return error;
  }
  return createCliError("invalid_option", error instanceof Error ? error.message : "command failed unexpectedly");
}

// src/command/ai-toolkit-output.ts
var import_picocolors = __toESM(require_picocolors(), 1);

// src/runtime/terminal-text.ts
var segmenter2 = new Intl.Segmenter(undefined, { granularity: "grapheme" });
function terminalText(value) {
  return value.replace(/[\p{Cc}\p{Bidi_Control}]/gu, (character) => {
    const code = character.charCodeAt(0);
    const hex = code.toString(16);
    return code <= 255 ? `\\x${hex.padStart(2, "0")}` : `\\u${hex.padStart(4, "0")}`;
  });
}
function displayWidth(value) {
  let width = 0;
  for (const { segment } of segmenter2.segment(value)) {
    if (/^\p{Mark}+$/u.test(segment))
      continue;
    const point = segment.codePointAt(0) ?? 0;
    if (point < 32 || point >= 127 && point < 160)
      continue;
    width += /\p{Extended_Pictographic}/u.test(segment) || point >= 4352 && (point <= 4447 || point === 9001 || point === 9002 || point >= 11904 && point <= 42191 || point >= 44032 && point <= 55203 || point >= 63744 && point <= 64255 || point >= 65040 && point <= 65049 || point >= 65072 && point <= 65135 || point >= 65280 && point <= 65376 || point >= 65504 && point <= 65510 || point >= 131072) ? 2 : 1;
  }
  return width;
}
function wrapTerminalText(value, width) {
  const lines = [];
  let line = "";
  let used = 0;
  for (const { segment } of segmenter2.segment(value)) {
    const size = displayWidth(segment);
    if (line && used + size > width) {
      const boundaries = [...line.matchAll(/[ /\\]/gu)];
      const last = boundaries.at(-1);
      const cut = last && displayWidth(line.slice(0, last.index + 1)) >= width / 2 ? last.index + 1 : line.length;
      lines.push(line.slice(0, cut));
      line = line.slice(cut);
      used = displayWidth(line);
    }
    line += segment;
    used += size;
  }
  lines.push(line);
  return lines;
}

// src/command/ai-toolkit-output.ts
var statuses = {
  planned: ["○ Planned", "cyan"],
  installed: ["● Installed", "green"],
  published: ["● Published", "green"],
  pending_publication: ["◐ Awaiting publication", "yellow"],
  pending_sync: ["◐ Awaiting sync", "yellow"],
  pending_install: ["◐ Awaiting install", "yellow"],
  not_distributed: ["○ Not distributed", "dim"],
  failed: ["! Failed", "red"]
};
async function withToolkitProgress(enabled, label, action, intervalMs = 1e4) {
  if (!enabled)
    return action(() => {});
  processOutput.stderr.write(`→ ${label}
`);
  const started = performance.now();
  let phase = "";
  const timer = setInterval(() => {
    const elapsed = Math.floor((performance.now() - started) / 1000);
    const detail = phase ? ` · ${phase}` : "";
    processOutput.stderr.write(`  ${label}${detail} · ${elapsed}s elapsed
`);
  }, intervalMs);
  timer.unref();
  try {
    return await action((value) => {
      phase = value;
    });
  } finally {
    clearInterval(timer);
  }
}
var plain = (value) => value;
var targetWidth = Math.max(...Object.values(toolkitTargetLabels).map(displayWidth));
function terminalLayout(options) {
  const c3 = import_picocolors.default.createColors(options.color ?? (process.stdout.isTTY === true && import_picocolors.default.isColorSupported));
  const width = Math.max(16, Math.min(options.columns || process.stdout.columns || 96, 104));
  const title = (subtitle) => [
    ...wrapTerminalText(toolkitName, width).map(c3.bold),
    ...wrapTerminalText(subtitle, width).map(c3.dim),
    ""
  ];
  const detail = (value) => value.split(/\r?\n/).flatMap((line) => wrapTerminalText(terminalText(line), width - 2).map((text) => `  ${text}`));
  return { c: c3, width, title, detail };
}
function tableRow(widths, values, styles) {
  const cells = values.map((value, index) => wrapTerminalText(value, widths[index]));
  const height = Math.max(...cells.map((cell) => cell.length));
  return Array.from({ length: height }, (_3, line) => cells.map((cell, index) => {
    const value = cell[line] ?? "";
    const padding = index === cells.length - 1 ? "" : " ".repeat(widths[index] - displayWidth(value));
    return styles[index](value) + padding;
  }).join("  ").trimEnd());
}
function statusLabel(status) {
  return Object.hasOwn(statuses, status) ? statuses[status] : ["? Unknown", "dim"];
}
function packageContents(skills, mcp, hooks) {
  return [
    ...skills ? [`${skills} ${skills === 1 ? "skill" : "skills"}`] : [],
    ...mcp ? [`${mcp} MCP`] : [],
    ...hooks ? [`${hooks} ${hooks === 1 ? "hook" : "hooks"}`] : []
  ].join(" · ");
}
function claudeSurfaceFields(result, details, preview) {
  const surfaces = toolkitRecord(result.surfaces);
  if (!surfaces)
    return [];
  const fields = [];
  for (const [name, value] of [
    ["Work", surfaces.desktop],
    ["Code", surfaces.code]
  ]) {
    const surface = toolkitRecord(value);
    if (!surface)
      continue;
    const label = statusLabel(String(surface.status))[0];
    const version = typeof surface.version === "string" ? ` · ${surface.version}` : "";
    fields.push(`${name}  ${label}${version}`);
    if (typeof surface.detail === "string" && (details || surface.status === "failed" || String(surface.status).startsWith("pending_")))
      fields.push(`  ${surface.detail}`);
    if (details || preview) {
      if (typeof surface.artifact === "string")
        fields.push(`  Artifact  ${surface.artifact}`);
      if (typeof surface.destination === "string")
        fields.push(`  Destination  ${surface.destination}`);
      if (typeof surface.marketplace === "string")
        fields.push(`  Marketplace  ${surface.marketplace}`);
    }
  }
  return fields;
}
function formatToolkitStatus(rows2, source, options = {}) {
  const { c: c3, width, title, detail } = terminalLayout(options);
  const headings = ["Target", "Last result", "Version", "Current package"];
  const widths = [targetWidth, 23, 9, width - targetWidth - 38];
  const wide = widths[3] >= displayWidth(headings[3]);
  const release2 = "release" in source ? source.release : undefined;
  const lines = title(release2 ? `Source release ${release2.version}` : "Source release unavailable");
  const details = [];
  if (wide) {
    lines.push(...tableRow(widths, headings, headings.map(() => c3.bold)), c3.dim("─".repeat(width)));
  }
  for (const [index, { target, result }] of rows2.entries()) {
    const status = String(result.status);
    const [label, tone] = statusLabel(status);
    const version = typeof result.version === "string" ? terminalText(result.version) : "—";
    const name = toolkitTargetLabels[target];
    const skills = release2?.skills.filter((skill) => skill.targets.includes(target)).length;
    const hooks = release2 ? selectedToolkitHooks(release2, target) : [];
    const mcp = new Set([
      ...(release2?.mcp ?? []).filter((server) => server.targets.includes(target)).map(({ name: name2 }) => name2),
      ...hooks.map(({ feedback }) => feedback).filter((feedback) => feedback !== "markdown")
    ]);
    const contents = packageContents(skills ?? 0, mcp.size, hooks.length);
    const packageLabel = release2 ? contents || "No package" : "—";
    if (wide) {
      lines.push(...tableRow(widths, [name, label, version, packageLabel], [c3.bold, c3[tone], plain, contents ? plain : c3.dim]));
    } else {
      if (index > 0)
        lines.push("");
      lines.push(...wrapTerminalText(name, width).map(c3.bold));
      lines.push(...wrapTerminalText(`  ${label}  ${version}`, width).map(c3[tone]));
      lines.push(...wrapTerminalText(`  Package  ${packageLabel}`, width).map(c3.dim));
    }
    const pending = status.startsWith("pending_") && (!release2 || contents.length > 0 && result.version === release2.version);
    const actionable = pending || status === "failed";
    const fields = [];
    if (target !== "claude-3p" && (actionable || options.details) && typeof result.detail === "string")
      fields.push(result.detail);
    if (target === "claude-3p")
      fields.push(...claudeSurfaceFields(result, Boolean(options.details), false));
    if ((options.details || pending && status !== "pending_sync") && typeof result.artifact === "string")
      fields.push(`Artifact  ${result.artifact}`);
    if (options.details && typeof result.destination === "string")
      fields.push(`Destination  ${result.destination}`);
    if (fields.length)
      details.push("", ...wrapTerminalText(name, width).map(c3.bold), ...fields.flatMap(detail));
  }
  if ("error" in source)
    details.push("", c3.bold("Toolkit source"), ...detail(source.error));
  return [...lines, ...details].join(`
`);
}
function formatToolkitDistribution(rows2, version, options = {}) {
  const { c: c3, width, title, detail } = terminalLayout(options);
  const lines = title(`${options.dryRun ? "Preview" : "Distribution"} · ${version}`);
  const tableWidth = Math.min(width, 72);
  const widths = [targetWidth, 23, tableWidth - targetWidth - 27];
  const headings = ["Target", "Result", "Contents"];
  const wide = widths[2] >= displayWidth(headings[2]);
  const active = rows2.filter(({ status }) => status !== "skipped");
  const skipped = rows2.filter(({ status }) => status === "skipped");
  const actions = [];
  if (wide && active.length) {
    lines.push(...tableRow(widths, headings, headings.map(() => c3.bold)), c3.dim("─".repeat(tableWidth)));
  }
  for (const row of active) {
    const name = toolkitTargetLabels[row.target];
    const [label, tone] = statusLabel(row.status);
    const skills = Array.isArray(row.skills) ? row.skills : [];
    const mcp = Array.isArray(row.bindings) ? row.bindings : [];
    const hooks = Array.isArray(row.hooks) ? row.hooks : [];
    const contents = packageContents(skills.length, mcp.length, hooks.length) || "—";
    if (wide) {
      lines.push(...tableRow(widths, [name, label, contents], [c3.bold, c3[tone], plain]));
    } else {
      lines.push(...wrapTerminalText(name, width).map(c3.bold));
      lines.push(...detail(label).map(c3[tone]), ...detail(contents));
    }
    const pending = row.status.startsWith("pending_");
    const fields = [];
    if (row.target !== "claude-3p" && (pending || row.status === "installed") && typeof row.detail === "string")
      fields.push(row.detail);
    if (row.target === "claude-3p")
      fields.push(...claudeSurfaceFields(row, Boolean(options.details), Boolean(options.dryRun)));
    if (row.status === "planned" || options.details) {
      if (skills.length)
        fields.push(`Skills  ${skills.map(({ name: name2 }) => name2).join(", ")}`);
      if (mcp.length)
        fields.push(`MCP  ${mcp.join(", ")}`);
      if (hooks.length)
        fields.push(`Hooks  ${hooks.join(", ")}`);
    }
    const needsArtifact = row.status === "pending_publication" || row.status === "pending_install";
    if (row.target !== "claude-3p" && (options.details || needsArtifact) && typeof row.artifact === "string")
      fields.push(`Artifact  ${row.artifact}`);
    if (row.target !== "claude-3p" && options.details && typeof row.destination === "string")
      fields.push(`Destination  ${row.destination}`);
    if (options.details && Array.isArray(row.files) && row.files.length)
      fields.push(`Files  ${row.files.join(", ")}`);
    const update = toolkitRecord(row.chatgptUpdate);
    if (row.status === "pending_publication" && Array.isArray(update?.deletePaths) && update.deletePaths.length)
      fields.push(`Verify and remove  ${update.deletePaths.join(", ")}`);
    if (fields.length)
      actions.push("", ...wrapTerminalText(name, width).map(c3.bold), ...fields.flatMap(detail));
  }
  if (skipped.length) {
    if (active.length)
      lines.push("");
    lines.push(...wrapTerminalText(`Skipped (${skipped.length}) · No package selected`, width).map(c3.dim), ...detail(skipped.map(({ target }) => toolkitTargetLabels[target]).join(" · ")));
  }
  return [...lines, ...actions].join(`
`);
}
function formatDistributionFailures(rows2, options = {}) {
  const { c: c3, width, detail } = terminalLayout({
    ...options,
    color: options.color ?? (process.stderr.isTTY === true && import_picocolors.default.isColorSupported)
  });
  return rows2.filter(({ status }) => status === "failed").flatMap(({ target, detail: reason }) => [
    ...wrapTerminalText(toolkitTargetLabels[target], width).map(c3.red),
    ...detail(typeof reason === "string" ? reason : "Distribution failed.")
  ]).join(`
`);
}

// src/command/ai-toolkit.command.ts
function publicPlan({
  files: _files,
  directory: _directory,
  mcpBindings: _mcpBindings,
  stdioBindings: _stdioBindings,
  hooks,
  ...plan
}) {
  return { ...plan, hooks: hooks.map(({ name }) => name) };
}
function message(error) {
  return error instanceof Error ? error.message : String(error);
}
function redactMcpDetails(detail, plan) {
  return Object.values(plan?.mcpBindings ?? {}).reduce((description2, { url, apiKey }) => {
    const redacted = description2.replaceAll(url, "[configured MCP URL]");
    return apiKey ? redacted.replaceAll(apiKey, "[configured MCP API key]") : redacted;
  }, detail);
}
function resultPath(state, target) {
  return join15(state, "results", `${target}.json`);
}
async function chatgptUpdateFor(plan, state) {
  const receipt = await readToolkitRecord(join15(state, "chatgpt-publication.json"));
  if (!isToolkitReleaseVersion(receipt?.version) || receipt.version === plan.version || typeof receipt.archiveSha256 !== "string" || typeof receipt.accountPluginId !== "string" || typeof receipt.releaseId !== "string")
    return;
  for (const archiveTarget of ["chatgpt-web", "chatgpt"]) {
    const path = chatgptToolkitArchivePath(state, receipt.version, archiveTarget);
    let previous;
    try {
      previous = await readFile14(path);
    } catch (error) {
      if (toolkitMissing(error))
        continue;
      throw error;
    }
    if (createHash3("sha256").update(previous).digest("hex") === receipt.archiveSha256) {
      return {
        accountPluginId: receipt.accountPluginId,
        previousReleaseId: receipt.releaseId,
        deletePaths: removedChatgptSkillPaths(previous, plan)
      };
    }
  }
}
async function statusFor(target, paths, inspectCode) {
  let saved = await readToolkitRecord(resultPath(paths.state, target));
  const legacy = legacyToolkitTargets[target];
  if (!saved && legacy)
    saved = await readToolkitRecord(resultPath(paths.state, legacy));
  if (!saved)
    return { target, status: "not_distributed" };
  const previous = { ...saved, target };
  if (target === "chatgpt-web" && previous.status === "pending_publication") {
    const receipt = await readToolkitRecord(join15(paths.state, "chatgpt-publication.json"));
    if (receipt?.version === previous.version && receipt?.archiveSha256 === previous.archiveSha256 && typeof receipt?.accountPluginId === "string" && typeof receipt.releaseId === "string") {
      return {
        ...previous,
        status: "published",
        detail: receipt.url,
        accountPluginId: receipt.accountPluginId,
        releaseId: receipt.releaseId
      };
    }
  }
  if (target === "claude-3p") {
    const previousSurfaces = toolkitRecord(previous.surfaces);
    let desktop = toolkitRecord(previousSurfaces?.desktop) ?? {
      status: previous.status,
      version: previous.version,
      detail: previous.detail,
      artifact: previous.artifact,
      destination: previous.destination
    };
    const receipt = await readToolkitRecord(join15(paths.state, "claude-3p-sync.json"));
    if (desktop.status === "pending_sync" && receipt?.version === previous.version && receipt?.pluginId === previous.pluginId && typeof receipt?.marker === "string" && receipt.marker.trim()) {
      desktop = {
        ...desktop,
        status: "installed",
        detail: `Verified in Claude Work: ${receipt.marker}`
      };
    }
    const code = await inspectCode(paths);
    if (code.status === "installed" && code.version !== previous.version) {
      code.status = "pending_install";
      code.detail = `Claude Code has ${code.version}; run chc ai-toolkit distribute --target claude-3p for ${previous.version}.`;
    }
    const status = desktop.status === "failed" || code.status === "failed" ? "failed" : code.status !== "installed" ? "pending_install" : desktop.status;
    return {
      ...previous,
      status,
      detail: [desktop.detail, code.detail].filter(Boolean).join(" "),
      surfaces: { desktop, code }
    };
  }
  if (target === "deepseek-harness" && previous.status === "pending_install" && typeof previous.pluginId === "string" && typeof previous.version === "string" && await isDshDesktopToolkitInstalled(paths, previous.pluginId, previous.version)) {
    return { ...previous, status: "installed", detail: undefined };
  }
  return previous;
}
function outputJson(subcommand, rows2) {
  const failed = rows2.some((row) => row.status === "failed");
  writeJsonValue(processOutput, {
    ok: !failed,
    command: `ai-toolkit ${subcommand}`,
    result: rows2
  });
  if (failed)
    process.exitCode = 1;
}
function createAiToolkitCommand(deps = {
  source: () => join15(getCliRuntimeRoot(), "ai-toolkit"),
  paths: toolkitPathsFor,
  install: installToolkitTarget
}) {
  const distribute = defineCommand({
    meta: {
      name: "distribute",
      description: "Build and distribute Cthu AI Toolkit plugins."
    },
    args: {
      ...cliContractArgs,
      target: {
        type: "string",
        default: "all",
        description: `all or one of ${toolkitTargets.join(", ")}`
      },
      "dry-run": {
        type: "boolean",
        description: "Preview without writing artifacts or installing plugins"
      },
      details: {
        type: "boolean",
        description: "Include package contents and artifact and destination paths"
      },
      "dsh-profile": {
        type: "string",
        default: "desktop",
        description: "DeepSeek Harness profile"
      }
    },
    run: ({ args }) => runObservedCliCommand(args, { command: "ai-toolkit", subcommand: "distribute" }, async (scope) => {
      try {
        const targets = selectToolkitTargets(args.target);
        const profile = args["dsh-profile"];
        if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(profile))
          throw new Error("Invalid DeepSeek Harness profile name");
        const paths = deps.paths(profile);
        const dryRun = args["dry-run"];
        const showProgress = !dryRun && !scope.context.json && !scope.context.quiet;
        const release2 = await withToolkitProgress(showProgress, "Reading Cthu AI Toolkit release", () => readToolkitRelease(deps.source()));
        const rows2 = [];
        for (const target of targets) {
          let plan;
          let report;
          try {
            const selectedPlan = await planToolkitTarget(release2, target, paths);
            plan = selectedPlan;
            if (!plan.skills.length && !plan.bindings.length && !plan.hooks.length) {
              rows2.push({
                target,
                version: release2.version,
                pluginId: plan.pluginId,
                skills: [],
                bindings: [],
                hooks: [],
                status: "skipped",
                detail: "No skills, MCP servers, or hooks select this target."
              });
              continue;
            }
            report = {
              ...publicPlan(plan),
              ...dryRun ? {
                status: "planned",
                files: Object.keys(plan.files),
                ...target === "claude-3p" ? {
                  surfaces: {
                    desktop: {
                      status: "planned",
                      version: plan.version,
                      artifact: plan.artifact,
                      destination: plan.destination
                    },
                    code: {
                      status: "planned",
                      version: plan.version,
                      artifact: claudeCodePluginDirectory(plan),
                      destination: `Claude Code user plugin ${plan.pluginId}@cthu-ai-toolkit`,
                      marketplace: claudeCodeMarketplacePath(paths)
                    }
                  }
                } : {}
              } : await withToolkitProgress(showProgress, `Distributing to ${toolkitTargetLabels[target]}`, (reportPhase) => deps.install(selectedPlan, release2.root, paths, undefined, reportPhase))
            };
            if ("detail" in report && report.detail)
              report.detail = redactMcpDetails(report.detail, plan);
            if ("surfaces" in report && report.surfaces) {
              for (const surface of Object.values(report.surfaces)) {
                if (surface.detail)
                  surface.detail = redactMcpDetails(surface.detail, plan);
              }
            }
            if (report.status === "pending_publication") {
              report.archiveSha256 = createHash3("sha256").update(await readFile14(plan.artifact)).digest("hex");
              report.chatgptUpdate = await chatgptUpdateFor(plan, paths.state);
              if (!report.chatgptUpdate && report.detail)
                report.detail += " For updates, verify the previous managed inventory before publishing.";
            }
          } catch (error) {
            const detail = redactMcpDetails(message(error), plan);
            const result = {
              ...plan ? publicPlan(plan) : { target, version: release2.version },
              status: "failed",
              detail
            };
            if (!dryRun)
              await writeToolkitFile(resultPath(paths.state, target), toolkitJson(result));
            rows2.push(result);
            continue;
          }
          if (!dryRun)
            await writeToolkitFile(resultPath(paths.state, target), toolkitJson(report));
          rows2.push(report);
        }
        if (scope.context.json) {
          outputJson("distribute", rows2);
          return;
        }
        if (!scope.context.quiet)
          writeHumanStatus(scope.context, processOutput, formatToolkitDistribution(rows2, release2.version, {
            dryRun,
            details: args.details
          }));
        if (rows2.some(({ status: status2 }) => status2 === "failed")) {
          processOutput.stderr.write(`
${formatDistributionFailures(rows2)}
`);
          process.exitCode = 1;
        }
      } catch (error) {
        const failure = createCliError("invalid_option", message(error));
        scope.fail(failure);
        writeCommandError(scope.context, processOutput, failure);
        process.exitCode = failure.exitCode;
      }
    })
  });
  const status = defineCommand({
    meta: {
      name: "status",
      description: "Show the latest distribution result for each AI tool."
    },
    args: {
      ...cliContractArgs,
      details: {
        type: "boolean",
        description: "Include artifact and destination paths from saved results"
      }
    },
    run: ({ args }) => runObservedCliCommand(args, { command: "ai-toolkit", subcommand: "status" }, async (scope) => {
      const paths = deps.paths("desktop");
      const rows2 = await Promise.all(toolkitTargets.map(async (target) => {
        try {
          return await statusFor(target, paths, deps.inspectCode ?? ((current) => inspectClaudeCodeToolkit(current, hostRunner(current.home))));
        } catch (error) {
          return { target, status: "failed", detail: message(error) };
        }
      }));
      if (scope.context.json) {
        outputJson("status", rows2);
        return;
      }
      const failed = rows2.filter((row) => row.status === "failed");
      if (failed.length)
        process.exitCode = 1;
      if (scope.context.quiet) {
        for (const row of failed)
          processOutput.stderr.write(`${row.target}: ${row.detail}
`);
        return;
      }
      const source = await Promise.resolve().then(() => readToolkitRelease(deps.source())).then((release2) => ({ release: release2 }), (error) => ({ error: message(error) }));
      writeHumanStatus(scope.context, processOutput, formatToolkitStatus(toolkitTargets.map((target, index) => ({
        target,
        result: rows2[index]
      })), source, { details: args.details }));
    })
  });
  return defineCommand({
    meta: {
      name: "ai-toolkit",
      description: "Distribute Cthu AI Toolkit to AI tools."
    },
    subCommands: { distribute, status }
  });
}

// src/domain/completion-candidates.ts
async function resolveValue2(value) {
  if (typeof value === "function") {
    return await value();
  }
  return await value;
}
function toKebabCase(value) {
  return value.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);
}
async function getSubCommands(command) {
  const subCommands = await resolveValue2(command.subCommands);
  if (!subCommands) {
    return {};
  }
  const entries = await Promise.all(Object.entries(subCommands).map(async ([name, value]) => [
    name,
    await resolveValue2(value)
  ]));
  const publicNames = new Set(getCommandRegistrations(command)?.filter((registration) => registration.visibility === "public").map((registration) => registration.name));
  return Object.fromEntries(publicNames.size === 0 ? entries : entries.filter(([name]) => publicNames.has(name)));
}
async function getArgs(command) {
  return await resolveValue2(command.args) ?? {};
}
function isFlag(word) {
  return word.startsWith("-");
}
function isCompleteFlag(word) {
  return word.startsWith("--") && word.length > 2 && !word.includes("=");
}
function flagName(name, _arg) {
  return `--${toKebabCase(name)}`;
}
async function traverseCommand(rootCommand, completedWords) {
  let command = rootCommand;
  const path = [];
  let skipFlagValue = false;
  for (const word of completedWords) {
    if (skipFlagValue) {
      skipFlagValue = false;
      continue;
    }
    if (isFlag(word)) {
      const args = await getArgs(command);
      const arg = Object.entries(args).find(([name]) => flagName(name, args[name]) === word)?.[1];
      skipFlagValue = arg?.type === "string";
      continue;
    }
    const subCommands = await getSubCommands(command);
    const next = subCommands[word];
    if (!next) {
      return { command, path };
    }
    command = next;
    path.push(word);
  }
  return { command, path };
}
function filterByPrefix(candidates, prefix) {
  return [...new Set(candidates)].filter((candidate) => candidate.startsWith(prefix)).sort((a2, b3) => a2.localeCompare(b3));
}
async function getFlagCandidates(command, completedWords, prefix) {
  const args = await getArgs(command);
  const used = new Set(completedWords.filter(isCompleteFlag));
  const candidates = Object.entries(args).filter(([, arg]) => arg.type !== "positional").map(([name, arg]) => flagName(name, arg)).filter((candidate) => !used.has(candidate));
  return filterByPrefix(candidates, prefix);
}
async function getCompletionCandidates({
  rootCommand,
  words
}) {
  const currentWord = words.at(-1) ?? "";
  const completedWords = words.slice(0, -1);
  const state = await traverseCommand(rootCommand, completedWords);
  if (!state) {
    return [];
  }
  if (currentWord.startsWith("-")) {
    return getFlagCandidates(state.command, completedWords, currentWord);
  }
  const positionalCandidates = getPositionalCandidateProvider(state.command);
  const subCommands = await getSubCommands(state.command);
  const dynamicCandidates = positionalCandidates ? await positionalCandidates({
    currentWord,
    completedWords,
    path: state.path
  }) : [];
  const staticCandidates = completedWords.length === state.path.length ? Object.keys(subCommands) : [];
  return filterByPrefix([...staticCandidates, ...dynamicCandidates], currentWord);
}

// src/infra/shell-completion-profile.ts
import { execFile } from "node:child_process";
import { mkdir as mkdir8, readFile as readFile15, writeFile as writeFile6 } from "node:fs/promises";
import { homedir as homedir5, platform as platform2 } from "node:os";
import { dirname as dirname13, join as join16 } from "node:path";
import { promisify } from "node:util";
var supportedCompletionShells = ["powershell", "zsh"];
var powershellProfileEnv = "CHC_COMPLETION_POWERSHELL_PROFILE";
var zshProfileEnv = "CHC_COMPLETION_ZSH_PROFILE";
var powershellCompletionLoadLine = "chc completion powershell | Out-String | Invoke-Expression";
var powershellCompletionReloadHint = `Restart PowerShell to load it, or run: ${powershellCompletionLoadLine}`;
var legacyPowerShellCompletionComment = "# CthuTool CLI completion";
var completionStartMarker = "# >>> cthutool chc completion >>>";
var completionEndMarker = "# <<< cthutool chc completion <<<";
var powershellCompletionBlock = `${completionStartMarker}
${powershellCompletionLoadLine}
${completionEndMarker}`;
var zshCompletionLoadLine = "source <(chc completion zsh)";
var zshCompletionBlock = `${completionStartMarker}
if (( ! $+functions[compdef] )); then
  autoload -Uz compinit
  compinit
fi
${zshCompletionLoadLine}
${completionEndMarker}`;
var execFileAsync = promisify(execFile);
function isCompletionShell(value) {
  return supportedCompletionShells.some((shell) => shell === value);
}
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function removeManagedCompletionBlock(content) {
  const pattern = new RegExp(`${escapeRegExp(completionStartMarker)}\\r?\\n[\\s\\S]*?\\r?\\n${escapeRegExp(completionEndMarker)}\\r?\\n?`, "g");
  const nextContent = content.replace(pattern, "");
  return { content: nextContent, removed: nextContent !== content };
}
function removeLegacyCompletionBlock(content) {
  const legacyBlockPattern = new RegExp(`${escapeRegExp(legacyPowerShellCompletionComment)}\\r?\\n${escapeRegExp(powershellCompletionLoadLine)}\\r?\\n?`, "g");
  return content.replace(legacyBlockPattern, "");
}
function removeLegacyZshCompletionLine(content) {
  const legacyLinePattern = new RegExp(`^${escapeRegExp(zshCompletionLoadLine)}\\r?\\n?`, "gm");
  return content.replace(legacyLinePattern, "");
}
async function readTextIfExists(path) {
  try {
    return await readFile15(path, "utf8");
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
      return "";
    }
    throw error;
  }
}
async function resolvePowerShellProfilePath() {
  const override = process.env[powershellProfileEnv]?.trim();
  if (override) {
    return override;
  }
  for (const executable of ["pwsh", "powershell"]) {
    try {
      const { stdout: stdout2 } = await execFileAsync(executable, [
        "-NoProfile",
        "-NonInteractive",
        "-Command",
        "$PROFILE.CurrentUserCurrentHost"
      ]);
      const profilePath = stdout2.trim();
      if (profilePath.length > 0) {
        return profilePath;
      }
    } catch {}
  }
  if (platform2() === "win32") {
    return join16(process.env.USERPROFILE || homedir5(), "Documents", "PowerShell", "Microsoft.PowerShell_profile.ps1");
  }
  return join16(homedir5(), ".config", "powershell", "Microsoft.PowerShell_profile.ps1");
}
function resolveZshProfilePath() {
  const override = process.env[zshProfileEnv]?.trim();
  if (override) {
    return override;
  }
  const zdotdir = process.env.ZDOTDIR?.trim();
  return join16(zdotdir || homedir5(), ".zshrc");
}
async function loadCompletionProfile(shell) {
  const path = shell === "powershell" ? await resolvePowerShellProfilePath() : resolveZshProfilePath();
  const content = await readTextIfExists(path);
  const state = {
    shell,
    path,
    enabled: content.includes(completionStartMarker) && content.includes(completionEndMarker),
    reloadHint: shell === "powershell" ? powershellCompletionReloadHint : `Restart zsh to load it, or run: source ${path}`
  };
  return { state, content };
}
async function readCompletionProfile(shell) {
  return (await loadCompletionProfile(shell)).state;
}
async function setCompletionProfile(shell, enabled) {
  const { state, content } = await loadCompletionProfile(shell);
  const cleaned = removeManagedCompletionBlock(content);
  if (!enabled) {
    if (cleaned.removed)
      await writeFile6(state.path, cleaned.content);
  } else {
    const migrated = shell === "powershell" ? removeLegacyCompletionBlock(cleaned.content) : removeLegacyZshCompletionLine(cleaned.content);
    const prefix = migrated.length === 0 || migrated.endsWith(`
`) ? migrated : `${migrated}
`;
    const block = shell === "powershell" ? powershellCompletionBlock : zshCompletionBlock;
    const next = `${prefix}${block}
`;
    if (next !== content) {
      await mkdir8(dirname13(state.path), { recursive: true });
      await writeFile6(state.path, next);
    }
  }
  return { ...state, previouslyEnabled: state.enabled, enabled };
}

// src/command/completion.command.ts
var emptyCompletionWord = "__cthutool_empty_completion_word__";
var powershellScript = `Register-ArgumentCompleter -Native -CommandName chc -ScriptBlock {
  param($wordToComplete, $commandAst, $cursorPosition)
  $words = @($commandAst.CommandElements | Select-Object -Skip 1 | ForEach-Object { $_.Extent.Text })
  if ($words.Count -eq 0 -or $words[-1] -ne $wordToComplete) {
    if ($wordToComplete -eq '') {
      $words += '__cthutool_empty_completion_word__'
    } else {
      $words += $wordToComplete
    }
  }
  chc __complete @words | ForEach-Object {
    $completionText = if ($_.StartsWith('-')) { $_ } else { "$_ " }
    [System.Management.Automation.CompletionResult]::new($completionText, $_, 'ParameterValue', $_)
  }
}
`;
var zshScript = `#compdef chc
_chc_completion() {
  local -a candidates
  candidates=("\${(@f)$(chc __complete "\${words[@]:1}")}")
  compadd -- "\${candidates[@]}"
}
compdef _chc_completion chc
`;
var completionShellScripts = {
  powershell: powershellScript,
  zsh: zshScript
};
function createCompletionShellCommand(shell) {
  return defineCommand({
    meta: {
      name: shell,
      description: `Print the ${shell} completion adapter.`
    },
    async run({ args }) {
      await runObservedCliCommand(args, { command: "completion", subcommand: shell }, async () => {
        process.stdout.write(completionShellScripts[shell]);
        process.exitCode = 0;
      });
    }
  });
}
function createCompletionProfileCommand(action) {
  const command = defineCommand({
    meta: {
      name: action,
      description: `${action[0]?.toUpperCase()}${action.slice(1)} persistent shell completion.`
    },
    args: {
      shell: {
        type: "positional",
        description: "Shell profile to manage (powershell or zsh)",
        required: true
      }
    },
    async run({ args }) {
      await runObservedCliCommand(args, { command: "completion", subcommand: action }, async ({ fail }) => {
        const shell = typeof args.shell === "string" ? args.shell : "";
        if (!isCompletionShell(shell)) {
          const error = createCliError("invalid_option", `unsupported managed completion shell: ${shell || "<missing>"}`);
          fail(error, { details: { action, shell } });
          process.stderr.write(`${error.message}
`);
          process.exitCode = error.exitCode;
          return;
        }
        try {
          const state = action === "status" ? await readCompletionProfile(shell) : await setCompletionProfile(shell, action === "enable");
          const label = shell === "powershell" ? "PowerShell" : "zsh";
          const status = state.enabled ? "previouslyEnabled" in state && state.previouslyEnabled ? "already enabled" : "enabled" : "disabled";
          process.stdout.write(`${label} completion ${status}: ${state.path}
`);
          if (state.enabled)
            process.stdout.write(`${state.reloadHint}
`);
          process.exitCode = 0;
        } catch (error) {
          const cliError = createCliError("invalid_option", error instanceof Error ? error.message : String(error));
          fail(cliError, { details: { action, shell } });
          process.stderr.write(`${cliError.message}
`);
          process.exitCode = cliError.exitCode;
        }
      });
    }
  });
  return registerPositionalCandidates(command, ({ completedWords, path }) => completedWords.length === path.length ? supportedCompletionShells : []);
}
function createCompletionCommand() {
  const registrations = [
    ...supportedCompletionShells.map((shell) => ({
      name: shell,
      command: createCompletionShellCommand(shell),
      visibility: "public",
      bareBehavior: "run"
    })),
    ...["enable", "disable", "status"].map((action) => ({
      name: action,
      command: createCompletionProfileCommand(action),
      visibility: "public",
      bareBehavior: "run"
    }))
  ];
  return registerCommandGroup(defineCommand({
    meta: {
      name: "completion",
      description: "Print or manage shell completion setup."
    },
    subCommands: buildRegisteredSubCommands(registrations)
  }), registrations);
}
var completionCommand = createCompletionCommand();
function createInternalCompleteCommand(resolveRootCommand) {
  return defineCommand({
    meta: {
      name: "__complete",
      description: "Internal shell completion protocol."
    },
    async run({ rawArgs }) {
      try {
        const words = rawArgs.map((word) => word === emptyCompletionWord ? "" : word);
        const candidates = await getCompletionCandidates({
          rootCommand: resolveRootCommand(),
          words
        });
        if (candidates.length > 0) {
          process.stdout.write(`${candidates.join(`
`)}
`);
        }
        process.exitCode = 0;
      } catch {
        process.exitCode = 0;
      }
    }
  });
}

// src/command/config.command.ts
import { homedir as homedir10 } from "node:os";
import { resolve as resolve13 } from "node:path";

// ../../node_modules/.pnpm/@clack+core@1.4.1/node_modules/@clack/core/dist/index.mjs
import { styleText } from "node:util";
import { stdout as stdout2, stdin as stdin2 } from "node:process";
import * as l2 from "node:readline";
import l__default from "node:readline";

// ../../node_modules/.pnpm/fast-string-truncated-width@3.0.3/node_modules/fast-string-truncated-width/dist/utils.js
var getCodePointsLength = (() => {
  const SURROGATE_PAIR_RE = /[\uD800-\uDBFF][\uDC00-\uDFFF]/g;
  return (input) => {
    let surrogatePairsNr = 0;
    SURROGATE_PAIR_RE.lastIndex = 0;
    while (SURROGATE_PAIR_RE.test(input)) {
      surrogatePairsNr += 1;
    }
    return input.length - surrogatePairsNr;
  };
})();
var isFullWidth2 = (x3) => {
  return x3 === 12288 || x3 >= 65281 && x3 <= 65376 || x3 >= 65504 && x3 <= 65510;
};
var isWideNotCJKTNotEmoji = (x3) => {
  return x3 === 8987 || x3 === 9001 || x3 >= 12272 && x3 <= 12287 || x3 >= 12289 && x3 <= 12350 || x3 >= 12441 && x3 <= 12543 || x3 >= 12549 && x3 <= 12591 || x3 >= 12593 && x3 <= 12686 || x3 >= 12688 && x3 <= 12771 || x3 >= 12783 && x3 <= 12830 || x3 >= 12832 && x3 <= 12871 || x3 >= 12880 && x3 <= 19903 || x3 >= 65040 && x3 <= 65049 || x3 >= 65072 && x3 <= 65106 || x3 >= 65108 && x3 <= 65126 || x3 >= 65128 && x3 <= 65131 || x3 >= 127488 && x3 <= 127490 || x3 >= 127504 && x3 <= 127547 || x3 >= 127552 && x3 <= 127560 || x3 >= 131072 && x3 <= 196605 || x3 >= 196608 && x3 <= 262141;
};

// ../../node_modules/.pnpm/fast-string-truncated-width@3.0.3/node_modules/fast-string-truncated-width/dist/index.js
var ANSI_RE = /[\u001b\u009b][[()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nqry=><]|\u001b\]8;[^;]*;.*?(?:\u0007|\u001b\u005c)/y;
var CONTROL_RE = /[\x00-\x08\x0A-\x1F\x7F-\x9F]{1,1000}/y;
var CJKT_WIDE_RE = /(?:(?![\uFF61-\uFF9F\uFF00-\uFFEF])[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Tangut}]){1,1000}/yu;
var TAB_RE = /\t{1,1000}/y;
var EMOJI_RE = /[\u{1F1E6}-\u{1F1FF}]{2}|\u{1F3F4}[\u{E0061}-\u{E007A}]{2}[\u{E0030}-\u{E0039}\u{E0061}-\u{E007A}]{1,3}\u{E007F}|(?:\p{Emoji}\uFE0F\u20E3?|\p{Emoji_Modifier_Base}\p{Emoji_Modifier}?|\p{Emoji_Presentation})(?:\u200D(?:\p{Emoji_Modifier_Base}\p{Emoji_Modifier}?|\p{Emoji_Presentation}|\p{Emoji}\uFE0F\u20E3?))*/yu;
var LATIN_RE = /(?:[\x20-\x7E\xA0-\xFF](?!\uFE0F)){1,1000}/y;
var MODIFIER_RE = /\p{M}+/gu;
var NO_TRUNCATION = { limit: Infinity, ellipsis: "" };
var getStringTruncatedWidth = (input, truncationOptions = {}, widthOptions = {}) => {
  const LIMIT = truncationOptions.limit ?? Infinity;
  const ELLIPSIS = truncationOptions.ellipsis ?? "";
  const ELLIPSIS_WIDTH = truncationOptions?.ellipsisWidth ?? (ELLIPSIS ? getStringTruncatedWidth(ELLIPSIS, NO_TRUNCATION, widthOptions).width : 0);
  const ANSI_WIDTH = 0;
  const CONTROL_WIDTH = widthOptions.controlWidth ?? 0;
  const TAB_WIDTH = widthOptions.tabWidth ?? 8;
  const EMOJI_WIDTH = widthOptions.emojiWidth ?? 2;
  const FULL_WIDTH_WIDTH = 2;
  const REGULAR_WIDTH = widthOptions.regularWidth ?? 1;
  const WIDE_WIDTH = widthOptions.wideWidth ?? FULL_WIDTH_WIDTH;
  const PARSE_BLOCKS = [
    [LATIN_RE, REGULAR_WIDTH],
    [ANSI_RE, ANSI_WIDTH],
    [CONTROL_RE, CONTROL_WIDTH],
    [TAB_RE, TAB_WIDTH],
    [EMOJI_RE, EMOJI_WIDTH],
    [CJKT_WIDE_RE, WIDE_WIDTH]
  ];
  let indexPrev = 0;
  let index = 0;
  let length = input.length;
  let lengthExtra = 0;
  let truncationEnabled = false;
  let truncationIndex = length;
  let truncationLimit = Math.max(0, LIMIT - ELLIPSIS_WIDTH);
  let unmatchedStart = 0;
  let unmatchedEnd = 0;
  let width = 0;
  let widthExtra = 0;
  outer:
    while (true) {
      if (unmatchedEnd > unmatchedStart || index >= length && index > indexPrev) {
        const unmatched = input.slice(unmatchedStart, unmatchedEnd) || input.slice(indexPrev, index);
        lengthExtra = 0;
        for (const char of unmatched.replaceAll(MODIFIER_RE, "")) {
          const codePoint = char.codePointAt(0) || 0;
          if (isFullWidth2(codePoint)) {
            widthExtra = FULL_WIDTH_WIDTH;
          } else if (isWideNotCJKTNotEmoji(codePoint)) {
            widthExtra = WIDE_WIDTH;
          } else {
            widthExtra = REGULAR_WIDTH;
          }
          if (width + widthExtra > truncationLimit) {
            truncationIndex = Math.min(truncationIndex, Math.max(unmatchedStart, indexPrev) + lengthExtra);
          }
          if (width + widthExtra > LIMIT) {
            truncationEnabled = true;
            break outer;
          }
          lengthExtra += char.length;
          width += widthExtra;
        }
        unmatchedStart = unmatchedEnd = 0;
      }
      if (index >= length) {
        break outer;
      }
      for (let i3 = 0, l2 = PARSE_BLOCKS.length;i3 < l2; i3++) {
        const [BLOCK_RE, BLOCK_WIDTH] = PARSE_BLOCKS[i3];
        BLOCK_RE.lastIndex = index;
        if (BLOCK_RE.test(input)) {
          lengthExtra = BLOCK_RE === CJKT_WIDE_RE ? getCodePointsLength(input.slice(index, BLOCK_RE.lastIndex)) : BLOCK_RE === EMOJI_RE ? 1 : BLOCK_RE.lastIndex - index;
          widthExtra = lengthExtra * BLOCK_WIDTH;
          if (width + widthExtra > truncationLimit) {
            truncationIndex = Math.min(truncationIndex, index + Math.floor((truncationLimit - width) / BLOCK_WIDTH));
          }
          if (width + widthExtra > LIMIT) {
            truncationEnabled = true;
            break outer;
          }
          width += widthExtra;
          unmatchedStart = indexPrev;
          unmatchedEnd = index;
          index = indexPrev = BLOCK_RE.lastIndex;
          continue outer;
        }
      }
      index += 1;
    }
  return {
    width: truncationEnabled ? truncationLimit : width,
    index: truncationEnabled ? truncationIndex : length,
    truncated: truncationEnabled,
    ellipsed: truncationEnabled && LIMIT >= ELLIPSIS_WIDTH
  };
};
var dist_default = getStringTruncatedWidth;

// ../../node_modules/.pnpm/fast-string-width@3.0.2/node_modules/fast-string-width/dist/index.js
var NO_TRUNCATION2 = {
  limit: Infinity,
  ellipsis: "",
  ellipsisWidth: 0
};
var fastStringWidth = (input, options = {}) => {
  return dist_default(input, NO_TRUNCATION2, options).width;
};
var dist_default2 = fastStringWidth;

// ../../node_modules/.pnpm/fast-wrap-ansi@0.2.2/node_modules/fast-wrap-ansi/lib/main.js
var ESC = "\x1B";
var CSI = "";
var END_CODE = 39;
var ANSI_ESCAPE_BELL = "\x07";
var ANSI_CSI = "[";
var ANSI_OSC = "]";
var ANSI_SGR_TERMINATOR = "m";
var ANSI_ESCAPE_LINK = `${ANSI_OSC}8;;`;
var GROUP_REGEX = new RegExp(`(?:\\${ANSI_CSI}(?<code>\\d+)m|\\${ANSI_ESCAPE_LINK}(?<uri>.*)${ANSI_ESCAPE_BELL})`, "y");
var getClosingCode = (openingCode) => {
  if (openingCode >= 30 && openingCode <= 37)
    return 39;
  if (openingCode >= 90 && openingCode <= 97)
    return 39;
  if (openingCode >= 40 && openingCode <= 47)
    return 49;
  if (openingCode >= 100 && openingCode <= 107)
    return 49;
  if (openingCode === 1 || openingCode === 2)
    return 22;
  if (openingCode === 3)
    return 23;
  if (openingCode === 4)
    return 24;
  if (openingCode === 7)
    return 27;
  if (openingCode === 8)
    return 28;
  if (openingCode === 9)
    return 29;
  if (openingCode === 0)
    return 0;
  return;
};
var wrapAnsiCode = (code) => `${ESC}${ANSI_CSI}${code}${ANSI_SGR_TERMINATOR}`;
var wrapAnsiHyperlink = (url) => `${ESC}${ANSI_ESCAPE_LINK}${url}${ANSI_ESCAPE_BELL}`;
var wrapWord = (rows2, word, columns) => {
  const characters = word[Symbol.iterator]();
  let isInsideEscape = false;
  let isInsideLinkEscape = false;
  let lastRow = rows2.at(-1);
  let visible = lastRow === undefined ? 0 : dist_default2(lastRow);
  let currentCharacter = characters.next();
  let nextCharacter = characters.next();
  let rawCharacterIndex = 0;
  while (!currentCharacter.done) {
    const character = currentCharacter.value;
    const characterLength = dist_default2(character);
    if (visible + characterLength <= columns) {
      rows2[rows2.length - 1] += character;
    } else {
      rows2.push(character);
      visible = 0;
    }
    if (character === ESC || character === CSI) {
      isInsideEscape = true;
      isInsideLinkEscape = word.startsWith(ANSI_ESCAPE_LINK, rawCharacterIndex + 1);
    }
    if (isInsideEscape) {
      if (isInsideLinkEscape) {
        if (character === ANSI_ESCAPE_BELL) {
          isInsideEscape = false;
          isInsideLinkEscape = false;
        }
      } else if (character === ANSI_SGR_TERMINATOR) {
        isInsideEscape = false;
      }
    } else {
      visible += characterLength;
      if (visible === columns && !nextCharacter.done) {
        rows2.push("");
        visible = 0;
      }
    }
    currentCharacter = nextCharacter;
    nextCharacter = characters.next();
    rawCharacterIndex += character.length;
  }
  lastRow = rows2.at(-1);
  if (!visible && lastRow !== undefined && lastRow.length && rows2.length > 1) {
    rows2[rows2.length - 2] += rows2.pop();
  }
};
var stringVisibleTrimSpacesRight = (string) => {
  const words = string.split(" ");
  let last = words.length;
  while (last) {
    if (dist_default2(words[last - 1])) {
      break;
    }
    last--;
  }
  if (last === words.length) {
    return string;
  }
  return words.slice(0, last).join(" ") + words.slice(last).join("");
};
var exec = (string, columns, options = {}) => {
  if (options.trim !== false && string.trim() === "") {
    return "";
  }
  let returnValue = "";
  let escapeCode;
  let escapeUrl;
  const words = string.split(" ");
  let rows2 = [""];
  let rowLength = 0;
  for (let index = 0;index < words.length; index++) {
    const word = words[index];
    if (options.trim !== false) {
      const row = rows2.at(-1) ?? "";
      const trimmed = row.trimStart();
      if (row.length !== trimmed.length) {
        rows2[rows2.length - 1] = trimmed;
        rowLength = dist_default2(trimmed);
      }
    }
    if (index !== 0) {
      if (rowLength >= columns && (options.wordWrap === false || options.trim === false)) {
        rows2.push("");
        rowLength = 0;
      }
      if (rowLength || options.trim === false) {
        rows2[rows2.length - 1] += " ";
        rowLength++;
      }
    }
    const wordLength = dist_default2(word);
    if (options.hard && wordLength > columns) {
      const remainingColumns = columns - rowLength;
      const breaksStartingThisLine = 1 + Math.floor((wordLength - remainingColumns - 1) / columns);
      const breaksStartingNextLine = Math.floor((wordLength - 1) / columns);
      if (breaksStartingNextLine < breaksStartingThisLine) {
        rows2.push("");
      }
      wrapWord(rows2, word, columns);
      rowLength = dist_default2(rows2.at(-1) ?? "");
      continue;
    }
    if (rowLength + wordLength > columns && rowLength && wordLength) {
      if (options.wordWrap === false && rowLength < columns) {
        wrapWord(rows2, word, columns);
        rowLength = dist_default2(rows2.at(-1) ?? "");
        continue;
      }
      rows2.push("");
      rowLength = 0;
    }
    if (rowLength + wordLength > columns && options.wordWrap === false) {
      wrapWord(rows2, word, columns);
      rowLength = dist_default2(rows2.at(-1) ?? "");
      continue;
    }
    rows2[rows2.length - 1] += word;
    rowLength += wordLength;
  }
  if (options.trim !== false) {
    rows2 = rows2.map((row) => stringVisibleTrimSpacesRight(row));
  }
  const preString = rows2.join(`
`);
  let inSurrogate = false;
  for (let i3 = 0;i3 < preString.length; i3++) {
    const character = preString[i3];
    returnValue += character;
    if (!inSurrogate) {
      inSurrogate = character >= "\uD800" && character <= "\uDBFF";
      if (inSurrogate) {
        continue;
      }
    } else {
      inSurrogate = false;
    }
    if (character === ESC || character === CSI) {
      GROUP_REGEX.lastIndex = i3 + 1;
      const groupsResult = GROUP_REGEX.exec(preString);
      const groups = groupsResult?.groups;
      if (groups?.code !== undefined) {
        const code = Number.parseFloat(groups.code);
        escapeCode = code === END_CODE ? undefined : code;
      } else if (groups?.uri !== undefined) {
        escapeUrl = groups.uri.length === 0 ? undefined : groups.uri;
      }
    }
    if (preString[i3 + 1] === `
`) {
      if (escapeUrl) {
        returnValue += wrapAnsiHyperlink("");
      }
      const closingCode = escapeCode ? getClosingCode(escapeCode) : undefined;
      if (escapeCode && closingCode) {
        returnValue += wrapAnsiCode(closingCode);
      }
    } else if (character === `
`) {
      if (escapeCode && getClosingCode(escapeCode)) {
        returnValue += wrapAnsiCode(escapeCode);
      }
      if (escapeUrl) {
        returnValue += wrapAnsiHyperlink(escapeUrl);
      }
    }
  }
  return returnValue;
};
var CRLF_OR_LF = /\r?\n/;
function wrapAnsi(string, columns, options) {
  return String(string).normalize().split(CRLF_OR_LF).map((line) => exec(line, columns, options)).join(`
`);
}

// ../../node_modules/.pnpm/@clack+core@1.4.1/node_modules/@clack/core/dist/index.mjs
var import_sisteransi = __toESM(require_src(), 1);
import { ReadStream } from "node:tty";
function findCursor(s2, o3, l3) {
  if (!l3.some((r3) => !r3.disabled))
    return s2;
  const t2 = s2 + o3, n2 = Math.max(l3.length - 1, 0), e2 = t2 < 0 ? n2 : t2 > n2 ? 0 : t2;
  return l3[e2].disabled ? findCursor(e2, o3 < 0 ? -1 : 1, l3) : e2;
}
function findTextCursor(s2, o3, l3, i3) {
  const t2 = i3.split(`
`);
  let n2 = 0, e2 = s2;
  for (const r3 of t2) {
    if (e2 <= r3.length)
      break;
    e2 -= r3.length + 1, n2++;
  }
  for (n2 = Math.max(0, Math.min(t2.length - 1, n2 + l3)), e2 = Math.min(e2, t2[n2].length) + o3;e2 < 0 && n2 > 0; )
    n2--, e2 += t2[n2].length + 1;
  for (;e2 > t2[n2].length && n2 < t2.length - 1; )
    e2 -= t2[n2].length + 1, n2++;
  e2 = Math.max(0, Math.min(t2[n2].length, e2));
  let h2 = 0;
  for (let r3 = 0;r3 < n2; r3++)
    h2 += t2[r3].length + 1;
  return h2 + e2;
}
var a$2 = ["up", "down", "left", "right", "space", "enter", "cancel"];
var t2 = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];
var settings = {
  actions: new Set(a$2),
  aliases: /* @__PURE__ */ new Map([
    ["k", "up"],
    ["j", "down"],
    ["h", "left"],
    ["l", "right"],
    ["\x03", "cancel"],
    ["escape", "cancel"]
  ]),
  messages: {
    cancel: "Canceled",
    error: "Something went wrong"
  },
  withGuide: true,
  date: {
    monthNames: [...t2],
    messages: {
      required: "Please enter a valid date",
      invalidMonth: "There are only 12 months in a year",
      invalidDay: (n2, e2) => `There are only ${n2} days in ${e2}`,
      afterMin: (n2) => `Date must be on or after ${n2.toISOString().slice(0, 10)}`,
      beforeMax: (n2) => `Date must be on or before ${n2.toISOString().slice(0, 10)}`
    }
  }
};
function isActionKey(n2, e2) {
  if (typeof n2 == "string")
    return settings.aliases.get(n2) === e2;
  for (const s2 of n2)
    if (s2 !== undefined && isActionKey(s2, e2))
      return true;
  return false;
}
function diffLines(i3, s2) {
  if (i3 === s2)
    return;
  const e2 = i3.split(`
`), t3 = s2.split(`
`), r3 = Math.max(e2.length, t3.length), f3 = [];
  for (let n2 = 0;n2 < r3; n2++)
    e2[n2] !== t3[n2] && f3.push(n2);
  return {
    lines: f3,
    numLinesBefore: e2.length,
    numLinesAfter: t3.length,
    numLines: r3
  };
}
var R3 = globalThis.process.platform.startsWith("win");
var CANCEL_SYMBOL = Symbol("clack:cancel");
function isCancel(e2) {
  return e2 === CANCEL_SYMBOL;
}
function setRawMode(e2, r3) {
  const o3 = e2;
  o3.isTTY && o3.setRawMode(r3);
}
function block({
  input: e2 = stdin2,
  output: r3 = stdout2,
  overwrite: o3 = true,
  hideCursor: t3 = true
} = {}) {
  const s2 = l2.createInterface({
    input: e2,
    output: r3,
    prompt: "",
    tabSize: 1
  });
  l2.emitKeypressEvents(e2, s2), e2 instanceof ReadStream && e2.isTTY && e2.setRawMode(true);
  const n2 = (f3, { name: a2, sequence: p }) => {
    const c3 = String(f3);
    if (isActionKey([c3, a2, p], "cancel")) {
      t3 && r3.write(import_sisteransi.cursor.show), process.exit(0);
      return;
    }
    if (!o3)
      return;
    const i3 = a2 === "return" ? 0 : -1, m2 = a2 === "return" ? -1 : 0;
    l2.moveCursor(r3, i3, m2, () => {
      l2.clearLine(r3, 1, () => {
        e2.once("keypress", n2);
      });
    });
  };
  return t3 && r3.write(import_sisteransi.cursor.hide), e2.once("keypress", n2), () => {
    e2.off("keypress", n2), t3 && r3.write(import_sisteransi.cursor.show), e2 instanceof ReadStream && e2.isTTY && !R3 && e2.setRawMode(false), s2.terminal = false, s2.close();
  };
}
var getColumns = (e2) => ("columns" in e2) && typeof e2.columns == "number" ? e2.columns : 80;
var getRows = (e2) => ("rows" in e2) && typeof e2.rows == "number" ? e2.rows : 20;
function wrapTextWithPrefix(e2, r3, o3, t3 = o3, s2 = o3, n2) {
  const f3 = getColumns(e2 ?? stdout2);
  return wrapAnsi(r3, f3 - o3.length, {
    hard: true,
    trim: false
  }).split(`
`).map((c3, i3, m2) => {
    const d2 = n2 ? n2(c3, i3) : c3;
    return i3 === 0 ? `${t3}${d2}` : i3 === m2.length - 1 ? `${s2}${d2}` : `${o3}${d2}`;
  }).join(`
`);
}
function runValidation(e2, n2) {
  if ("~standard" in e2) {
    const a2 = e2["~standard"].validate(n2);
    if (a2 instanceof Promise)
      throw new TypeError("Schema validation must be synchronous. Update `validate()` and remove any asynchronous logic.");
    return a2.issues?.at(0)?.message;
  }
  return e2(n2);
}

class V2 {
  input;
  output;
  _abortSignal;
  rl;
  opts;
  _render;
  _track = false;
  _prevFrame = "";
  _subscribers = /* @__PURE__ */ new Map;
  _cursor = 0;
  state = "initial";
  error = "";
  value;
  userInput = "";
  constructor(t3, e2 = true) {
    const { input: i3 = stdin2, output: n2 = stdout2, render: s2, signal: r3, ...o3 } = t3;
    this.opts = o3, this.onKeypress = this.onKeypress.bind(this), this.close = this.close.bind(this), this.render = this.render.bind(this), this._render = s2.bind(this), this._track = e2, this._abortSignal = r3, this.input = i3, this.output = n2;
  }
  unsubscribe() {
    this._subscribers.clear();
  }
  setSubscriber(t3, e2) {
    const i3 = this._subscribers.get(t3) ?? [];
    i3.push(e2), this._subscribers.set(t3, i3);
  }
  on(t3, e2) {
    this.setSubscriber(t3, { cb: e2 });
  }
  once(t3, e2) {
    this.setSubscriber(t3, { cb: e2, once: true });
  }
  emit(t3, ...e2) {
    const i3 = this._subscribers.get(t3) ?? [], n2 = [];
    for (const s2 of i3)
      s2.cb(...e2), s2.once && n2.push(() => i3.splice(i3.indexOf(s2), 1));
    for (const s2 of n2)
      s2();
  }
  prompt() {
    return new Promise((t3) => {
      if (this._abortSignal) {
        if (this._abortSignal.aborted)
          return this.state = "cancel", this.close(), t3(CANCEL_SYMBOL);
        this._abortSignal.addEventListener("abort", () => {
          this.state = "cancel", this.close();
        }, { once: true });
      }
      this.rl = l__default.createInterface({
        input: this.input,
        tabSize: 2,
        prompt: "",
        escapeCodeTimeout: 50,
        terminal: true
      }), this.rl.prompt(), this.opts.initialUserInput !== undefined && this._setUserInput(this.opts.initialUserInput, true), this.input.on("keypress", this.onKeypress), setRawMode(this.input, true), this.output.on("resize", this.render), this.render(), this.once("submit", () => {
        this.output.write(import_sisteransi.cursor.show), this.output.off("resize", this.render), setRawMode(this.input, false), t3(this.value);
      }), this.once("cancel", () => {
        this.output.write(import_sisteransi.cursor.show), this.output.off("resize", this.render), setRawMode(this.input, false), t3(CANCEL_SYMBOL);
      });
    });
  }
  _isActionKey(t3, e2) {
    return t3 === "\t";
  }
  _shouldSubmit(t3, e2) {
    return true;
  }
  _setValue(t3) {
    this.value = t3, this.emit("value", this.value);
  }
  _setUserInput(t3, e2) {
    this.userInput = t3 ?? "", this.emit("userInput", this.userInput), e2 && this._track && this.rl && (this.rl.write(this.userInput), this._cursor = this.rl.cursor);
  }
  _clearUserInput() {
    this.rl?.write(null, { ctrl: true, name: "u" }), this._setUserInput("");
  }
  onKeypress(t3, e2) {
    if (this._track && e2.name !== "return" && (e2.name && this._isActionKey(t3, e2) && this.rl?.write(null, { ctrl: true, name: "h" }), this._cursor = this.rl?.cursor ?? 0, this._setUserInput(this.rl?.line)), this.state === "error" && (this.state = "active"), e2?.name && (!this._track && settings.aliases.has(e2.name) && this.emit("cursor", settings.aliases.get(e2.name)), settings.actions.has(e2.name) && this.emit("cursor", e2.name)), t3 && (t3.toLowerCase() === "y" || t3.toLowerCase() === "n") && this.emit("confirm", t3.toLowerCase() === "y"), this.emit("key", t3, e2), e2?.name === "return" && this._shouldSubmit(t3, e2)) {
      if (this.opts.validate) {
        const i3 = runValidation(this.opts.validate, this.value);
        i3 && (this.error = i3 instanceof Error ? i3.message : i3, this.state = "error", this.rl?.write(this.userInput));
      }
      this.state !== "error" && (this.state = "submit");
    }
    isActionKey([t3, e2?.name, e2?.sequence], "cancel") && (this.state = "cancel"), (this.state === "submit" || this.state === "cancel") && this.emit("finalize"), this.render(), (this.state === "submit" || this.state === "cancel") && this.close();
  }
  close() {
    this.input.unpipe(), this.input.removeListener("keypress", this.onKeypress), this.output.write(`
`), setRawMode(this.input, false), this.rl?.close(), this.rl = undefined, this.emit(`${this.state}`, this.value), this.unsubscribe();
  }
  restoreCursor() {
    const t3 = wrapAnsi(this._prevFrame, process.stdout.columns, { hard: true, trim: false }).split(`
`).length - 1;
    this.output.write(import_sisteransi.cursor.move(-999, t3 * -1));
  }
  render() {
    const t3 = wrapAnsi(this._render(this) ?? "", process.stdout.columns, {
      hard: true,
      trim: false
    });
    if (t3 !== this._prevFrame) {
      if (this.state === "initial")
        this.output.write(import_sisteransi.cursor.hide);
      else {
        const e2 = diffLines(this._prevFrame, t3), i3 = getRows(this.output);
        if (this.restoreCursor(), e2) {
          const n2 = Math.max(0, e2.numLinesAfter - i3), s2 = Math.max(0, e2.numLinesBefore - i3);
          let r3 = e2.lines.find((o3) => o3 >= n2);
          if (r3 === undefined) {
            this._prevFrame = t3;
            return;
          }
          if (e2.lines.length === 1) {
            this.output.write(import_sisteransi.cursor.move(0, r3 - s2)), this.output.write(import_sisteransi.erase.lines(1));
            const o3 = t3.split(`
`);
            this.output.write(o3[r3]), this._prevFrame = t3, this.output.write(import_sisteransi.cursor.move(0, o3.length - r3 - 1));
            return;
          } else if (e2.lines.length > 1) {
            if (n2 < s2)
              r3 = n2;
            else {
              const h2 = r3 - s2;
              h2 > 0 && this.output.write(import_sisteransi.cursor.move(0, h2));
            }
            this.output.write(import_sisteransi.erase.down());
            const f3 = t3.split(`
`).slice(r3);
            this.output.write(f3.join(`
`)), this._prevFrame = t3;
            return;
          }
        }
        this.output.write(import_sisteransi.erase.down());
      }
      this.output.write(t3), this.state === "initial" && (this.state = "active"), this._prevFrame = t3;
    }
  }
}
function p$1(l3, e2) {
  if (l3 === undefined || e2.length === 0)
    return 0;
  const i3 = e2.findIndex((s2) => s2.value === l3);
  return i3 !== -1 ? i3 : 0;
}
function g3(l3, e2) {
  return (e2.label ?? String(e2.value)).toLowerCase().includes(l3.toLowerCase());
}
function m2(l3, e2) {
  if (e2)
    return l3 ? e2 : e2[0];
}
var T$12 = class T3 extends V2 {
  filteredOptions;
  multiple;
  isNavigating = false;
  selectedValues = [];
  focusedValue;
  #e = 0;
  #s = "";
  #t;
  #i;
  #n;
  get cursor() {
    return this.#e;
  }
  get userInputWithCursor() {
    if (!this.userInput)
      return styleText(["inverse", "hidden"], "_");
    if (this._cursor >= this.userInput.length)
      return `${this.userInput}█`;
    const e2 = this.userInput.slice(0, this._cursor), [t3, ...i3] = this.userInput.slice(this._cursor);
    return `${e2}${styleText("inverse", t3)}${i3.join("")}`;
  }
  get options() {
    return typeof this.#i == "function" ? this.#i() : this.#i;
  }
  constructor(e2) {
    super(e2), this.#i = e2.options, this.#n = e2.placeholder;
    const t3 = this.options;
    this.filteredOptions = [...t3], this.multiple = e2.multiple === true, this.#t = typeof e2.options == "function" ? e2.filter : e2.filter ?? g3;
    let i3;
    if (e2.initialValue && Array.isArray(e2.initialValue) ? this.multiple ? i3 = e2.initialValue : i3 = e2.initialValue.slice(0, 1) : !this.multiple && this.options.length > 0 && (i3 = [this.options[0].value]), i3)
      for (const s2 of i3) {
        const n2 = t3.findIndex((o3) => o3.value === s2);
        n2 !== -1 && (this.toggleSelected(s2), this.#e = n2);
      }
    this.focusedValue = this.options[this.#e]?.value, this.on("key", (s2, n2) => this.#l(s2, n2)), this.on("userInput", (s2) => this.#u(s2));
  }
  _isActionKey(e2, t3) {
    return e2 === "\t" || this.multiple && this.isNavigating && t3.name === "space" && e2 !== undefined && e2 !== "";
  }
  #l(e2, t3) {
    const i3 = t3.name === "up", s2 = t3.name === "down", n2 = t3.name === "return", o3 = this.userInput === "" || this.userInput === "\t", u3 = this.#n, h2 = this.options, f3 = u3 !== undefined && u3 !== "" && h2.some((r3) => !r3.disabled && (this.#t ? this.#t(u3, r3) : true));
    if (t3.name === "tab" && o3 && f3) {
      this.userInput === "\t" && this._clearUserInput(), this._setUserInput(u3, true), this.isNavigating = false;
      return;
    }
    i3 || s2 ? (this.#e = findCursor(this.#e, i3 ? -1 : 1, this.filteredOptions), this.focusedValue = this.filteredOptions[this.#e]?.value, this.multiple || (this.selectedValues = [this.focusedValue]), this.isNavigating = true) : n2 ? this.value = m2(this.multiple, this.selectedValues) : this.multiple ? this.focusedValue !== undefined && (t3.name === "tab" || this.isNavigating && t3.name === "space") ? this.toggleSelected(this.focusedValue) : this.isNavigating = false : (this.focusedValue && (this.selectedValues = [this.focusedValue]), this.isNavigating = false);
  }
  deselectAll() {
    this.selectedValues = [];
  }
  toggleSelected(e2) {
    this.filteredOptions.length !== 0 && (this.multiple ? this.selectedValues.includes(e2) ? this.selectedValues = this.selectedValues.filter((t3) => t3 !== e2) : this.selectedValues = [...this.selectedValues, e2] : this.selectedValues = [e2]);
  }
  #u(e2) {
    if (e2 !== this.#s) {
      this.#s = e2;
      const t3 = this.options;
      e2 && this.#t ? this.filteredOptions = t3.filter((n2) => this.#t?.(e2, n2)) : this.filteredOptions = [...t3];
      const i3 = p$1(this.focusedValue, this.filteredOptions);
      this.#e = findCursor(i3, 0, this.filteredOptions);
      const s2 = this.filteredOptions[this.#e];
      s2 && !s2.disabled ? this.focusedValue = s2.value : this.focusedValue = undefined, this.multiple || (this.focusedValue !== undefined ? this.toggleSelected(this.focusedValue) : this.deselectAll());
    }
  }
};

class r3 extends V2 {
  get cursor() {
    return this.value ? 0 : 1;
  }
  get _value() {
    return this.cursor === 0;
  }
  constructor(t3) {
    super(t3, false), this.value = !!t3.initialValue, this.on("userInput", () => {
      this.value = this._value;
    }), this.on("confirm", (i3) => {
      this.output.write(import_sisteransi.cursor.move(0, -1)), this.value = i3, this.state = "submit", this.close();
    }), this.on("cursor", () => {
      this.value = !this.value;
    });
  }
}
var _3 = {
  Y: { type: "year", len: 4 },
  M: { type: "month", len: 2 },
  D: { type: "day", len: 2 }
};
function M(r4) {
  return [...r4].map((t3) => _3[t3]);
}
function P3(r4) {
  const i3 = new Intl.DateTimeFormat(r4, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date(2000, 0, 15)), s2 = [];
  let n2 = "/";
  for (const e2 of i3)
    e2.type === "literal" ? n2 = e2.value.trim() || e2.value : (e2.type === "year" || e2.type === "month" || e2.type === "day") && s2.push({ type: e2.type, len: e2.type === "year" ? 4 : 2 });
  return { segments: s2, separator: n2 };
}
function p(r4) {
  return Number.parseInt((r4 || "0").replace(/_/g, "0"), 10) || 0;
}
function f3(r4) {
  return {
    year: p(r4.year),
    month: p(r4.month),
    day: p(r4.day)
  };
}
function c3(r4, t3) {
  return new Date(r4 || 2001, t3 || 1, 0).getDate();
}
function b3(r4) {
  const { year: t3, month: i3, day: s2 } = f3(r4);
  if (!t3 || t3 < 0 || t3 > 9999 || !i3 || i3 < 1 || i3 > 12 || !s2 || s2 < 1)
    return;
  const n2 = new Date(Date.UTC(t3, i3 - 1, s2));
  if (!(n2.getUTCFullYear() !== t3 || n2.getUTCMonth() !== i3 - 1 || n2.getUTCDate() !== s2))
    return { year: t3, month: i3, day: s2 };
}
function C3(r4) {
  const t3 = b3(r4);
  return t3 ? new Date(Date.UTC(t3.year, t3.month - 1, t3.day)) : undefined;
}
function T4(r4, t3, i3, s2) {
  const n2 = i3 ? {
    year: i3.getUTCFullYear(),
    month: i3.getUTCMonth() + 1,
    day: i3.getUTCDate()
  } : null, e2 = s2 ? {
    year: s2.getUTCFullYear(),
    month: s2.getUTCMonth() + 1,
    day: s2.getUTCDate()
  } : null;
  return r4 === "year" ? { min: n2?.year ?? 1, max: e2?.year ?? 9999 } : r4 === "month" ? {
    min: n2 && t3.year === n2.year ? n2.month : 1,
    max: e2 && t3.year === e2.year ? e2.month : 12
  } : {
    min: n2 && t3.year === n2.year && t3.month === n2.month ? n2.day : 1,
    max: e2 && t3.year === e2.year && t3.month === e2.month ? e2.day : c3(t3.year, t3.month)
  };
}

class U extends V2 {
  #i;
  #o;
  #t;
  #h;
  #u;
  #e = { segmentIndex: 0, positionInSegment: 0 };
  #n = true;
  #s = null;
  inlineError = "";
  get segmentCursor() {
    return { ...this.#e };
  }
  get segmentValues() {
    return { ...this.#t };
  }
  get segments() {
    return this.#i;
  }
  get separator() {
    return this.#o;
  }
  get formattedValue() {
    return this.#l(this.#t);
  }
  #l(t3) {
    return this.#i.map((i3) => t3[i3.type]).join(this.#o);
  }
  #r() {
    this._setUserInput(this.#l(this.#t)), this._setValue(C3(this.#t) ?? undefined);
  }
  constructor(t3) {
    const i3 = t3.format ? { segments: M(t3.format), separator: t3.separator ?? "/" } : P3(t3.locale), s2 = t3.separator ?? i3.separator, n2 = t3.format ? M(t3.format) : i3.segments, e2 = t3.initialValue ?? t3.defaultValue, m3 = e2 ? {
      year: String(e2.getUTCFullYear()).padStart(4, "0"),
      month: String(e2.getUTCMonth() + 1).padStart(2, "0"),
      day: String(e2.getUTCDate()).padStart(2, "0")
    } : { year: "____", month: "__", day: "__" }, o3 = n2.map((a2) => m3[a2.type]).join(s2);
    super({ ...t3, initialUserInput: o3 }, false), this.#i = n2, this.#o = s2, this.#t = m3, this.#h = t3.minDate, this.#u = t3.maxDate, this.#r(), this.on("cursor", (a2) => this.#f(a2)), this.on("key", (a2, u3) => this.#y(a2, u3)), this.on("finalize", () => this.#p(t3));
  }
  #a() {
    const t3 = Math.max(0, Math.min(this.#e.segmentIndex, this.#i.length - 1)), i3 = this.#i[t3];
    if (i3)
      return this.#e.positionInSegment = Math.max(0, Math.min(this.#e.positionInSegment, i3.len - 1)), { segment: i3, index: t3 };
  }
  #m(t3) {
    this.inlineError = "", this.#s = null;
    const i3 = this.#a();
    i3 && (this.#e.segmentIndex = Math.max(0, Math.min(this.#i.length - 1, i3.index + t3)), this.#e.positionInSegment = 0, this.#n = true);
  }
  #d(t3) {
    const i3 = this.#a();
    if (!i3)
      return;
    const { segment: s2 } = i3, n2 = this.#t[s2.type], e2 = !n2 || n2.replace(/_/g, "") === "", m3 = Number.parseInt((n2 || "0").replace(/_/g, "0"), 10) || 0, o3 = T4(s2.type, f3(this.#t), this.#h, this.#u);
    let a2;
    e2 ? a2 = t3 === 1 ? o3.min : o3.max : a2 = Math.max(Math.min(o3.max, m3 + t3), o3.min), this.#t = {
      ...this.#t,
      [s2.type]: a2.toString().padStart(s2.len, "0")
    }, this.#n = true, this.#s = null, this.#r();
  }
  #f(t3) {
    if (t3)
      switch (t3) {
        case "right":
          return this.#m(1);
        case "left":
          return this.#m(-1);
        case "up":
          return this.#d(1);
        case "down":
          return this.#d(-1);
      }
  }
  #y(t3, i3) {
    if (i3?.name === "backspace" || i3?.sequence === "" || i3?.sequence === "\b" || t3 === "" || t3 === "\b") {
      this.inlineError = "";
      const n2 = this.#a();
      if (!n2)
        return;
      if (!this.#t[n2.segment.type].replace(/_/g, "")) {
        this.#m(-1);
        return;
      }
      this.#t[n2.segment.type] = "_".repeat(n2.segment.len), this.#n = true, this.#e.positionInSegment = 0, this.#r();
      return;
    }
    if (i3?.name === "tab") {
      this.inlineError = "";
      const n2 = this.#a();
      if (!n2)
        return;
      const e2 = i3.shift ? -1 : 1, m3 = n2.index + e2;
      m3 >= 0 && m3 < this.#i.length && (this.#e.segmentIndex = m3, this.#e.positionInSegment = 0, this.#n = true);
      return;
    }
    if (t3 && /^[0-9]$/.test(t3)) {
      const n2 = this.#a();
      if (!n2)
        return;
      const { segment: e2 } = n2, m3 = !this.#t[e2.type].replace(/_/g, "");
      if (this.#n && this.#s !== null && !m3) {
        const h2 = this.#s + t3, d2 = { ...this.#t, [e2.type]: h2 }, g4 = this.#g(d2, e2);
        if (g4) {
          this.inlineError = g4, this.#s = null, this.#n = false;
          return;
        }
        this.inlineError = "", this.#t[e2.type] = h2, this.#s = null, this.#n = false, this.#r(), n2.index < this.#i.length - 1 && (this.#e.segmentIndex = n2.index + 1, this.#e.positionInSegment = 0, this.#n = true);
        return;
      }
      this.#n && !m3 && (this.#t[e2.type] = "_".repeat(e2.len), this.#e.positionInSegment = 0), this.#n = false, this.#s = null;
      const o3 = this.#t[e2.type], a2 = o3.indexOf("_"), u3 = a2 >= 0 ? a2 : Math.min(this.#e.positionInSegment, e2.len - 1);
      if (u3 < 0 || u3 >= e2.len)
        return;
      let l3 = o3.slice(0, u3) + t3 + o3.slice(u3 + 1), D2 = false;
      if (u3 === 0 && o3 === "__" && (e2.type === "month" || e2.type === "day")) {
        const h2 = Number.parseInt(t3, 10);
        l3 = `0${t3}`, D2 = h2 <= (e2.type === "month" ? 1 : 2);
      }
      if (e2.type === "year" && (l3 = (o3.replace(/_/g, "") + t3).padStart(e2.len, "_")), !l3.includes("_")) {
        const h2 = { ...this.#t, [e2.type]: l3 }, d2 = this.#g(h2, e2);
        if (d2) {
          this.inlineError = d2;
          return;
        }
      }
      this.inlineError = "", this.#t[e2.type] = l3;
      const y3 = l3.includes("_") ? undefined : b3(this.#t);
      if (y3) {
        const { year: h2, month: d2 } = y3, g4 = c3(h2, d2);
        this.#t = {
          year: String(Math.max(0, Math.min(9999, h2))).padStart(4, "0"),
          month: String(Math.max(1, Math.min(12, d2))).padStart(2, "0"),
          day: String(Math.max(1, Math.min(g4, y3.day))).padStart(2, "0")
        };
      }
      this.#r();
      const S3 = l3.indexOf("_");
      D2 ? (this.#n = true, this.#s = t3) : S3 >= 0 ? this.#e.positionInSegment = S3 : a2 >= 0 && n2.index < this.#i.length - 1 ? (this.#e.segmentIndex = n2.index + 1, this.#e.positionInSegment = 0, this.#n = true) : this.#e.positionInSegment = Math.min(u3 + 1, e2.len - 1);
    }
  }
  #g(t3, i3) {
    const { month: s2, day: n2 } = f3(t3);
    if (i3.type === "month" && (s2 < 0 || s2 > 12))
      return settings.date.messages.invalidMonth;
    if (i3.type === "day" && (n2 < 0 || n2 > 31))
      return settings.date.messages.invalidDay(31, "any month");
  }
  #p(t3) {
    const { year: i3, month: s2, day: n2 } = f3(this.#t);
    if (i3 && s2 && n2) {
      const e2 = c3(i3, s2);
      this.#t = {
        ...this.#t,
        day: String(Math.min(n2, e2)).padStart(2, "0")
      };
    }
    this.value = C3(this.#t) ?? t3.defaultValue ?? undefined;
  }
}
var u$1 = class u3 extends V2 {
  options;
  cursor = 0;
  #t;
  getGroupItems(t3) {
    return this.options.filter((r4) => r4.group === t3);
  }
  isGroupSelected(t3) {
    const r4 = this.getGroupItems(t3), e2 = this.value;
    return e2 === undefined ? false : r4.every((s2) => e2.includes(s2.value));
  }
  toggleValue() {
    const t3 = this.options[this.cursor];
    if (this.value === undefined && (this.value = []), t3.group === true) {
      const r4 = t3.value, e2 = this.getGroupItems(r4);
      this.isGroupSelected(r4) ? this.value = this.value.filter((s2) => e2.findIndex((i3) => i3.value === s2) === -1) : this.value = [...this.value, ...e2.map((s2) => s2.value)], this.value = Array.from(new Set(this.value));
    } else {
      const r4 = this.value.includes(t3.value);
      this.value = r4 ? this.value.filter((e2) => e2 !== t3.value) : [...this.value, t3.value];
    }
  }
  constructor(t3) {
    super(t3, false);
    const { options: r4 } = t3;
    this.#t = t3.selectableGroups !== false, this.options = Object.entries(r4).flatMap(([e2, s2]) => [
      { value: e2, group: true, label: e2 },
      ...s2.map((i3) => ({ ...i3, group: e2 }))
    ]), this.value = [...t3.initialValues ?? []], this.cursor = Math.max(this.options.findIndex(({ value: e2 }) => e2 === t3.cursorAt), this.#t ? 0 : 1), this.on("cursor", (e2) => {
      switch (e2) {
        case "left":
        case "up": {
          this.cursor = this.cursor === 0 ? this.options.length - 1 : this.cursor - 1;
          const s2 = this.options[this.cursor]?.group === true;
          !this.#t && s2 && (this.cursor = this.cursor === 0 ? this.options.length - 1 : this.cursor - 1);
          break;
        }
        case "down":
        case "right": {
          this.cursor = this.cursor === this.options.length - 1 ? 0 : this.cursor + 1;
          const s2 = this.options[this.cursor]?.group === true;
          !this.#t && s2 && (this.cursor = this.cursor === this.options.length - 1 ? 0 : this.cursor + 1);
          break;
        }
        case "space":
          this.toggleValue();
          break;
      }
    });
  }
};
var o$1 = /* @__PURE__ */ new Set(["up", "down", "left", "right"]);

class h2 extends V2 {
  #s = false;
  #t;
  focused = "editor";
  get userInputWithCursor() {
    if (this.state === "submit")
      return this.userInput;
    const t3 = this.userInput;
    if (this.cursor >= t3.length)
      return `${t3}█`;
    const s2 = t3.slice(0, this.cursor), r4 = t3[this.cursor], e2 = t3.slice(this.cursor + 1);
    return r4 === `
` ? `${s2}█
${e2}` : `${s2}${styleText("inverse", r4)}${e2}`;
  }
  get cursor() {
    return this._cursor;
  }
  #r(t3) {
    if (this.userInput.length === 0) {
      this._setUserInput(t3);
      return;
    }
    this._setUserInput(this.userInput.slice(0, this.cursor) + t3 + this.userInput.slice(this.cursor));
  }
  #i(t3) {
    const s2 = this.value ?? "";
    switch (t3) {
      case "up":
        this._cursor = findTextCursor(this._cursor, 0, -1, s2);
        return;
      case "down":
        this._cursor = findTextCursor(this._cursor, 0, 1, s2);
        return;
      case "left":
        this._cursor = findTextCursor(this._cursor, -1, 0, s2);
        return;
      case "right":
        this._cursor = findTextCursor(this._cursor, 1, 0, s2);
        return;
    }
  }
  _shouldSubmit(t3, s2) {
    if (this.#t)
      return this.focused === "submit" ? true : (this.#r(`
`), this._cursor++, false);
    const r4 = this.#s;
    return this.#s = true, r4 ? (this.userInput[this.cursor - 1] === `
` && (this._setUserInput(this.userInput.slice(0, this.cursor - 1) + this.userInput.slice(this.cursor)), this._cursor--), true) : (this.#r(`
`), this._cursor++, false);
  }
  constructor(t3) {
    super(t3, false), this.#t = t3.showSubmit ?? false, this.on("key", (s2, r4) => {
      if (r4?.name && o$1.has(r4.name)) {
        this.#i(r4.name);
        return;
      }
      if (s2 === "\t" && this.#t) {
        this.focused = this.focused === "editor" ? "submit" : "editor";
        return;
      }
      if (r4?.name !== "return") {
        if (this.#s = false, r4?.name === "backspace" && this.cursor > 0) {
          this._setUserInput(this.userInput.slice(0, this.cursor - 1) + this.userInput.slice(this.cursor)), this._cursor--;
          return;
        }
        if (r4?.name === "delete" && this.cursor < this.userInput.length) {
          this._setUserInput(this.userInput.slice(0, this.cursor) + this.userInput.slice(this.cursor + 1));
          return;
        }
        s2 && (this.#t && this.focused === "submit" && (this.focused = "editor"), this.#r(s2 ?? ""), this._cursor++);
      }
    }), this.on("userInput", (s2) => {
      this._setValue(s2);
    }), this.on("finalize", () => {
      this.value || (this.value = t3.defaultValue), this.value === undefined && (this.value = "");
    });
  }
}
var a$1 = class a2 extends V2 {
  options;
  cursor = 0;
  get _value() {
    return this.options[this.cursor].value;
  }
  get _enabledOptions() {
    return this.options.filter((e2) => e2.disabled !== true);
  }
  toggleAll() {
    const e2 = this._enabledOptions, i3 = this.value !== undefined && this.value.length === e2.length;
    this.value = i3 ? [] : e2.map((t3) => t3.value);
  }
  toggleInvert() {
    const e2 = this.value;
    if (!e2)
      return;
    const i3 = this._enabledOptions.filter((t3) => !e2.includes(t3.value));
    this.value = i3.map((t3) => t3.value);
  }
  toggleValue() {
    this.value === undefined && (this.value = []);
    const e2 = this.value.includes(this._value);
    this.value = e2 ? this.value.filter((i3) => i3 !== this._value) : [...this.value, this._value];
  }
  constructor(e2) {
    super(e2, false), this.options = e2.options, this.value = [...e2.initialValues ?? []];
    const i3 = Math.max(this.options.findIndex(({ value: t3 }) => t3 === e2.cursorAt), 0);
    this.cursor = this.options[i3].disabled ? findCursor(i3, 1, this.options) : i3, this.on("key", (t3, l3) => {
      l3.name === "a" && this.toggleAll(), l3.name === "i" && this.toggleInvert();
    }), this.on("cursor", (t3) => {
      switch (t3) {
        case "left":
        case "up":
          this.cursor = findCursor(this.cursor, -1, this.options);
          break;
        case "down":
        case "right":
          this.cursor = findCursor(this.cursor, 1, this.options);
          break;
        case "space":
          this.toggleValue();
          break;
      }
    });
  }
};

class o3 extends V2 {
  _mask = "•";
  get cursor() {
    return this._cursor;
  }
  get masked() {
    return this.userInput.replaceAll(/./g, this._mask);
  }
  get userInputWithCursor() {
    if (this.state === "submit" || this.state === "cancel")
      return this.masked;
    const t3 = this.userInput;
    if (this.cursor >= t3.length)
      return `${this.masked}${styleText(["inverse", "hidden"], "_")}`;
    const s2 = this.masked, r4 = s2.slice(0, this.cursor), e2 = s2.slice(this.cursor);
    return `${r4}${styleText("inverse", e2[0])}${e2.slice(1)}`;
  }
  clear() {
    this._clearUserInput();
  }
  constructor({ mask: t3, ...s2 }) {
    super(s2), this._mask = t3 ?? "•", this.on("userInput", (r4) => {
      this._setValue(r4);
    });
  }
}

class a3 extends V2 {
  options;
  cursor = 0;
  get _selectedValue() {
    return this.options[this.cursor];
  }
  changeValue() {
    this.value = this._selectedValue.value;
  }
  constructor(t3) {
    super(t3, false), this.options = t3.options;
    const i3 = this.options.findIndex(({ value: s2 }) => s2 === t3.initialValue), e2 = i3 === -1 ? 0 : i3;
    this.cursor = this.options[e2].disabled ? findCursor(e2, 1, this.options) : e2, this.changeValue(), this.on("cursor", (s2) => {
      switch (s2) {
        case "left":
        case "up":
          this.cursor = findCursor(this.cursor, -1, this.options);
          break;
        case "down":
        case "right":
          this.cursor = findCursor(this.cursor, 1, this.options);
          break;
      }
      this.changeValue();
    });
  }
}
class n2 extends V2 {
  get userInputWithCursor() {
    if (this.state === "submit")
      return this.userInput;
    const t3 = this.userInput;
    if (this.cursor >= t3.length)
      return `${this.userInput}█`;
    const e2 = t3.slice(0, this.cursor), [s2, ...r4] = t3.slice(this.cursor);
    return `${e2}${styleText("inverse", s2)}${r4.join("")}`;
  }
  get cursor() {
    return this._cursor;
  }
  constructor(t3) {
    super({
      ...t3,
      initialUserInput: t3.initialUserInput ?? t3.initialValue
    }), this.on("userInput", (e2) => {
      this._setValue(e2);
    }), this.on("finalize", () => {
      this.value || (this.value = t3.defaultValue), this.value === undefined && (this.value = "");
    });
  }
}

// ../../node_modules/.pnpm/@clack+prompts@1.5.1/node_modules/@clack/prompts/dist/index.mjs
import { styleText as styleText2, stripVTControlCharacters } from "node:util";
import process$1 from "node:process";
var import_sisteransi2 = __toESM(require_src(), 1);
function isUnicodeSupported2() {
  if (process$1.platform !== "win32") {
    return process$1.env.TERM !== "linux";
  }
  return Boolean(process$1.env.CI) || Boolean(process$1.env.WT_SESSION) || Boolean(process$1.env.TERMINUS_SUBLIME) || process$1.env.ConEmuTask === "{cmd::Cmder}" || process$1.env.TERM_PROGRAM === "Terminus-Sublime" || process$1.env.TERM_PROGRAM === "vscode" || process$1.env.TERM === "xterm-256color" || process$1.env.TERM === "alacritty" || process$1.env.TERMINAL_EMULATOR === "JetBrains-JediTerm";
}
var unicode2 = isUnicodeSupported2();
var isCI2 = () => process.env.CI === "true";
var unicodeOr = (e2, o4) => unicode2 ? e2 : o4;
var S_STEP_ACTIVE = unicodeOr("◆", "*");
var S_STEP_CANCEL = unicodeOr("■", "x");
var S_STEP_ERROR = unicodeOr("▲", "x");
var S_STEP_SUBMIT = unicodeOr("◇", "o");
var S_BAR_START = unicodeOr("┌", "T");
var S_BAR = unicodeOr("│", "|");
var S_BAR_END = unicodeOr("└", "—");
var S_BAR_START_RIGHT = unicodeOr("┐", "T");
var S_BAR_END_RIGHT = unicodeOr("┘", "—");
var S_RADIO_ACTIVE = unicodeOr("●", ">");
var S_RADIO_INACTIVE = unicodeOr("○", " ");
var S_CHECKBOX_ACTIVE = unicodeOr("◻", "[•]");
var S_CHECKBOX_SELECTED = unicodeOr("◼", "[+]");
var S_CHECKBOX_INACTIVE = unicodeOr("◻", "[ ]");
var S_PASSWORD_MASK = unicodeOr("▪", "•");
var S_BAR_H = unicodeOr("─", "-");
var S_CORNER_TOP_RIGHT = unicodeOr("╮", "+");
var S_CONNECT_LEFT = unicodeOr("├", "+");
var S_CORNER_BOTTOM_RIGHT = unicodeOr("╯", "+");
var S_CORNER_BOTTOM_LEFT = unicodeOr("╰", "+");
var S_CORNER_TOP_LEFT = unicodeOr("╭", "+");
var S_INFO = unicodeOr("●", "•");
var S_SUCCESS = unicodeOr("◆", "*");
var S_WARN = unicodeOr("▲", "!");
var S_ERROR = unicodeOr("■", "x");
var symbol = (e2) => {
  switch (e2) {
    case "initial":
    case "active":
      return styleText2("cyan", S_STEP_ACTIVE);
    case "cancel":
      return styleText2("red", S_STEP_CANCEL);
    case "error":
      return styleText2("yellow", S_STEP_ERROR);
    case "submit":
      return styleText2("green", S_STEP_SUBMIT);
  }
};
var symbolBar = (e2) => {
  switch (e2) {
    case "initial":
    case "active":
      return styleText2("cyan", S_BAR);
    case "cancel":
      return styleText2("red", S_BAR);
    case "error":
      return styleText2("yellow", S_BAR);
    case "submit":
      return styleText2("green", S_BAR);
  }
};
var E$1 = (l3, o4, g4, c4, h3, O3 = false) => {
  let r4 = o4, w2 = 0;
  if (O3)
    for (let i3 = c4 - 1;i3 >= g4 && (r4 -= l3[i3].length, w2++, !(r4 <= h3)); i3--)
      ;
  else
    for (let i3 = g4;i3 < c4 && (r4 -= l3[i3].length, w2++, !(r4 <= h3)); i3++)
      ;
  return { lineCount: r4, removals: w2 };
};
var limitOptions = ({
  cursor: l3,
  options: o4,
  style: g4,
  output: c4 = process.stdout,
  maxItems: h3 = Number.POSITIVE_INFINITY,
  columnPadding: O3 = 0,
  rowPadding: r4 = 4
}) => {
  const i3 = getColumns(c4) - O3, I3 = getRows(c4), C4 = styleText2("dim", "..."), x3 = Math.max(I3 - r4, 0), m3 = Math.max(Math.min(h3, x3), 5);
  let p2 = 0;
  l3 >= m3 - 3 && (p2 = Math.max(Math.min(l3 - m3 + 3, o4.length - m3), 0));
  let f4 = m3 < o4.length && p2 > 0, u5 = m3 < o4.length && p2 + m3 < o4.length;
  const W2 = Math.min(p2 + m3, o4.length), e2 = [];
  let d2 = 0;
  f4 && d2++, u5 && d2++;
  const v2 = p2 + (f4 ? 1 : 0), P4 = W2 - (u5 ? 1 : 0);
  for (let t3 = v2;t3 < P4; t3++) {
    const n3 = wrapAnsi(g4(o4[t3], t3 === l3), i3, {
      hard: true,
      trim: false
    }).split(`
`);
    e2.push(n3), d2 += n3.length;
  }
  if (d2 > x3) {
    let t3 = 0, n3 = 0, s2 = d2;
    const M2 = l3 - v2;
    let a4 = x3;
    const T5 = () => E$1(e2, s2, 0, M2, a4), L3 = () => E$1(e2, s2, M2 + 1, e2.length, a4, true);
    f4 ? ({ lineCount: s2, removals: t3 } = T5(), s2 > a4 && (u5 || (a4 -= 1), { lineCount: s2, removals: n3 } = L3())) : (u5 || (a4 -= 1), { lineCount: s2, removals: n3 } = L3(), s2 > a4 && (a4 -= 1, { lineCount: s2, removals: t3 } = T5())), t3 > 0 && (f4 = true, e2.splice(0, t3)), n3 > 0 && (u5 = true, e2.splice(e2.length - n3, n3));
  }
  const b5 = [];
  f4 && b5.push(C4);
  for (const t3 of e2)
    for (const n3 of t3)
      b5.push(n3);
  return u5 && b5.push(C4), b5;
};
var confirm = (i3) => {
  const a4 = i3.active ?? "Yes", s2 = i3.inactive ?? "No";
  return new r3({
    active: a4,
    inactive: s2,
    signal: i3.signal,
    input: i3.input,
    output: i3.output,
    initialValue: i3.initialValue ?? true,
    render() {
      const e2 = i3.withGuide ?? settings.withGuide, u5 = `${symbol(this.state)}  `, l3 = e2 ? `${styleText2("gray", S_BAR)}  ` : "", f4 = wrapTextWithPrefix(i3.output, i3.message, l3, u5), o4 = `${e2 ? `${styleText2("gray", S_BAR)}
` : ""}${f4}
`, c4 = this.value ? a4 : s2;
      switch (this.state) {
        case "submit": {
          const r4 = e2 ? `${styleText2("gray", S_BAR)}  ` : "";
          return `${o4}${r4}${styleText2("dim", c4)}`;
        }
        case "cancel": {
          const r4 = e2 ? `${styleText2("gray", S_BAR)}  ` : "";
          return `${o4}${r4}${styleText2(["strikethrough", "dim"], c4)}${e2 ? `
${styleText2("gray", S_BAR)}` : ""}`;
        }
        default: {
          const r4 = e2 ? `${styleText2("cyan", S_BAR)}  ` : "", g4 = e2 ? styleText2("cyan", S_BAR_END) : "";
          return `${o4}${r4}${this.value ? `${styleText2("green", S_RADIO_ACTIVE)} ${a4}` : `${styleText2("dim", S_RADIO_INACTIVE)} ${styleText2("dim", a4)}`}${i3.vertical ? e2 ? `
${styleText2("cyan", S_BAR)}  ` : `
` : ` ${styleText2("dim", "/")} `}${this.value ? `${styleText2("dim", S_RADIO_INACTIVE)} ${styleText2("dim", s2)}` : `${styleText2("green", S_RADIO_ACTIVE)} ${s2}`}
${g4}
`;
        }
      }
    }
  }).prompt();
};
var intro = (o4 = "", t3) => {
  const i3 = t3?.output ?? process.stdout, e2 = t3?.withGuide ?? settings.withGuide ? `${styleText2("gray", S_BAR_START)}  ` : "";
  i3.write(`${e2}${o4}
`);
};
var d2 = (n3, a4) => n3.split(`
`).map((m3) => a4(m3)).join(`
`);
var multiselect = (n3) => {
  const a4 = (t3, o4) => {
    const r4 = t3.label ?? String(t3.value);
    return o4 === "disabled" ? `${styleText2("gray", S_CHECKBOX_INACTIVE)} ${d2(r4, (l3) => styleText2(["strikethrough", "gray"], l3))}${t3.hint ? ` ${styleText2("dim", `(${t3.hint ?? "disabled"})`)}` : ""}` : o4 === "active" ? `${styleText2("cyan", S_CHECKBOX_ACTIVE)} ${r4}${t3.hint ? ` ${styleText2("dim", `(${t3.hint})`)}` : ""}` : o4 === "selected" ? `${styleText2("green", S_CHECKBOX_SELECTED)} ${d2(r4, (l3) => styleText2("dim", l3))}${t3.hint ? ` ${styleText2("dim", `(${t3.hint})`)}` : ""}` : o4 === "cancelled" ? `${d2(r4, (l3) => styleText2(["strikethrough", "dim"], l3))}` : o4 === "active-selected" ? `${styleText2("green", S_CHECKBOX_SELECTED)} ${r4}${t3.hint ? ` ${styleText2("dim", `(${t3.hint})`)}` : ""}` : o4 === "submitted" ? `${d2(r4, (l3) => styleText2("dim", l3))}` : `${styleText2("dim", S_CHECKBOX_INACTIVE)} ${d2(r4, (l3) => styleText2("dim", l3))}`;
  }, m3 = n3.required ?? true;
  return new a$1({
    options: n3.options,
    signal: n3.signal,
    input: n3.input,
    output: n3.output,
    initialValues: n3.initialValues,
    required: m3,
    cursorAt: n3.cursorAt,
    validate(t3) {
      if (m3 && (t3 === undefined || t3.length === 0))
        return `Please select at least one option.
${styleText2("reset", styleText2("dim", `Press ${styleText2(["gray", "bgWhite", "inverse"], " space ")} to select, ${styleText2("gray", styleText2("bgWhite", styleText2("inverse", " enter ")))} to submit`))}`;
    },
    render() {
      const t3 = n3.withGuide ?? settings.withGuide, o4 = wrapTextWithPrefix(n3.output, n3.message, t3 ? `${symbolBar(this.state)}  ` : "", `${symbol(this.state)}  `), r4 = `${t3 ? `${styleText2("gray", S_BAR)}
` : ""}${o4}
`, l3 = this.value ?? [], g4 = (i3, u5) => {
        if (i3.disabled)
          return a4(i3, "disabled");
        const s2 = l3.includes(i3.value);
        return u5 && s2 ? a4(i3, "active-selected") : s2 ? a4(i3, "selected") : a4(i3, u5 ? "active" : "inactive");
      };
      switch (this.state) {
        case "submit": {
          const i3 = this.options.filter(({ value: s2 }) => l3.includes(s2)).map((s2) => a4(s2, "submitted")).join(styleText2("dim", ", ")) || styleText2("dim", "none"), u5 = wrapTextWithPrefix(n3.output, i3, t3 ? `${styleText2("gray", S_BAR)}  ` : "");
          return `${r4}${u5}`;
        }
        case "cancel": {
          const i3 = this.options.filter(({ value: s2 }) => l3.includes(s2)).map((s2) => a4(s2, "cancelled")).join(styleText2("dim", ", "));
          if (i3.trim() === "")
            return `${r4}${styleText2("gray", S_BAR)}`;
          const u5 = wrapTextWithPrefix(n3.output, i3, t3 ? `${styleText2("gray", S_BAR)}  ` : "");
          return `${r4}${u5}${t3 ? `
${styleText2("gray", S_BAR)}` : ""}`;
        }
        case "error": {
          const i3 = t3 ? `${styleText2("yellow", S_BAR)}  ` : "", u5 = this.error.split(`
`).map((h3, x3) => x3 === 0 ? `${t3 ? `${styleText2("yellow", S_BAR_END)}  ` : ""}${styleText2("yellow", h3)}` : `   ${h3}`).join(`
`), s2 = r4.split(`
`).length, v2 = u5.split(`
`).length + 1;
          return `${r4}${i3}${limitOptions({
            output: n3.output,
            options: this.options,
            cursor: this.cursor,
            maxItems: n3.maxItems,
            columnPadding: i3.length,
            rowPadding: s2 + v2,
            style: g4
          }).join(`
${i3}`)}
${u5}
`;
        }
        default: {
          const i3 = t3 ? `${styleText2("cyan", S_BAR)}  ` : "", u5 = r4.split(`
`).length, s2 = t3 ? 2 : 1;
          return `${r4}${i3}${limitOptions({
            output: n3.output,
            options: this.options,
            cursor: this.cursor,
            maxItems: n3.maxItems,
            columnPadding: i3.length,
            rowPadding: u5 + s2,
            style: g4
          }).join(`
${i3}`)}
${t3 ? styleText2("cyan", S_BAR_END) : ""}
`;
        }
      }
    }
  }).prompt();
};
var password = (r4) => new o3({
  validate: r4.validate,
  mask: r4.mask ?? S_PASSWORD_MASK,
  signal: r4.signal,
  input: r4.input,
  output: r4.output,
  render() {
    const e2 = r4.withGuide ?? settings.withGuide, o4 = `${e2 ? `${styleText2("gray", S_BAR)}
` : ""}${symbol(this.state)}  ${r4.message}
`, c4 = this.userInputWithCursor, i3 = this.masked;
    switch (this.state) {
      case "error": {
        const s2 = e2 ? `${styleText2("yellow", S_BAR)}  ` : "", n3 = e2 ? `${styleText2("yellow", S_BAR_END)}  ` : "", l3 = i3 ?? "";
        return r4.clearOnError && this.clear(), `${o4.trim()}
${s2}${l3}
${n3}${styleText2("yellow", this.error)}
`;
      }
      case "submit": {
        const s2 = e2 ? `${styleText2("gray", S_BAR)}  ` : "", n3 = i3 ? styleText2("dim", i3) : "";
        return `${o4}${s2}${n3}`;
      }
      case "cancel": {
        const s2 = e2 ? `${styleText2("gray", S_BAR)}  ` : "", n3 = i3 ? styleText2(["strikethrough", "dim"], i3) : "";
        return `${o4}${s2}${n3}${i3 && e2 ? `
${styleText2("gray", S_BAR)}` : ""}`;
      }
      default: {
        const s2 = e2 ? `${styleText2("cyan", S_BAR)}  ` : "", n3 = e2 ? styleText2("cyan", S_BAR_END) : "";
        return `${o4}${s2}${c4}
${n3}
`;
      }
    }
  }
}).prompt();
var W2 = (l3) => styleText2("magenta", l3);
var spinner = ({
  indicator: l3 = "dots",
  onCancel: h3,
  output: n3 = process.stdout,
  cancelMessage: G3,
  errorMessage: O3,
  frames: E = unicode2 ? ["◒", "◐", "◓", "◑"] : ["•", "o", "O", "0"],
  delay: F3 = unicode2 ? 80 : 120,
  signal: m3,
  ...I3
} = {}) => {
  const u5 = isCI2();
  let M2, T5, d3 = false, S3 = false, s2 = "", p2, w2 = performance.now();
  const x3 = getColumns(n3), k2 = I3?.styleFrame ?? W2, g4 = (e2) => {
    const r4 = e2 > 1 ? O3 ?? settings.messages.error : G3 ?? settings.messages.cancel;
    S3 = e2 === 1, d3 && (a4(r4, e2), S3 && typeof h3 == "function" && h3());
  }, f4 = () => g4(2), i3 = () => g4(1), A3 = () => {
    process.on("uncaughtExceptionMonitor", f4), process.on("unhandledRejection", f4), process.on("SIGINT", i3), process.on("SIGTERM", i3), process.on("exit", g4), m3 && m3.addEventListener("abort", i3);
  }, H = () => {
    process.removeListener("uncaughtExceptionMonitor", f4), process.removeListener("unhandledRejection", f4), process.removeListener("SIGINT", i3), process.removeListener("SIGTERM", i3), process.removeListener("exit", g4), m3 && m3.removeEventListener("abort", i3);
  }, y3 = () => {
    if (p2 === undefined)
      return;
    u5 && n3.write(`
`);
    const r4 = wrapAnsi(p2, x3, {
      hard: true,
      trim: false
    }).split(`
`);
    r4.length > 1 && n3.write(import_sisteransi2.cursor.up(r4.length - 1)), n3.write(import_sisteransi2.cursor.to(0)), n3.write(import_sisteransi2.erase.down());
  }, C4 = (e2) => e2.replace(/\.+$/, ""), _4 = (e2) => {
    const r4 = (performance.now() - e2) / 1000, t3 = Math.floor(r4 / 60), o4 = Math.floor(r4 % 60);
    return t3 > 0 ? `[${t3}m ${o4}s]` : `[${o4}s]`;
  }, N3 = I3.withGuide ?? settings.withGuide, P4 = (e2 = "") => {
    d3 = true, M2 = block({ output: n3 }), s2 = C4(e2), w2 = performance.now(), N3 && n3.write(`${styleText2("gray", S_BAR)}
`);
    let r4 = 0, t3 = 0;
    A3(), T5 = setInterval(() => {
      if (u5 && s2 === p2)
        return;
      y3(), p2 = s2;
      const o4 = k2(E[r4]);
      let v2;
      if (u5)
        v2 = `${o4}  ${s2}...`;
      else if (l3 === "timer")
        v2 = `${o4}  ${s2} ${_4(w2)}`;
      else {
        const B2 = ".".repeat(Math.floor(t3)).slice(0, 3);
        v2 = `${o4}  ${s2}${B2}`;
      }
      const j = wrapAnsi(v2, x3, {
        hard: true,
        trim: false
      });
      n3.write(j), r4 = r4 + 1 < E.length ? r4 + 1 : 0, t3 = t3 < 4 ? t3 + 0.125 : 0;
    }, F3);
  }, a4 = (e2 = "", r4 = 0, t3 = false) => {
    if (!d3)
      return;
    d3 = false, clearInterval(T5), y3();
    const o4 = r4 === 0 ? styleText2("green", S_STEP_SUBMIT) : r4 === 1 ? styleText2("red", S_STEP_CANCEL) : styleText2("red", S_STEP_ERROR);
    s2 = e2 ?? s2, t3 || (l3 === "timer" ? n3.write(`${o4}  ${s2} ${_4(w2)}
`) : n3.write(`${o4}  ${s2}
`)), H(), M2();
  };
  return {
    start: P4,
    stop: (e2 = "") => a4(e2, 0),
    message: (e2 = "") => {
      s2 = C4(e2 ?? s2);
    },
    cancel: (e2 = "") => a4(e2, 1),
    error: (e2 = "") => a4(e2, 2),
    clear: () => a4("", 0, true),
    get isCancelled() {
      return S3;
    }
  };
};
var u5 = {
  light: unicodeOr("─", "-"),
  heavy: unicodeOr("━", "="),
  block: unicodeOr("█", "#")
};
var c4 = (e2, a4) => e2.includes(`
`) ? e2.split(`
`).map((t3) => a4(t3)).join(`
`) : a4(e2);
var select = (e2) => {
  const a4 = (t3, d3) => {
    const s2 = t3.label ?? String(t3.value);
    switch (d3) {
      case "disabled":
        return `${styleText2("gray", S_RADIO_INACTIVE)} ${c4(s2, (n3) => styleText2("gray", n3))}${t3.hint ? ` ${styleText2("dim", `(${t3.hint ?? "disabled"})`)}` : ""}`;
      case "selected":
        return `${c4(s2, (n3) => styleText2("dim", n3))}`;
      case "active":
        return `${styleText2("green", S_RADIO_ACTIVE)} ${s2}${t3.hint ? ` ${styleText2("dim", `(${t3.hint})`)}` : ""}`;
      case "cancelled":
        return `${c4(s2, (n3) => styleText2(["strikethrough", "dim"], n3))}`;
      default:
        return `${styleText2("dim", S_RADIO_INACTIVE)} ${c4(s2, (n3) => styleText2("dim", n3))}`;
    }
  };
  return new a3({
    options: e2.options,
    signal: e2.signal,
    input: e2.input,
    output: e2.output,
    initialValue: e2.initialValue,
    render() {
      const t3 = e2.withGuide ?? settings.withGuide, d3 = `${symbol(this.state)}  `, s2 = `${symbolBar(this.state)}  `, n3 = wrapTextWithPrefix(e2.output, e2.message, s2, d3), u6 = `${t3 ? `${styleText2("gray", S_BAR)}
` : ""}${n3}
`;
      switch (this.state) {
        case "submit": {
          const r4 = t3 ? `${styleText2("gray", S_BAR)}  ` : "", l3 = wrapTextWithPrefix(e2.output, a4(this.options[this.cursor], "selected"), r4);
          return `${u6}${l3}`;
        }
        case "cancel": {
          const r4 = t3 ? `${styleText2("gray", S_BAR)}  ` : "", l3 = wrapTextWithPrefix(e2.output, a4(this.options[this.cursor], "cancelled"), r4);
          return `${u6}${l3}${t3 ? `
${styleText2("gray", S_BAR)}` : ""}`;
        }
        default: {
          const r4 = t3 ? `${styleText2("cyan", S_BAR)}  ` : "", l3 = t3 ? styleText2("cyan", S_BAR_END) : "", g4 = u6.split(`
`).length, h3 = t3 ? 2 : 1;
          return `${u6}${r4}${limitOptions({
            output: e2.output,
            cursor: this.cursor,
            options: this.options,
            maxItems: e2.maxItems,
            columnPadding: r4.length,
            rowPadding: g4 + h3,
            style: (p2, b5) => a4(p2, p2.disabled ? "disabled" : b5 ? "active" : "inactive")
          }).join(`
${r4}`)}
${l3}
`;
        }
      }
    }
  }).prompt();
};
var i3 = `${styleText2("gray", S_BAR)}  `;
var text = (t3) => new n2({
  validate: t3.validate,
  placeholder: t3.placeholder,
  defaultValue: t3.defaultValue,
  initialValue: t3.initialValue,
  output: t3.output,
  signal: t3.signal,
  input: t3.input,
  render() {
    const i4 = t3?.withGuide ?? settings.withGuide, s2 = `${`${i4 ? `${styleText2("gray", S_BAR)}
` : ""}${symbol(this.state)}  `}${t3.message}
`, c5 = t3.placeholder ? styleText2("inverse", t3.placeholder[0]) + styleText2("dim", t3.placeholder.slice(1)) : styleText2(["inverse", "hidden"], "_"), o4 = this.userInput ? this.userInputWithCursor : c5, a4 = this.value ?? "";
    switch (this.state) {
      case "error": {
        const n3 = this.error ? `  ${styleText2("yellow", this.error)}` : "", r4 = i4 ? `${styleText2("yellow", S_BAR)}  ` : "", d3 = i4 ? styleText2("yellow", S_BAR_END) : "";
        return `${s2.trim()}
${r4}${o4}
${d3}${n3}
`;
      }
      case "submit": {
        const n3 = a4 ? `  ${styleText2("dim", a4)}` : "", r4 = i4 ? styleText2("gray", S_BAR) : "";
        return `${s2}${r4}${n3}`;
      }
      case "cancel": {
        const n3 = a4 ? `  ${styleText2(["strikethrough", "dim"], a4)}` : "", r4 = i4 ? styleText2("gray", S_BAR) : "";
        return `${s2}${r4}${n3}${a4.trim() ? `
${r4}` : ""}`;
      }
      default: {
        const n3 = i4 ? `${styleText2("cyan", S_BAR)}  ` : "", r4 = i4 ? styleText2("cyan", S_BAR_END) : "";
        return `${s2}${n3}${o4}
${r4}
`;
      }
    }
  }
}).prompt();

// src/domain/chc-config.ts
import { homedir as homedir7 } from "node:os";

// src/infra/dotfiles/source.ts
import { createHash as createHash4 } from "node:crypto";
import { constants as constants2, existsSync as existsSync4 } from "node:fs";
import { access as access3, readFile as readFile16, realpath as realpath4 } from "node:fs/promises";
import { dirname as dirname14, isAbsolute as isAbsolute5, join as join17, resolve as resolve8 } from "node:path";
import { fileURLToPath as fileURLToPath2 } from "node:url";

// ../../node_modules/.pnpm/valibot@1.3.1_typescript@6.0.3/node_modules/valibot/dist/index.mjs
var store$4;
function getGlobalConfig(config$1) {
  return {
    lang: config$1?.lang ?? store$4?.lang,
    message: config$1?.message,
    abortEarly: config$1?.abortEarly ?? store$4?.abortEarly,
    abortPipeEarly: config$1?.abortPipeEarly ?? store$4?.abortPipeEarly
  };
}
var store$3;
function getGlobalMessage(lang) {
  return store$3?.get(lang);
}
var store$2;
function getSchemaMessage(lang) {
  return store$2?.get(lang);
}
var store$1;
function getSpecificMessage(reference, lang) {
  return store$1?.get(reference)?.get(lang);
}
function _stringify(input) {
  const type = typeof input;
  if (type === "string")
    return `"${input}"`;
  if (type === "number" || type === "bigint" || type === "boolean")
    return `${input}`;
  if (type === "object" || type === "function")
    return (input && Object.getPrototypeOf(input)?.constructor?.name) ?? "null";
  return type;
}
function _addIssue(context, label, dataset, config$1, other) {
  const input = other && "input" in other ? other.input : dataset.value;
  const expected = other?.expected ?? context.expects ?? null;
  const received = other?.received ?? /* @__PURE__ */ _stringify(input);
  const issue = {
    kind: context.kind,
    type: context.type,
    input,
    expected,
    received,
    message: `Invalid ${label}: ${expected ? `Expected ${expected} but r` : "R"}eceived ${received}`,
    requirement: context.requirement,
    path: other?.path,
    issues: other?.issues,
    lang: config$1.lang,
    abortEarly: config$1.abortEarly,
    abortPipeEarly: config$1.abortPipeEarly
  };
  const isSchema = context.kind === "schema";
  const message$1 = other?.message ?? context.message ?? /* @__PURE__ */ getSpecificMessage(context.reference, issue.lang) ?? (isSchema ? /* @__PURE__ */ getSchemaMessage(issue.lang) : null) ?? config$1.message ?? /* @__PURE__ */ getGlobalMessage(issue.lang);
  if (message$1 !== undefined)
    issue.message = typeof message$1 === "function" ? message$1(issue) : message$1;
  if (isSchema)
    dataset.typed = false;
  if (dataset.issues)
    dataset.issues.push(issue);
  else
    dataset.issues = [issue];
}
function _getStandardProps(context) {
  return {
    version: 1,
    vendor: "valibot",
    validate(value$1) {
      return context["~run"]({ value: value$1 }, /* @__PURE__ */ getGlobalConfig());
    }
  };
}
function _isValidObjectKey(object$1, key) {
  return Object.hasOwn(object$1, key) && key !== "__proto__" && key !== "prototype" && key !== "constructor";
}
function _joinExpects(values$1, separator) {
  const list = [...new Set(values$1)];
  if (list.length > 1)
    return `(${list.join(` ${separator} `)})`;
  return list[0] ?? "never";
}
function check(requirement, message$1) {
  return {
    kind: "validation",
    type: "check",
    reference: check,
    async: false,
    expects: null,
    requirement,
    message: message$1,
    "~run"(dataset, config$1) {
      if (dataset.typed && !this.requirement(dataset.value))
        _addIssue(this, "input", dataset, config$1);
      return dataset;
    }
  };
}
function integer(message$1) {
  return {
    kind: "validation",
    type: "integer",
    reference: integer,
    async: false,
    expects: null,
    requirement: Number.isInteger,
    message: message$1,
    "~run"(dataset, config$1) {
      if (dataset.typed && !this.requirement(dataset.value))
        _addIssue(this, "integer", dataset, config$1);
      return dataset;
    }
  };
}
function minLength(requirement, message$1) {
  return {
    kind: "validation",
    type: "min_length",
    reference: minLength,
    async: false,
    expects: `>=${requirement}`,
    requirement,
    message: message$1,
    "~run"(dataset, config$1) {
      if (dataset.typed && dataset.value.length < this.requirement)
        _addIssue(this, "length", dataset, config$1, { received: `${dataset.value.length}` });
      return dataset;
    }
  };
}
function minValue(requirement, message$1) {
  return {
    kind: "validation",
    type: "min_value",
    reference: minValue,
    async: false,
    expects: `>=${requirement instanceof Date ? requirement.toJSON() : /* @__PURE__ */ _stringify(requirement)}`,
    requirement,
    message: message$1,
    "~run"(dataset, config$1) {
      if (dataset.typed && !(dataset.value >= this.requirement))
        _addIssue(this, "value", dataset, config$1, { received: dataset.value instanceof Date ? dataset.value.toJSON() : /* @__PURE__ */ _stringify(dataset.value) });
      return dataset;
    }
  };
}
function regex2(requirement, message$1) {
  return {
    kind: "validation",
    type: "regex",
    reference: regex2,
    async: false,
    expects: `${requirement}`,
    requirement,
    message: message$1,
    "~run"(dataset, config$1) {
      if (dataset.typed && !this.requirement.test(dataset.value))
        _addIssue(this, "format", dataset, config$1);
      return dataset;
    }
  };
}
function startsWith(requirement, message$1) {
  return {
    kind: "validation",
    type: "starts_with",
    reference: startsWith,
    async: false,
    expects: `"${requirement}"`,
    requirement,
    message: message$1,
    "~run"(dataset, config$1) {
      if (dataset.typed && !dataset.value.startsWith(this.requirement))
        _addIssue(this, "start", dataset, config$1, { received: `"${dataset.value.slice(0, this.requirement.length)}"` });
      return dataset;
    }
  };
}
function url(message$1) {
  return {
    kind: "validation",
    type: "url",
    reference: url,
    async: false,
    expects: null,
    requirement(input) {
      try {
        new URL(input);
        return true;
      } catch {
        return false;
      }
    },
    message: message$1,
    "~run"(dataset, config$1) {
      if (dataset.typed && !this.requirement(dataset.value))
        _addIssue(this, "URL", dataset, config$1);
      return dataset;
    }
  };
}
var _LruCache = class {
  constructor(config$1) {
    this.refCount = 0;
    this.maxSize = config$1?.maxSize ?? 1000;
    this.maxAge = config$1?.maxAge ?? Infinity;
    this.hasMaxAge = isFinite(this.maxAge);
  }
  #stringify(input) {
    const type = typeof input;
    if (type === "string")
      return `"${input}"`;
    if (type === "number" || type === "boolean")
      return `${input}`;
    if (type === "bigint")
      return `${input}n`;
    if (type === "object" || type === "function") {
      if (input) {
        this.refIds ??= /* @__PURE__ */ new WeakMap;
        let id = this.refIds.get(input);
        if (!id) {
          id = ++this.refCount;
          this.refIds.set(input, id);
        }
        return `#${id}`;
      }
      return "null";
    }
    return type;
  }
  key(input, config$1 = {}) {
    return `${this.#stringify(input)}|${this.#stringify(config$1.lang)}|${this.#stringify(config$1.message)}|${this.#stringify(config$1.abortEarly)}|${this.#stringify(config$1.abortPipeEarly)}`;
  }
  get(key) {
    if (!this.store)
      return;
    const entry = this.store.get(key);
    if (!entry)
      return;
    if (this.hasMaxAge && Date.now() - entry[1] > this.maxAge) {
      this.store.delete(key);
      return;
    }
    this.store.delete(key);
    this.store.set(key, entry);
    return entry[0];
  }
  set(key, value$1) {
    this.store ??= /* @__PURE__ */ new Map;
    this.store.delete(key);
    const timestamp = this.hasMaxAge ? Date.now() : 0;
    this.store.set(key, [value$1, timestamp]);
    if (this.store.size > this.maxSize)
      this.store.delete(this.store.keys().next().value);
  }
  clear() {
    this.store?.clear();
  }
};
function getFallback(schema, dataset, config$1) {
  return typeof schema.fallback === "function" ? schema.fallback(dataset, config$1) : schema.fallback;
}
function getDefault(schema, dataset, config$1) {
  return typeof schema.default === "function" ? schema.default(dataset, config$1) : schema.default;
}
function array(item, message$1) {
  return {
    kind: "schema",
    type: "array",
    reference: array,
    expects: "Array",
    async: false,
    item,
    message: message$1,
    get "~standard"() {
      return /* @__PURE__ */ _getStandardProps(this);
    },
    "~run"(dataset, config$1) {
      const input = dataset.value;
      if (Array.isArray(input)) {
        dataset.typed = true;
        dataset.value = [];
        for (let key = 0;key < input.length; key++) {
          const value$1 = input[key];
          const itemDataset = this.item["~run"]({ value: value$1 }, config$1);
          if (itemDataset.issues) {
            const pathItem = {
              type: "array",
              origin: "value",
              input,
              key,
              value: value$1
            };
            for (const issue of itemDataset.issues) {
              if (issue.path)
                issue.path.unshift(pathItem);
              else
                issue.path = [pathItem];
              dataset.issues?.push(issue);
            }
            if (!dataset.issues)
              dataset.issues = itemDataset.issues;
            if (config$1.abortEarly) {
              dataset.typed = false;
              break;
            }
          }
          if (!itemDataset.typed)
            dataset.typed = false;
          dataset.value.push(itemDataset.value);
        }
      } else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  };
}
function boolean(message$1) {
  return {
    kind: "schema",
    type: "boolean",
    reference: boolean,
    expects: "boolean",
    async: false,
    message: message$1,
    get "~standard"() {
      return /* @__PURE__ */ _getStandardProps(this);
    },
    "~run"(dataset, config$1) {
      if (typeof dataset.value === "boolean")
        dataset.typed = true;
      else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  };
}
function literal(literal_, message$1) {
  return {
    kind: "schema",
    type: "literal",
    reference: literal,
    expects: /* @__PURE__ */ _stringify(literal_),
    async: false,
    literal: literal_,
    message: message$1,
    get "~standard"() {
      return /* @__PURE__ */ _getStandardProps(this);
    },
    "~run"(dataset, config$1) {
      if (dataset.value === this.literal)
        dataset.typed = true;
      else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  };
}
function number(message$1) {
  return {
    kind: "schema",
    type: "number",
    reference: number,
    expects: "number",
    async: false,
    message: message$1,
    get "~standard"() {
      return /* @__PURE__ */ _getStandardProps(this);
    },
    "~run"(dataset, config$1) {
      if (typeof dataset.value === "number" && !isNaN(dataset.value))
        dataset.typed = true;
      else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  };
}
function object(entries$1, message$1) {
  return {
    kind: "schema",
    type: "object",
    reference: object,
    expects: "Object",
    async: false,
    entries: entries$1,
    message: message$1,
    get "~standard"() {
      return /* @__PURE__ */ _getStandardProps(this);
    },
    "~run"(dataset, config$1) {
      const input = dataset.value;
      if (input && typeof input === "object") {
        dataset.typed = true;
        dataset.value = {};
        for (const key in this.entries) {
          const valueSchema = this.entries[key];
          if (key in input || (valueSchema.type === "exact_optional" || valueSchema.type === "optional" || valueSchema.type === "nullish") && valueSchema.default !== undefined) {
            const value$1 = key in input ? input[key] : /* @__PURE__ */ getDefault(valueSchema);
            const valueDataset = valueSchema["~run"]({ value: value$1 }, config$1);
            if (valueDataset.issues) {
              const pathItem = {
                type: "object",
                origin: "value",
                input,
                key,
                value: value$1
              };
              for (const issue of valueDataset.issues) {
                if (issue.path)
                  issue.path.unshift(pathItem);
                else
                  issue.path = [pathItem];
                dataset.issues?.push(issue);
              }
              if (!dataset.issues)
                dataset.issues = valueDataset.issues;
              if (config$1.abortEarly) {
                dataset.typed = false;
                break;
              }
            }
            if (!valueDataset.typed)
              dataset.typed = false;
            dataset.value[key] = valueDataset.value;
          } else if (valueSchema.fallback !== undefined)
            dataset.value[key] = /* @__PURE__ */ getFallback(valueSchema);
          else if (valueSchema.type !== "exact_optional" && valueSchema.type !== "optional" && valueSchema.type !== "nullish") {
            _addIssue(this, "key", dataset, config$1, {
              input: undefined,
              expected: `"${key}"`,
              path: [{
                type: "object",
                origin: "key",
                input,
                key,
                value: input[key]
              }]
            });
            if (config$1.abortEarly)
              break;
          }
        }
      } else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  };
}
function optional(wrapped, default_) {
  return {
    kind: "schema",
    type: "optional",
    reference: optional,
    expects: `(${wrapped.expects} | undefined)`,
    async: false,
    wrapped,
    default: default_,
    get "~standard"() {
      return /* @__PURE__ */ _getStandardProps(this);
    },
    "~run"(dataset, config$1) {
      if (dataset.value === undefined) {
        if (this.default !== undefined)
          dataset.value = /* @__PURE__ */ getDefault(this, dataset, config$1);
        if (dataset.value === undefined) {
          dataset.typed = true;
          return dataset;
        }
      }
      return this.wrapped["~run"](dataset, config$1);
    }
  };
}
function picklist(options, message$1) {
  return {
    kind: "schema",
    type: "picklist",
    reference: picklist,
    expects: /* @__PURE__ */ _joinExpects(options.map(_stringify), "|"),
    async: false,
    options,
    message: message$1,
    get "~standard"() {
      return /* @__PURE__ */ _getStandardProps(this);
    },
    "~run"(dataset, config$1) {
      if (this.options.includes(dataset.value))
        dataset.typed = true;
      else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  };
}
function record(key, value$1, message$1) {
  return {
    kind: "schema",
    type: "record",
    reference: record,
    expects: "Object",
    async: false,
    key,
    value: value$1,
    message: message$1,
    get "~standard"() {
      return /* @__PURE__ */ _getStandardProps(this);
    },
    "~run"(dataset, config$1) {
      const input = dataset.value;
      if (input && typeof input === "object") {
        dataset.typed = true;
        dataset.value = {};
        for (const entryKey in input)
          if (/* @__PURE__ */ _isValidObjectKey(input, entryKey)) {
            const entryValue = input[entryKey];
            const keyDataset = this.key["~run"]({ value: entryKey }, config$1);
            if (keyDataset.issues) {
              const pathItem = {
                type: "object",
                origin: "key",
                input,
                key: entryKey,
                value: entryValue
              };
              for (const issue of keyDataset.issues) {
                issue.path = [pathItem];
                dataset.issues?.push(issue);
              }
              if (!dataset.issues)
                dataset.issues = keyDataset.issues;
              if (config$1.abortEarly) {
                dataset.typed = false;
                break;
              }
            }
            const valueDataset = this.value["~run"]({ value: entryValue }, config$1);
            if (valueDataset.issues) {
              const pathItem = {
                type: "object",
                origin: "value",
                input,
                key: entryKey,
                value: entryValue
              };
              for (const issue of valueDataset.issues) {
                if (issue.path)
                  issue.path.unshift(pathItem);
                else
                  issue.path = [pathItem];
                dataset.issues?.push(issue);
              }
              if (!dataset.issues)
                dataset.issues = valueDataset.issues;
              if (config$1.abortEarly) {
                dataset.typed = false;
                break;
              }
            }
            if (!keyDataset.typed || !valueDataset.typed)
              dataset.typed = false;
            if (keyDataset.typed)
              dataset.value[keyDataset.value] = valueDataset.value;
          }
      } else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  };
}
function strictObject(entries$1, message$1) {
  return {
    kind: "schema",
    type: "strict_object",
    reference: strictObject,
    expects: "Object",
    async: false,
    entries: entries$1,
    message: message$1,
    get "~standard"() {
      return /* @__PURE__ */ _getStandardProps(this);
    },
    "~run"(dataset, config$1) {
      const input = dataset.value;
      if (input && typeof input === "object") {
        dataset.typed = true;
        dataset.value = {};
        for (const key in this.entries) {
          const valueSchema = this.entries[key];
          if (key in input || (valueSchema.type === "exact_optional" || valueSchema.type === "optional" || valueSchema.type === "nullish") && valueSchema.default !== undefined) {
            const value$1 = key in input ? input[key] : /* @__PURE__ */ getDefault(valueSchema);
            const valueDataset = valueSchema["~run"]({ value: value$1 }, config$1);
            if (valueDataset.issues) {
              const pathItem = {
                type: "object",
                origin: "value",
                input,
                key,
                value: value$1
              };
              for (const issue of valueDataset.issues) {
                if (issue.path)
                  issue.path.unshift(pathItem);
                else
                  issue.path = [pathItem];
                dataset.issues?.push(issue);
              }
              if (!dataset.issues)
                dataset.issues = valueDataset.issues;
              if (config$1.abortEarly) {
                dataset.typed = false;
                break;
              }
            }
            if (!valueDataset.typed)
              dataset.typed = false;
            dataset.value[key] = valueDataset.value;
          } else if (valueSchema.fallback !== undefined)
            dataset.value[key] = /* @__PURE__ */ getFallback(valueSchema);
          else if (valueSchema.type !== "exact_optional" && valueSchema.type !== "optional" && valueSchema.type !== "nullish") {
            _addIssue(this, "key", dataset, config$1, {
              input: undefined,
              expected: `"${key}"`,
              path: [{
                type: "object",
                origin: "key",
                input,
                key,
                value: input[key]
              }]
            });
            if (config$1.abortEarly)
              break;
          }
        }
        if (!dataset.issues || !config$1.abortEarly) {
          for (const key in input)
            if (!(key in this.entries)) {
              _addIssue(this, "key", dataset, config$1, {
                input: key,
                expected: "never",
                path: [{
                  type: "object",
                  origin: "key",
                  input,
                  key,
                  value: input[key]
                }]
              });
              break;
            }
        }
      } else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  };
}
function string(message$1) {
  return {
    kind: "schema",
    type: "string",
    reference: string,
    expects: "string",
    async: false,
    message: message$1,
    get "~standard"() {
      return /* @__PURE__ */ _getStandardProps(this);
    },
    "~run"(dataset, config$1) {
      if (typeof dataset.value === "string")
        dataset.typed = true;
      else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  };
}
function variant(key, options, message$1) {
  return {
    kind: "schema",
    type: "variant",
    reference: variant,
    expects: "Object",
    async: false,
    key,
    options,
    message: message$1,
    get "~standard"() {
      return /* @__PURE__ */ _getStandardProps(this);
    },
    "~run"(dataset, config$1) {
      const input = dataset.value;
      if (input && typeof input === "object") {
        let outputDataset;
        let maxDiscriminatorPriority = 0;
        let invalidDiscriminatorKey = this.key;
        let expectedDiscriminators = [];
        const parseOptions = (variant$1, allKeys) => {
          for (const schema of variant$1.options) {
            if (schema.type === "variant")
              parseOptions(schema, new Set(allKeys).add(schema.key));
            else {
              let keysAreValid = true;
              let currentPriority = 0;
              for (const currentKey of allKeys) {
                const discriminatorSchema = schema.entries[currentKey];
                if (currentKey in input ? discriminatorSchema["~run"]({
                  typed: false,
                  value: input[currentKey]
                }, { abortEarly: true }).issues : discriminatorSchema.type !== "exact_optional" && discriminatorSchema.type !== "optional" && discriminatorSchema.type !== "nullish") {
                  keysAreValid = false;
                  if (invalidDiscriminatorKey !== currentKey && (maxDiscriminatorPriority < currentPriority || maxDiscriminatorPriority === currentPriority && (currentKey in input) && !(invalidDiscriminatorKey in input))) {
                    maxDiscriminatorPriority = currentPriority;
                    invalidDiscriminatorKey = currentKey;
                    expectedDiscriminators = [];
                  }
                  if (invalidDiscriminatorKey === currentKey)
                    expectedDiscriminators.push(schema.entries[currentKey].expects);
                  break;
                }
                currentPriority++;
              }
              if (keysAreValid) {
                const optionDataset = schema["~run"]({ value: input }, config$1);
                if (!outputDataset || !outputDataset.typed && optionDataset.typed)
                  outputDataset = optionDataset;
              }
            }
            if (outputDataset && !outputDataset.issues)
              break;
          }
        };
        parseOptions(this, new Set([this.key]));
        if (outputDataset)
          return outputDataset;
        _addIssue(this, "type", dataset, config$1, {
          input: input[invalidDiscriminatorKey],
          expected: /* @__PURE__ */ _joinExpects(expectedDiscriminators, "|"),
          path: [{
            type: "object",
            origin: "value",
            input,
            key: invalidDiscriminatorKey,
            value: input[invalidDiscriminatorKey]
          }]
        });
      } else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  };
}
function pipe(...pipe$1) {
  return {
    ...pipe$1[0],
    pipe: pipe$1,
    get "~standard"() {
      return /* @__PURE__ */ _getStandardProps(this);
    },
    "~run"(dataset, config$1) {
      for (const item of pipe$1)
        if (item.kind !== "metadata") {
          if (dataset.issues && (item.kind === "schema" || item.kind === "transformation")) {
            dataset.typed = false;
            break;
          }
          if (!dataset.issues || !config$1.abortEarly && !config$1.abortPipeEarly)
            dataset = item["~run"](dataset, config$1);
        }
      return dataset;
    }
  };
}
function safeParse(schema, input, config$1) {
  const dataset = schema["~run"]({ value: input }, /* @__PURE__ */ getGlobalConfig(config$1));
  return {
    typed: dataset.typed,
    success: !dataset.issues,
    output: dataset.value,
    issues: dataset.issues
  };
}

// src/domain/dotfiles/model.ts
var MODEL_VERSION = 1;
var text2 = pipe(string(), minLength(1));
var optionalText = optional(text2);
var strings2 = optional(array(text2), []);
var os = picklist(["linux", "darwin", "windows"]);
var owner = picklist(["dot", "system", "user", "runtime"]);
var kind = picklist(["command", "desktop", "framework", "service"]);
var check2 = variant("type", [
  strictObject({ type: literal("command"), command: text2, args: strings2 }),
  strictObject({ type: literal("path"), path: text2 }),
  strictObject({
    type: literal("systemd"),
    unit: text2,
    enabled: optional(boolean()),
    active: optional(boolean())
  }),
  strictObject({
    type: literal("kubernetes-api"),
    command: text2,
    args: strings2
  }),
  strictObject({
    type: literal("kubeconfig"),
    path: text2,
    owner: text2,
    group: text2,
    mode: pipe(text2, regex2(/^0?[0-7]{3}$/))
  })
]);
var healthSchema = pipe(strictObject({
  mode: picklist(["automatic", "manual"]),
  severity: picklist(["blocking", "optional"]),
  checks: optional(array(check2), []),
  guidance: optionalText
}), check((h3) => h3.mode === "manual" ? h3.checks.length === 0 && !!h3.guidance : h3.checks.length > 0, "automatic health needs checks; manual health needs guidance and no checks"));
var artifact = strictObject({
  url: pipe(text2, url(), startsWith("https://")),
  sha256: pipe(text2, regex2(/^[a-fA-F0-9]{64}$/))
});
var release2 = strictObject({
  version: text2,
  destination: text2,
  artifacts: record(picklist(["amd64", "arm64"]), artifact)
});
var kubeconfig = strictObject({
  path: text2,
  owner: text2,
  group: text2,
  mode: pipe(text2, regex2(/^0?[0-7]{3}$/))
});
var service = strictObject({
  config_path: text2,
  kubeconfig,
  fresh_install: strictObject({ disable: strings2, enable: strings2 })
});
var platformConfigSchema = strictObject({
  version: optionalText,
  release: optional(release2),
  service: optional(service)
});
var platformSchema = pipe(strictObject({
  install: picklist([
    "apt",
    "brew",
    "brew-cask",
    "winget",
    "official",
    "fallback",
    "powershell-gallery",
    "system"
  ]),
  owner,
  handler: optional(picklist([
    "docker-engine",
    "k3s",
    "official-release",
    "oh-my-zsh",
    "codex-cli",
    "claude-code"
  ])),
  package: text2,
  guidance: optionalText,
  version: optionalText,
  release: optional(release2),
  service: optional(service)
}), check((p2) => p2.handler !== "official-release" || !!p2.version && !!p2.release && p2.version === p2.release.version && Object.keys(p2.release.artifacts).length > 0, "official-release needs matching pinned version and artifacts"), check((p2) => p2.handler !== "k3s" || !!p2.version && !!p2.service && p2.service.fresh_install.disable.length + p2.service.fresh_install.enable.length > 0, "k3s needs pinned version and complete service policy"), check((p2) => !p2.handler || p2.install === "official", "handlers require official method"), check((p2) => p2.owner !== "runtime", "package platform cannot have runtime ownership"));
var common = {
  homepage: pipe(text2, url()),
  github: optional(pipe(text2, regex2(/^[\w.-]+\/[\w.-]+$/))),
  kind,
  health: healthSchema
};
var softwareSchema = strictObject({
  ...common,
  aliases: optional(record(os, array(text2)), {}),
  platforms: record(os, platformSchema)
});
var runtimeSchema = strictObject({
  ...common,
  runtime: text2,
  owner: literal("runtime"),
  guidance: text2
});
var hostSchema = strictObject({
  aliases: strings2,
  os,
  purpose: optionalText,
  shell: picklist(["zsh", "bash", "pwsh", "fish", "nu", "none"]),
  terminal: picklist([
    "ghostty",
    "wezterm",
    "windows-terminal",
    "alacritty",
    "kitty",
    "iterm2",
    "none"
  ]),
  toolsets: strings2,
  tools: strings2,
  exclude: strings2
});
var key = pipe(text2, regex2(/^[a-z0-9]+(?:[a-z0-9.-]*[a-z0-9])?$/));
var catalogSchema = strictObject({
  tools: record(key, softwareSchema),
  runtime_tools: record(key, runtimeSchema),
  toolsets: record(key, array(key)),
  hosts: record(key, hostSchema)
});
function validateCatalog(value) {
  const result = safeParse(catalogSchema, value);
  if (!result.success)
    throw new Error(result.issues.map((i4) => `${i4.path?.map((p2) => p2.key).join(".") ?? "catalog"}: ${i4.message}`).join(`
`));
  const c5 = result.output;
  for (const [id, tool] of Object.entries({ ...c5.tools, ...c5.runtime_tools })) {
    for (const check3 of tool.health.checks)
      if ("command" in check3 && (!/^[a-zA-Z0-9_.+-]+$/.test(check3.command) || check3.args.length && /^(?:ba|z|fi|da|k)?sh$|^(?:pwsh|powershell|cmd|python|node|perl|ruby)$/i.test(check3.command)))
        throw new Error(`${id}: health commands cannot execute arbitrary interpreter text`);
  }
  for (const [id, tool] of Object.entries(c5.tools))
    for (const [platform3, policy] of Object.entries(tool.platforms)) {
      if (policy.install === "apt" && platform3 !== "linux" || policy.install === "brew-cask" && platform3 !== "darwin" || ["winget", "powershell-gallery"].includes(policy.install) && platform3 !== "windows")
        throw new Error(`${id}: ${policy.install} is unsupported on ${platform3}`);
    }
  const all = new Set([
    ...Object.keys(c5.tools),
    ...Object.keys(c5.runtime_tools)
  ]);
  if (all.size !== Object.keys(c5.tools).length + Object.keys(c5.runtime_tools).length)
    throw new Error("Duplicate package/runtime ID");
  const identities = new Set;
  for (const [id, h3] of Object.entries(c5.hosts)) {
    for (const name of [id, ...h3.aliases]) {
      const k2 = name.toLowerCase();
      if (identities.has(k2))
        throw new Error(`Ambiguous host identity: ${name}`);
      identities.add(k2);
    }
    for (const set of h3.toolsets)
      if (!c5.toolsets[set])
        throw new Error(`host ${id}: unknown toolset ${set}`);
    for (const tool of [...h3.tools, ...h3.exclude])
      if (!all.has(tool))
        throw new Error(`host ${id}: unknown software ${tool}`);
    for (const tool of h3.tools)
      if (c5.tools[tool] && !c5.tools[tool].platforms[h3.os])
        throw new Error(`host ${id}: ${tool} does not support ${h3.os}`);
  }
  for (const [set, ids] of Object.entries(c5.toolsets))
    for (const id of ids)
      if (!all.has(id))
        throw new Error(`toolset ${set}: unknown software ${id}`);
  return c5;
}
function resolvePlan(c5, id) {
  const host = c5.hosts[id];
  if (!host)
    throw new Error(`Unknown or unbound host ${id || "(none)"}. Run chc dotfiles init --host <published-id>.`);
  const entries = [];
  const skipped = [];
  const seen = new Set(host.exclude);
  const selected = [
    ...host.toolsets.flatMap((s2) => c5.toolsets[s2].map((t3) => ({ id: t3, provenance: `toolset:${s2}` }))),
    ...host.tools.map((t3) => ({ id: t3, provenance: "host" }))
  ];
  for (const item of selected) {
    if (seen.has(item.id))
      continue;
    seen.add(item.id);
    const software = c5.tools[item.id] ?? c5.runtime_tools[item.id];
    if (c5.runtime_tools[item.id])
      entries.push({ ...item, classification: "runtime", software });
    else if (c5.tools[item.id].platforms[host.os])
      entries.push({
        ...item,
        classification: "package",
        software,
        platform: c5.tools[item.id].platforms[host.os]
      });
    else
      skipped.push({ ...item, reason: `unsupported on ${host.os}` });
  }
  return {
    host: id,
    os: host.os,
    shell: host.shell,
    terminal: host.terminal,
    toolsets: host.toolsets,
    entries,
    skipped
  };
}
function assertCompatibleHost(c5, id, machine) {
  const h3 = c5.hosts[id];
  if (!h3)
    throw new Error(`Host ${id} is not published. Define/activate it in Notion, review notion pull, publish Git, update this source, then init.`);
  if (h3.os !== machine.os || (h3.purpose?.toLowerCase().includes("wsl") ?? false) !== machine.wsl)
    throw new Error(`Host ${id} is incompatible with ${machine.os}${machine.wsl ? "/WSL" : ""}`);
  return h3;
}

// src/infra/dotfiles/source.ts
var GENERATED_FILES = [
  "dotfiles/data/packages.yaml",
  "dotfiles/data/runtime-tools.yaml",
  "dotfiles/data/toolsets.yaml",
  "dotfiles/home/.chezmoidata/hosts.yaml"
];
var MANIFEST = "dotfiles/notion/manifest.json";
var TRANSACTION = "dotfiles/notion/.transaction";
var digest = (s2) => createHash4("sha256").update(s2).digest("hex");
function installedSource() {
  let p2 = dirname14(fileURLToPath2(import.meta.url));
  while (true) {
    if (existsSync4(join17(p2, "package.json")) && existsSync4(join17(p2, ".chezmoiroot")))
      return p2;
    const parent = dirname14(p2);
    if (parent === p2)
      throw new Error("Installed dotfiles assets missing");
    p2 = parent;
  }
}
async function readBinding(system) {
  const environment = system.environment ?? process.env;
  const directory = join17(environment.XDG_CONFIG_HOME ?? join17(system.home, ".config"), "chezmoi");
  let config = {};
  let configFile;
  let native = !!await system.which("chezmoi");
  if (native) {
    try {
      config = JSON.parse(await checkedRun(system, "chezmoi", [
        "dump-config",
        "--format",
        "json"
      ]));
      configFile = (await checkedRun(system, "chezmoi", [
        "execute-template",
        "{{ .chezmoi.configFile }}"
      ])).trim() || undefined;
    } catch (error) {
      if (error.code !== "ENOENT")
        throw error;
      native = false;
      config = {};
    }
  }
  if (!native) {
    for (const extension of ["toml", "yaml", "yml", "json"]) {
      const path = join17(directory, `chezmoi.${extension}`);
      const content = await readOptional(path);
      if (content === undefined)
        continue;
      if (configFile)
        throw new Error("Multiple chezmoi configuration files found; install chezmoi to resolve the authoritative configuration.");
      configFile = path;
      try {
        config = extension === "toml" ? parse(content) : extension === "json" ? JSON.parse(content) : $parse(content);
      } catch {
        throw new Error(`Cannot parse chezmoi configuration: ${path}`);
      }
    }
  }
  const data = config.data;
  const host = typeof data?.local?.host === "string" && data.local.host ? data.local.host : undefined;
  const defaultSource = join17(environment.XDG_DATA_HOME ?? join17(system.home, ".local/share"), "chezmoi");
  const candidate = typeof config.sourceDir === "string" ? config.sourceDir : join17(environment.XDG_DATA_HOME ?? join17(system.home, ".local/share"), "chezmoi");
  const source = candidate.replace(/^~(?=\/|\\|$)/, system.home);
  const configured = !!host || (native ? resolve8(source) !== resolve8(defaultSource) : typeof config.sourceDir === "string" && !!config.sourceDir) || existsSync4(source);
  if (configured && !isAbsolute5(source))
    throw new Error("chezmoi sourceDir must be absolute; use init with an explicit --source path.");
  return { source: configured ? source : undefined, host, configFile };
}
async function resolveSource(system, explicit) {
  const binding = explicit ? {} : await readBinding(system);
  const source = await realpath4(explicit ? resolve8(explicit.replace(/^~(?=\/|\\|$)/, system.home)) : binding.source ?? installedSource());
  if ((await readOptional(join17(source, ".chezmoiroot")))?.trim() !== "dotfiles/home")
    throw new Error(`Invalid dotfiles source: ${source}. Rebind with chc dotfiles init --source <checkout>.`);
  return { source, binding };
}
async function assertNoTransaction(source) {
  if (existsSync4(join17(source, TRANSACTION)))
    throw new Error(`Interrupted Notion publication at ${join17(source, TRANSACTION)}. Retry chc dotfiles notion pull --source ${source} before using this generation.`);
}
async function readSources(source) {
  const s2 = JSON.parse(await readFile16(join17(source, "dotfiles/notion/sources.json"), "utf8"));
  if (Object.keys(s2).sort().join() !== "apiVersion,sources,version" || Object.keys(s2.sources ?? {}).sort().join() !== "hosts,software,toolsets" || new Set(Object.values(s2.sources ?? {})).size !== 3 || s2.version !== 1 || s2.apiVersion !== "2026-03-11" || !["software", "toolsets", "hosts"].every((g4) => /^[a-f0-9-]{36}$/.test(s2.sources?.[g4])))
    throw new Error("Unsupported Notion sources configuration");
  return s2;
}
function validateManifest(input) {
  const stable = pipe(string(), regex2(/^[a-z0-9]+[a-z0-9.-]*$/));
  const pageId = pipe(string(), regex2(/^[a-fA-F0-9]{8}(?:-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12}$/));
  const entries = record(pageId, strictObject({ key: stable, state: picklist(["active", "retired"]) }));
  const parsed = safeParse(strictObject({
    version: literal(1),
    modelVersion: literal(MODEL_VERSION),
    generation: pipe(number(), integer(), minValue(0)),
    alignmentReviewed: boolean(),
    baseline: optional(pipe(string(), regex2(/^[a-f0-9]{40}$/))),
    identities: strictObject({
      software: entries,
      toolsets: entries,
      hosts: entries
    }),
    identityMigrations: array(strictObject({
      group: picklist(["software", "toolsets", "hosts"]),
      page: pageId,
      from: stable,
      to: stable
    })),
    files: record(string(), pipe(string(), regex2(/^[a-f0-9]{64}$/)))
  }), input);
  if (!parsed.success)
    throw new Error(`Unsupported or invalid dotfiles manifest/schema: ${parsed.issues.map((i4) => i4.message).join("; ")}`);
  const m3 = parsed.output;
  const pages = new Set;
  for (const entries2 of Object.values(m3.identities)) {
    const keys = new Set;
    for (const [page, identity2] of Object.entries(entries2)) {
      const id = page.toLowerCase();
      if (pages.has(id) || keys.has(identity2.key))
        throw new Error("Duplicate manifest identity");
      pages.add(id);
      keys.add(identity2.key);
    }
  }
  for (const migration of m3.identityMigrations)
    if (!Object.keys(m3.identities[migration.group] ?? {}).some((p2) => p2.toLowerCase() === migration.page.toLowerCase()) || migration.from === migration.to)
      throw new Error("Invalid manifest identity migration");
  if (Object.keys(m3.files ?? {}).sort().join() !== [...GENERATED_FILES].sort().join())
    throw new Error("Manifest generated-file inventory mismatch");
  return m3;
}
function parseCatalog(files) {
  const docs = GENERATED_FILES.map((f4) => $parse(files[f4], { uniqueKeys: true }));
  for (const [i4, key2] of [
    "tools",
    "runtime_tools",
    "toolsets",
    "hosts"
  ].entries())
    if (!docs[i4] || Object.keys(docs[i4]).length !== 1 || Object.keys(docs[i4])[0] !== key2)
      throw new Error(`Unknown or missing document fields: ${GENERATED_FILES[i4]}`);
  return validateCatalog({ ...docs[0], ...docs[1], ...docs[2], ...docs[3] });
}
async function loadSnapshot(source) {
  await assertNoTransaction(source);
  const manifestText = await readFile16(join17(source, MANIFEST), "utf8");
  const manifest = validateManifest(JSON.parse(manifestText));
  const files = {};
  for (const f4 of GENERATED_FILES) {
    files[f4] = await readFile16(join17(source, f4), "utf8");
    if (digest(files[f4]) !== manifest.files[f4])
      throw new Error(`Snapshot digest mismatch: ${f4}. Restore a complete generation or review notion pull.`);
  }
  const catalog = parseCatalog(files);
  validateSnapshotReferences(catalog, manifest);
  await assertNoTransaction(source);
  if (await readFile16(join17(source, MANIFEST), "utf8") !== manifestText)
    throw new Error("Snapshot changed during read; retry against a complete generation.");
  return { catalog, manifest, files, manifestText };
}
function validateSnapshotReferences(catalog, manifest) {
  if (manifest.generation > 0)
    for (const [group, keys] of Object.entries({
      software: Object.keys({ ...catalog.tools, ...catalog.runtime_tools }),
      toolsets: Object.keys(catalog.toolsets),
      hosts: Object.keys(catalog.hosts)
    })) {
      const active = Object.entries(manifest.identities[group]).filter(([, identity2]) => identity2.state === "active").map(([page, identity2]) => manifest.identityMigrations.find((m3) => m3.group === group && m3.page.toLowerCase() === page.toLowerCase() && m3.from === identity2.key)?.to ?? identity2.key);
      if (keys.length !== active.length || keys.some((key2) => !active.includes(key2)))
        throw new Error(`Published ${group} references do not match reviewed manifest identities`);
    }
}
async function writableSource(source, system) {
  const root = (await checkedRun(system, "git", ["rev-parse", "--show-toplevel"], {
    cwd: source
  })).trim();
  if (await realpath4(root) !== await realpath4(source))
    throw new Error("Notion pull requires the root of a writable CthuTool Git checkout");
  if (JSON.parse(await readFile16(join17(source, "package.json"), "utf8")).name !== "cthutool")
    throw new Error("Not a CthuTool checkout");
  await access3(join17(source, "dotfiles/notion"), constants2.W_OK);
  for (const f4 of [...GENERATED_FILES, MANIFEST])
    await access3(join17(source, f4), constants2.W_OK);
  for (const f4 of [...GENERATED_FILES, MANIFEST])
    if (await realpath4(join17(source, f4)) !== join17(source, f4))
      throw new Error(`Linked generated file is not writable: ${f4}`);
}

// src/domain/cli-source-manager.ts
import { spawn as spawn3 } from "node:child_process";
import { randomUUID as randomUUID4 } from "node:crypto";
import { existsSync as existsSync5, readFileSync as readFileSync3 } from "node:fs";
import {
  mkdir as mkdir9,
  readFile as readFile17,
  realpath as realpath5,
  rename as rename4,
  rm as rm4,
  writeFile as writeFile7
} from "node:fs/promises";
import { homedir as homedir6 } from "node:os";
import { dirname as dirname15, isAbsolute as isAbsolute6, join as join18, resolve as resolve9 } from "node:path";
var sourceRegistryVersion = 1;
var sourceSwitchWaitMs = 2000;
var sourceSwitchPollMs = 50;
var maxCommandDetailLength = 600;
var cliManagedSourceState = Symbol("cliManagedSourceState");

class CliSourceError extends Error {
  code;
  hint;
  causeText;
  constructor(options) {
    const causeText = options.cause ? boundedCommandDetail(options.cause) : undefined;
    super([
      options.message,
      causeText ? `Cause: ${causeText}` : undefined,
      options.hint ? `Next: ${options.hint}` : undefined
    ].filter(Boolean).join(`
`));
    this.name = "CliSourceError";
    this.code = options.code;
    this.hint = options.hint;
    this.causeText = causeText;
  }
}
var defaultDeps = {
  home: homedir6,
  cwd: () => process.cwd(),
  runtimeRoot: getCliRuntimeRoot,
  now: Date.now,
  sleep: (milliseconds) => new Promise((resolvePromise) => {
    setTimeout(resolvePromise, milliseconds);
  }),
  runGit: (cwd, args) => runProcess("git", ["-C", cwd, ...args]),
  async relinkGlobal(target) {
    const result = await runProcess("npm", [
      "install",
      "-g",
      "--ignore-scripts",
      target
    ]);
    if (result.code !== 0) {
      throw new CliSourceError({
        code: "source_switch_failed",
        message: `Failed to relink the global chc command to ${target}.`,
        cause: result.stderr || result.stdout,
        hint: remoteInstallerRecoveryHint()
      });
    }
  },
  async resolveGlobalPackageTarget() {
    const result = await runProcess("npm", ["root", "-g"]);
    if (result.code !== 0 || result.stdout.trim().length === 0) {
      return;
    }
    const packagePath = join18(result.stdout.trim(), "cthutool");
    if (!existsSync5(packagePath)) {
      return;
    }
    return realpath5(packagePath);
  },
  async bootstrapManaged(target) {
    await runSelfUpdate({ installDir: target });
  }
};
function createCliSourceManagerDeps(overrides = {}) {
  return { ...defaultDeps, ...overrides };
}
function getCliSourceRegistryPath(home = homedir6()) {
  return join18(home, ".cthutool", "cli", "source-registry.json");
}
function getCliSourceSwitchLockPath(home = homedir6()) {
  return join18(home, ".cthutool", "locks", "cli-source-switch.lock");
}
function parseGitWorktreeList(value) {
  const records = [];
  let current = null;
  const finish = () => {
    if (current?.path) {
      records.push({
        path: current.path,
        head: current.head,
        branch: current.branch,
        detached: current.detached,
        locked: current.locked,
        prunable: current.prunable
      });
    }
    current = null;
  };
  for (const line of `${value}
`.split(/\r?\n/)) {
    if (line.length === 0) {
      finish();
      continue;
    }
    const separator = line.indexOf(" ");
    const key2 = separator === -1 ? line : line.slice(0, separator);
    const detail = separator === -1 ? "" : line.slice(separator + 1);
    if (key2 === "worktree") {
      finish();
      current = {
        path: detail,
        detached: false,
        locked: false,
        prunable: false
      };
      continue;
    }
    if (!current)
      continue;
    if (key2 === "HEAD")
      current.head = detail;
    if (key2 === "branch")
      current.branch = detail.replace(/^refs\/heads\//, "");
    if (key2 === "detached")
      current.detached = true;
    if (key2 === "locked")
      current.locked = true;
    if (key2 === "prunable")
      current.prunable = true;
  }
  return records;
}
async function discoverCliSources(deps = createCliSourceManagerDeps()) {
  const runtimeRoot = await canonicalExistingPath(deps.runtimeRoot());
  const managedRoot = await canonicalPath(getDefaultSelfUpdateInstallDir(deps.home()));
  const warnings = [];
  const candidates = [];
  const registryResult = await readSourceRegistry(deps.home());
  if (registryResult.warning)
    warnings.push(registryResult.warning);
  let development;
  if (!sameSourcePath(runtimeRoot, managedRoot)) {
    development = await tryResolveDevelopmentCheckout(runtimeRoot, deps);
  }
  if (!development) {
    const cwdCheckout = await tryResolveDevelopmentCheckout(deps.cwd(), deps);
    if (cwdCheckout && !sameSourcePath(cwdCheckout.mainRoot, managedRoot)) {
      development = cwdCheckout;
    }
  }
  if (!development && registryResult.registry) {
    const registered = await tryResolveDevelopmentCheckout(registryResult.registry.mainRoot, deps);
    if (registered && sameSourcePath(registered.commonDir, registryResult.registry.commonDir)) {
      development = registered;
    } else {
      candidates.push(unavailableCandidate({
        id: "local",
        kind: "main",
        path: registryResult.registry.mainRoot,
        active: sameSourcePath(runtimeRoot, registryResult.registry.mainRoot),
        reason: "The registered development checkout is missing or no longer matches its Git identity."
      }));
      warnings.push("Registered development checkout is unavailable; run `chc config set chc.source <path>` to select a valid CthuTool checkout.");
    }
  }
  if (development) {
    for (const [index, record2] of development.worktrees.entries()) {
      candidates.push(await inspectWorktreeCandidate(record2, index === 0 ? "main" : "worktree", development.mainRoot, runtimeRoot, deps));
    }
  } else if (!sameSourcePath(runtimeRoot, managedRoot)) {
    candidates.push(await inspectFallbackRuntimeCandidate(runtimeRoot, deps));
  }
  const managed = await inspectManagedCandidate(managedRoot, runtimeRoot, deps);
  candidates.push(managed);
  const deduplicated = deduplicateCandidates(candidates);
  const active = deduplicated.find((candidate) => candidate.active);
  if (!active) {
    const fallback = unavailableCandidate({
      id: "current",
      kind: sameSourcePath(runtimeRoot, managedRoot) ? "managed" : "main",
      path: runtimeRoot,
      active: true,
      reason: "The running source could not be classified as a valid checkout."
    });
    return {
      active: fallback,
      candidates: [fallback, ...deduplicated],
      warnings
    };
  }
  return { active, candidates: deduplicated, warnings };
}
async function registerCliSource(path, deps = createCliSourceManagerDeps()) {
  const checkout = await resolveDevelopmentCheckout(path, deps);
  const managedRoot = await canonicalPath(getDefaultSelfUpdateInstallDir(deps.home()));
  if (sameSourcePath(checkout.mainRoot, managedRoot)) {
    throw new CliSourceError({
      code: "source_invalid",
      message: "The managed checkout cannot be registered as the local development source.",
      hint: "Select a separate development clone or one of its linked worktrees with `chc config set chc.source <path>`."
    });
  }
  const registry = {
    version: sourceRegistryVersion,
    mainRoot: checkout.mainRoot,
    commonDir: checkout.commonDir
  };
  await writeSourceRegistry(registry, deps.home());
  return {
    mainRoot: registry.mainRoot,
    commonDir: registry.commonDir
  };
}
async function switchCliSource(selector, deps = createCliSourceManagerDeps()) {
  const inventory = await discoverCliSources(deps);
  const selected = await resolveCliSourceSelector(selector, inventory, deps);
  const previous = inventory.active;
  if (selected.kind === "managed" && getCliManagedSourceState(selected) === "absent") {
    return withSourceSwitchLock(deps, async () => {
      try {
        await deps.bootstrapManaged(selected.path);
      } catch (error) {
        throw toSwitchError(error, `Failed to bootstrap the managed source at ${selected.path}.`);
      }
      const refreshed = await inspectManagedCandidate(selected.path, selected.path, deps);
      assertAvailableSource(refreshed);
      await assertGlobalTarget(refreshed.path, deps);
      await rememberDevelopmentSource(previous, deps);
      return {
        status: "bootstrapped",
        previous,
        selected: { ...refreshed, active: true }
      };
    });
  }
  assertAvailableSource(selected);
  if (sameSourcePath(selected.path, previous.path)) {
    if (selected.kind !== "managed") {
      await registerCliSource(selected.path, deps);
    }
    return {
      status: "already_active",
      previous,
      selected: { ...selected, active: true }
    };
  }
  return withSourceSwitchLock(deps, async () => {
    try {
      await deps.relinkGlobal(selected.path);
      await assertGlobalTarget(selected.path, deps);
    } catch (error) {
      throw toSwitchError(error, `Failed to switch chc from ${previous.path} to ${selected.path}.`);
    }
    await rememberDevelopmentSource(selected.kind === "managed" ? previous : selected, deps);
    return {
      status: "switched",
      previous,
      selected: { ...selected, active: true }
    };
  });
}
async function getCliSourceSelectorCandidates(deps = createCliSourceManagerDeps()) {
  try {
    const inventory = await discoverCliSources(deps);
    return [
      ".",
      "local",
      "remote",
      ...inventory.candidates.filter((candidate) => candidate.kind === "worktree" && candidate.available).map((candidate) => candidate.id)
    ];
  } catch {
    return [".", "local", "remote"];
  }
}
async function resolveCliSourceSelector(rawSelector, inventory, deps) {
  const selector = rawSelector.trim();
  if (!selector) {
    throw new CliSourceError({
      code: "source_invalid",
      message: "A source selector is required."
    });
  }
  if (selector === "remote") {
    return requiredCandidate(inventory.candidates.find((candidate) => candidate.kind === "managed"), selector);
  }
  if (selector === "local") {
    return requiredCandidate(inventory.candidates.find((candidate) => candidate.kind === "main"), selector);
  }
  if (selector === ".") {
    return candidateFromExplicitPath(deps.cwd(), inventory.active.path, deps);
  }
  const discovered = inventory.candidates.find((candidate) => candidate.id === selector);
  if (discovered)
    return discovered;
  const explicitPath = resolve9(deps.cwd(), selector);
  if (existsSync5(explicitPath) || isAbsolute6(selector)) {
    return candidateFromExplicitPath(explicitPath, inventory.active.path, deps);
  }
  throw new CliSourceError({
    code: "source_unavailable",
    message: `Unknown source selector: ${selector}`,
    hint: "Run `chc config get chc.source` to inspect available selectors."
  });
}
async function candidateFromExplicitPath(path, runtimeRoot, deps) {
  const managedRoot = await canonicalPath(getDefaultSelfUpdateInstallDir(deps.home()));
  const checkout = await resolveDevelopmentCheckout(path, deps);
  const record2 = checkout.worktrees.find((item) => sameSourcePath(item.path, checkout.root));
  if (!record2) {
    throw new CliSourceError({
      code: "source_invalid",
      message: `Git did not report the selected checkout at ${checkout.root}.`
    });
  }
  if (sameSourcePath(checkout.root, managedRoot)) {
    return inspectManagedCandidate(managedRoot, runtimeRoot, deps);
  }
  return inspectWorktreeCandidate(record2, sameSourcePath(checkout.root, checkout.mainRoot) ? "main" : "worktree", checkout.mainRoot, runtimeRoot, deps);
}
async function resolveDevelopmentCheckout(path, deps) {
  const requested = resolve9(path);
  const rootResult = await deps.runGit(requested, [
    "rev-parse",
    "--show-toplevel"
  ]);
  if (rootResult.code !== 0 || rootResult.stdout.trim().length === 0) {
    throw new CliSourceError({
      code: "source_invalid",
      message: `The selected path is not a Git checkout: ${requested}`,
      cause: rootResult.stderr
    });
  }
  const root = await canonicalExistingPath(rootResult.stdout.trim());
  assertCthuToolPackage(root);
  const commonResult = await deps.runGit(root, [
    "rev-parse",
    "--git-common-dir"
  ]);
  if (commonResult.code !== 0 || commonResult.stdout.trim().length === 0) {
    throw new CliSourceError({
      code: "source_invalid",
      message: `Unable to resolve the Git common directory for ${root}.`,
      cause: commonResult.stderr
    });
  }
  const rawCommonDir = commonResult.stdout.trim();
  const commonDir = await canonicalExistingPath(isAbsolute6(rawCommonDir) ? rawCommonDir : resolve9(root, rawCommonDir));
  const listResult = await deps.runGit(root, [
    "worktree",
    "list",
    "--porcelain"
  ]);
  if (listResult.code !== 0) {
    throw new CliSourceError({
      code: "source_invalid",
      message: `Unable to enumerate Git worktrees for ${root}.`,
      cause: listResult.stderr
    });
  }
  const parsed = parseGitWorktreeList(listResult.stdout);
  if (parsed.length === 0) {
    throw new CliSourceError({
      code: "source_invalid",
      message: `Git reported no worktrees for ${root}.`
    });
  }
  const worktrees = await Promise.all(parsed.map(async (record2) => ({
    ...record2,
    path: existsSync5(record2.path) ? await canonicalExistingPath(record2.path) : resolve9(record2.path)
  })));
  const mainRoot = worktrees[0]?.path;
  if (!mainRoot) {
    throw new CliSourceError({
      code: "source_invalid",
      message: `Unable to identify the main worktree for ${root}.`
    });
  }
  return { root, mainRoot, commonDir, worktrees };
}
async function tryResolveDevelopmentCheckout(path, deps) {
  try {
    return await resolveDevelopmentCheckout(path, deps);
  } catch {
    return;
  }
}
async function inspectWorktreeCandidate(record2, kind2, mainRoot, runtimeRoot, deps) {
  const path = record2.path;
  const active = sameSourcePath(path, runtimeRoot);
  const bundlePresent = existsSync5(join18(path, committedCliBundlePath));
  const packageValid = isCthuToolPackage(path);
  const exists = existsSync5(path);
  const available = exists && packageValid && bundlePresent && !record2.prunable;
  let dirty;
  if (exists && packageValid) {
    const status = await deps.runGit(path, [
      "status",
      "--porcelain",
      "--untracked-files=normal"
    ]);
    if (status.code === 0)
      dirty = status.stdout.trim().length > 0;
  }
  return {
    id: kind2 === "main" ? "local" : createWorktreeSourceId(path),
    kind: kind2,
    mode: "local",
    path,
    active,
    available,
    bundlePresent,
    branch: record2.branch,
    commit: record2.head,
    detached: record2.detached,
    dirty,
    locked: record2.locked,
    prunable: record2.prunable,
    reason: available ? undefined : sourceUnavailableReason({
      exists,
      packageValid,
      bundlePresent,
      prunable: record2.prunable,
      mainRoot
    })
  };
}
async function inspectManagedCandidate(path, runtimeRoot, deps) {
  const active = sameSourcePath(path, runtimeRoot);
  const bundlePresent = existsSync5(join18(path, committedCliBundlePath));
  if (!existsSync5(path)) {
    return unavailableCandidate({
      id: "remote",
      kind: "managed",
      path,
      active,
      reason: "The managed source checkout does not exist.",
      managedState: "absent"
    });
  }
  const checkout = await tryResolveDevelopmentCheckout(path, deps);
  if (!checkout) {
    return unavailableCandidate({
      id: "remote",
      kind: "managed",
      path,
      active,
      bundlePresent,
      reason: "The managed source path is not a valid CthuTool Git checkout.",
      managedState: "invalid"
    });
  }
  const record2 = checkout.worktrees.find((item) => sameSourcePath(item.path, checkout.root));
  let dirty;
  const status = await deps.runGit(path, [
    "status",
    "--porcelain",
    "--untracked-files=normal"
  ]);
  if (status.code === 0)
    dirty = status.stdout.trim().length > 0;
  return {
    id: "remote",
    kind: "managed",
    mode: "remote",
    path,
    active,
    available: bundlePresent,
    bundlePresent,
    branch: record2?.branch,
    commit: record2?.head,
    detached: record2?.detached,
    dirty,
    locked: record2?.locked,
    prunable: record2?.prunable,
    [cliManagedSourceState]: bundlePresent ? "ready" : "invalid",
    reason: bundlePresent ? undefined : `Missing committed CLI bundle: ${join18(path, committedCliBundlePath)}`
  };
}
async function inspectFallbackRuntimeCandidate(path, deps) {
  const bundlePresent = existsSync5(join18(path, committedCliBundlePath));
  const status = await deps.runGit(path, [
    "status",
    "--porcelain",
    "--untracked-files=normal"
  ]);
  return {
    id: "local",
    kind: "main",
    mode: "local",
    path,
    active: true,
    available: isCthuToolPackage(path) && bundlePresent,
    bundlePresent,
    dirty: status.code === 0 ? status.stdout.trim().length > 0 : undefined,
    reason: bundlePresent ? "The running source is not part of a discoverable Git worktree topology." : `Missing committed CLI bundle: ${join18(path, committedCliBundlePath)}`
  };
}
function unavailableCandidate(input) {
  return {
    id: input.id,
    kind: input.kind,
    mode: input.kind === "managed" ? "remote" : "local",
    path: input.path,
    active: input.active,
    available: false,
    bundlePresent: input.bundlePresent ?? false,
    reason: input.reason,
    [cliManagedSourceState]: input.managedState
  };
}
function getCliManagedSourceState(candidate) {
  if (candidate.kind !== "managed")
    return;
  return candidate[cliManagedSourceState] ?? (candidate.available ? "ready" : "invalid");
}
function sourceUnavailableReason(input) {
  if (!input.exists || input.prunable)
    return "The worktree path is unavailable.";
  if (!input.packageValid)
    return `The worktree does not contain the expected CthuTool root package from ${input.mainRoot}.`;
  if (!input.bundlePresent)
    return `Missing committed CLI bundle: ${committedCliBundlePath}`;
  return "The source is unavailable.";
}
function requiredCandidate(candidate, selector) {
  if (candidate)
    return candidate;
  throw new CliSourceError({
    code: "source_unavailable",
    message: `Source selector is unavailable: ${selector}`,
    hint: "Run `chc config get chc.source` or select a development checkout with `chc config set chc.source <path>`."
  });
}
function assertAvailableSource(candidate) {
  if (candidate.available)
    return;
  const hint = candidate.kind === "managed" ? "Repair or move the existing managed path, then retry; use `chc update` only for a valid checkout." : "Refresh apps/cli/dist/index.js or select another checkout.";
  throw new CliSourceError({
    code: "source_unavailable",
    message: `Source is unavailable: ${candidate.path}`,
    cause: candidate.reason,
    hint
  });
}
async function rememberDevelopmentSource(candidate, deps) {
  if (candidate.kind === "managed")
    return;
  await registerCliSource(candidate.path, deps);
}
async function assertGlobalTarget(target, deps) {
  const installed = await deps.resolveGlobalPackageTarget();
  if (installed && sameSourcePath(installed, target))
    return;
  throw new CliSourceError({
    code: "source_switch_failed",
    message: "The global cthutool package did not resolve to the selected source.",
    cause: `Expected ${target}; found ${installed ?? "unavailable"}.`,
    hint: remoteInstallerRecoveryHint()
  });
}
async function withSourceSwitchLock(deps, run) {
  const lockPath = getCliSourceSwitchLockPath(deps.home());
  await mkdir9(dirname15(lockPath), { mode: 448, recursive: true });
  const deadline = deps.now() + sourceSwitchWaitMs;
  while (true) {
    try {
      await mkdir9(lockPath, { mode: 448 });
      break;
    } catch (error) {
      if (!isNodeError(error, "EEXIST"))
        throw error;
      if (deps.now() >= deadline) {
        throw new CliSourceError({
          code: "source_busy",
          message: "Another chc source switch is in progress.",
          hint: `Wait for it to finish, then retry. Lock: ${lockPath}`
        });
      }
      await deps.sleep(sourceSwitchPollMs);
    }
  }
  try {
    return await run();
  } finally {
    await rm4(lockPath, { force: true, recursive: true });
  }
}
async function readSourceRegistry(home) {
  const path = getCliSourceRegistryPath(home);
  if (!existsSync5(path))
    return {};
  try {
    const value = JSON.parse(await readFile17(path, "utf8"));
    if (value.version !== sourceRegistryVersion || typeof value.mainRoot !== "string" || !isAbsolute6(value.mainRoot) || typeof value.commonDir !== "string" || !isAbsolute6(value.commonDir)) {
      throw new Error("unsupported or invalid registry fields");
    }
    return {
      registry: {
        version: sourceRegistryVersion,
        mainRoot: value.mainRoot,
        commonDir: value.commonDir
      }
    };
  } catch (error) {
    return {
      warning: `Unable to read ${path}: ${error instanceof Error ? error.message : String(error)}`
    };
  }
}
async function writeSourceRegistry(registry, home) {
  const path = getCliSourceRegistryPath(home);
  const temporary = `${path}.${process.pid}.${randomUUID4()}.tmp`;
  await mkdir9(dirname15(path), { mode: 448, recursive: true });
  try {
    await writeFile7(temporary, `${JSON.stringify(registry, null, 2)}
`, {
      mode: 384
    });
    await rename4(temporary, path);
  } finally {
    await rm4(temporary, { force: true });
  }
}
function assertCthuToolPackage(path) {
  if (isCthuToolPackage(path))
    return;
  throw new CliSourceError({
    code: "source_invalid",
    message: `The selected checkout is not a CthuTool root package: ${path}`
  });
}
function isCthuToolPackage(path) {
  try {
    const pkg = JSON.parse(readFileSync3(join18(path, "package.json"), "utf8"));
    return pkg.name === "cthutool";
  } catch {
    return false;
  }
}
async function canonicalExistingPath(path) {
  return realpath5(resolve9(path));
}
async function canonicalPath(path) {
  return existsSync5(path) ? canonicalExistingPath(path) : resolve9(path);
}
function deduplicateCandidates(candidates) {
  const seen = new Set;
  return candidates.filter((candidate) => {
    const key2 = `${candidate.kind}:${candidate.path}`;
    if (seen.has(key2))
      return false;
    seen.add(key2);
    return true;
  });
}
function isNodeError(error, code) {
  return error instanceof Error && "code" in error && error.code === code;
}
function toSwitchError(error, message2) {
  if (error instanceof CliSourceError)
    return error;
  return new CliSourceError({
    code: "source_switch_failed",
    message: message2,
    cause: error instanceof Error ? error.message : String(error),
    hint: remoteInstallerRecoveryHint()
  });
}
function boundedCommandDetail(value) {
  const normalized = value.replaceAll(/\s+/g, " ").trim();
  return normalized.length <= maxCommandDetailLength ? normalized : `${normalized.slice(0, maxCommandDetailLength - 1)}…`;
}
function remoteInstallerRecoveryHint() {
  return "Use the public Bash or PowerShell remote installer to restore chc if the global command is unavailable.";
}
function runProcess(command, args) {
  return new Promise((resolvePromise, reject) => {
    const invocation = resolveNodeCommand(command, args);
    const child = spawn3(invocation.command, invocation.args, {
      stdio: ["ignore", "pipe", "pipe"]
    });
    let stdout3 = "";
    let stderr = "";
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      stdout3 += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("error", reject);
    child.on("close", (code) => {
      resolvePromise({ code: code ?? 1, stdout: stdout3, stderr });
    });
  });
}

// src/infra/dotfiles/notion-http.ts
class NotionError extends Error {
  code;
  status;
  constructor(code, message2, status) {
    super(message2);
    this.code = code;
    this.status = status;
  }
}
var secrets = new Set;
function rememberSecret(value) {
  if (value)
    secrets.add(value);
  return value;
}
function redactSecrets(value) {
  let s2 = value;
  for (const token of secrets)
    s2 = s2.split(token).join("[REDACTED]");
  return s2.replace(/Bearer\s+[^\s"',}]+/gi, "Bearer [REDACTED]");
}

class NotionClient {
  token;
  config;
  requestFetch;
  sleep;
  now;
  constructor(token, config, requestFetch = fetch, sleep = (ms) => new Promise((r4) => setTimeout(r4, ms)), now = Date.now) {
    this.token = token;
    this.config = config;
    this.requestFetch = requestFetch;
    this.sleep = sleep;
    this.now = now;
    rememberSecret(token);
  }
  async request(path, body) {
    const start = this.now();
    const budget = 30000;
    for (let attempt = 0;; attempt++) {
      let response;
      try {
        response = await this.requestFetch(`https://api.notion.com/v1/${path}`, {
          method: body === undefined ? "GET" : "POST",
          headers: {
            Authorization: `Bearer ${this.token}`,
            "Notion-Version": this.config.apiVersion,
            "Content-Type": "application/json"
          },
          body: body === undefined ? undefined : JSON.stringify(body),
          signal: AbortSignal.timeout(Math.max(1, budget - (this.now() - start)))
        });
      } catch {
        throw new NotionError("notion_transport", "Notion request timed out or could not connect.");
      }
      if (response.ok) {
        try {
          return await response.json();
        } catch {
          throw new NotionError("notion_response", "Invalid Notion JSON response");
        }
      }
      if ([429, 500, 502, 503, 504, 529].includes(response.status) && attempt < 3) {
        const header = response.headers.get("retry-after");
        const seconds = header === null ? Math.min(2 ** attempt, 8) : Number(header);
        const delay2 = Number.isFinite(seconds) ? Math.max(0, seconds * 1000) : Math.max(0, Date.parse(header ?? "") - this.now());
        if (!Number.isFinite(delay2) || this.now() - start + delay2 >= budget)
          throw new NotionError("notion_rate_limited", "Notion requested a wait beyond this request budget; retry later.", response.status);
        await response.body?.cancel();
        await this.sleep(delay2);
        continue;
      }
      const code = response.status === 401 ? "notion_auth_required" : response.status === 403 || response.status === 404 ? "notion_permission" : response.status === 429 || response.status >= 500 ? "notion_rate_limited" : "notion_response";
      throw new NotionError(code, `Notion HTTP ${response.status} reading ${path.split("?")[0]}. ${code === "notion_permission" ? "Grant the integration read access to every configured data source." : code === "notion_auth_required" ? "Update NOTION_TOKEN in your environment and run the command again." : "Retry after checking API availability."}`, response.status);
    }
  }
  async verify() {
    await this.request("users/me");
    for (const id of Object.values(this.config.sources))
      await this.metadata(id);
  }
  metadata(id) {
    return this.request(`data_sources/${id}`);
  }
  async pages(id) {
    const pages = [];
    let cursor3;
    const cursors = new Set;
    do {
      const page = await this.request(`data_sources/${id}/query`, {
        page_size: 100,
        ...cursor3 ? { start_cursor: cursor3 } : {}
      });
      if (!Array.isArray(page.results))
        throw new NotionError("notion_response", "Invalid query results");
      pages.push(...page.results);
      cursor3 = page.has_more ? page.next_cursor : undefined;
      if (page.has_more && (!cursor3 || cursors.has(cursor3)))
        throw new NotionError("notion_response", "Invalid/repeated query cursor");
      if (cursor3)
        cursors.add(cursor3);
    } while (cursor3);
    for (const page of pages)
      for (const p2 of Object.values(page.properties))
        if (p2.type === "relation" && p2.has_more) {
          if (!/^[A-Za-z0-9%._~!$&'()*+,;=:@+-]+$/.test(p2.id) || p2.id === "." || p2.id === "..")
            throw new NotionError("notion_response", "Invalid relation property ID");
          const ids = [];
          let next;
          const seen = new Set;
          do {
            const q2 = new URLSearchParams({
              page_size: "100",
              ...next ? { start_cursor: next } : {}
            });
            const result = await this.request(`pages/${page.id}/properties/${p2.id}?${q2}`);
            ids.push(...result.results.map((r4) => r4.relation));
            next = result.has_more ? result.next_cursor : undefined;
            if (result.has_more && (!next || seen.has(next)))
              throw new NotionError("notion_response", "Invalid/repeated relation cursor");
            if (next)
              seen.add(next);
          } while (next);
          p2.relation = ids;
          p2.has_more = false;
        }
    return pages;
  }
}

// src/domain/dotfiles/auth.ts
var notionTokenEnv = "NOTION_TOKEN";
function requireNotionToken(system) {
  const token = (system.environment ?? process.env)[notionTokenEnv]?.trim();
  if (!token)
    throw new NotionError("notion_auth_required", "Notion Token missing. Set NOTION_TOKEN in your environment and run the command again.");
  return rememberSecret(token);
}
async function verifyNotionAccess(system, source, token) {
  const client = new NotionClient(token, await readSources(source), system.fetch);
  await client.verify();
  return client;
}

// src/domain/chc-config.ts
var cliSourceKey = "chc.source";
var notionTokenKey = "notion.token";
var completionShells = {
  "completion.powershell": "powershell",
  "completion.zsh": "zsh"
};
var completionKeys = Object.keys(completionShells);
var configHints = {
  [cliSourceKey]: `chc config set ${cliSourceKey} <selector>`,
  "completion.powershell": "chc config set completion.powershell <true|false>",
  "completion.zsh": "chc config set completion.zsh <true|false>",
  "dotfiles.source": "chc config set dotfiles.source <checkout>",
  "dotfiles.host": "chc config set dotfiles.host <id>",
  [notionTokenKey]: `Set ${notionTokenEnv} in your environment`,
  [ankiLocalUrlKey]: `chc config set ${ankiLocalUrlKey} <url>`,
  [ankiUrlKey]: ankiUrlSetup,
  [obsidianUrlKey]: `chc config set ${obsidianUrlKey} <url>`,
  [obsidianApiKey]: `chc config set ${obsidianApiKey}`
};
var configKeys = Object.keys(configHints);
var settableConfigKeys = configKeys.filter((key2) => key2 !== notionTokenKey);
var configLabels = {
  [cliSourceKey]: "CHC source",
  "completion.powershell": "PowerShell completion",
  "completion.zsh": "zsh completion",
  "dotfiles.source": "CthuTool checkout",
  "dotfiles.host": "Published host",
  [notionTokenKey]: "Notion API token",
  [ankiLocalUrlKey]: "Local Anki URL",
  [ankiUrlKey]: "Remote Anki MCP URL",
  [obsidianUrlKey]: "Local Obsidian MCP URL",
  [obsidianApiKey]: "Obsidian Local REST API key"
};
var unavailable = (issue) => ({
  source: "Unavailable",
  value: null,
  issue
});
function saved(value, location) {
  return {
    source: value === undefined ? "Unset" : "Saved",
    value: value ?? null,
    location
  };
}
async function readChcConfig(keys) {
  const home = homedir7();
  const providers = [
    {
      keys: [cliSourceKey],
      async read() {
        const inventory = await discoverCliSources();
        const status = await getCliInstallationStatus({
          installDir: inventory.active.path
        }).catch(() => {
          return;
        });
        const installationStatus = status && {
          ...status,
          repo: redactSelfUpdateText(status.repo)
        };
        return {
          [cliSourceKey]: {
            value: inventory.active.id,
            source: "System",
            location: inventory.active.path,
            sourceInventory: inventory,
            installationStatus
          }
        };
      }
    },
    ...completionKeys.map((key2) => ({
      keys: [key2],
      async read() {
        const profile = await readCompletionProfile(completionShells[key2]);
        return {
          [key2]: {
            value: profile.enabled,
            source: "System",
            location: profile.path
          }
        };
      }
    })),
    {
      keys: ["dotfiles.source", "dotfiles.host"],
      async read() {
        const binding = await readBinding(createDotfilesSystem(home));
        return {
          "dotfiles.source": binding.source ? saved(binding.source, binding.configFile) : { value: installedSource(), source: "Default" },
          "dotfiles.host": saved(binding.host, binding.configFile)
        };
      }
    },
    {
      keys: [notionTokenKey],
      read() {
        const configured = Boolean(process.env[notionTokenEnv]?.trim());
        return {
          [notionTokenKey]: {
            value: configured ? "Configured" : null,
            source: configured ? "Environment" : "Unset",
            location: notionTokenEnv,
            readOnly: true
          }
        };
      }
    },
    {
      keys: [ankiLocalUrlKey],
      async read() {
        const url2 = await readAnkiLocalUrl(home);
        return {
          [ankiLocalUrlKey]: url2 ? saved(url2, chcConfigPath(home)) : { source: "Default", value: defaultAnkiLocalUrl }
        };
      }
    },
    {
      keys: [ankiUrlKey],
      async read() {
        const url2 = await readAnkiUrl(home);
        return {
          [ankiUrlKey]: url2 ? saved(url2, chcConfigPath(home)) : { source: "Default", value: defaultAnkiRemoteUrl }
        };
      }
    },
    {
      keys: [obsidianUrlKey, obsidianApiKey],
      async read() {
        const location = chcConfigPath(home);
        const settings2 = obsidianLocalSettings(await readConfig(location));
        const credential = keys.includes(obsidianApiKey) ? await readObsidianCredential(home, settings2, true).then((configured) => saved(configured ? "Configured" : undefined)).catch(() => unavailable("Could not access the system credential store")) : saved(undefined);
        return {
          [obsidianUrlKey]: settings2.configuredUrl ? saved(settings2.url, location) : { source: "Default", value: settings2.url },
          [obsidianApiKey]: credential
        };
      }
    }
  ];
  const chunks = await Promise.all(providers.map(async (provider) => {
    const selected = provider.keys.filter((key2) => keys.includes(key2));
    if (!selected.length)
      return [];
    try {
      const states = await provider.read();
      return selected.map((key2) => ({
        key: key2,
        configure: configHints[key2],
        ...states[key2] ?? saved(undefined)
      }));
    } catch {
      return selected.map((key2) => ({
        key: key2,
        configure: configHints[key2],
        ...unavailable("Could not read this setting")
      }));
    }
  }));
  return chunks.flat();
}

// src/domain/dotfiles/configuration.ts
import { constants as constants3 } from "node:fs";
import {
  copyFile,
  lstat as lstat4,
  mkdir as mkdir11,
  readFile as readFile18,
  readlink,
  realpath as realpath6,
  rename as rename6,
  rm as rm6
} from "node:fs/promises";
import {
  dirname as dirname17,
  extname,
  isAbsolute as isAbsolute7,
  join as join20,
  relative as relative5,
  resolve as resolve11,
  sep as sep5
} from "node:path";

// src/infra/dotfiles/private-store.ts
import { randomUUID as randomUUID5 } from "node:crypto";
import { chmod as chmod2, lstat as lstat3, mkdir as mkdir10, open, rename as rename5, rm as rm5 } from "node:fs/promises";
import { dirname as dirname16, join as join19, relative as relative4, resolve as resolve10, sep as sep4 } from "node:path";
async function assertNoLinks(path, root) {
  const rel = relative4(resolve10(root), resolve10(path));
  if (rel.startsWith(`..${sep4}`) || rel === "..")
    throw new Error("Private storage must remain under the user home");
  let current = resolve10(root);
  for (const part of ["", ...rel.split(sep4).filter(Boolean)]) {
    current = join19(current, part);
    try {
      if ((await lstat3(current)).isSymbolicLink())
        throw new Error(`Refusing linked private storage: ${current}`);
    } catch (e2) {
      if (e2.code !== "ENOENT")
        throw e2;
    }
  }
}
async function protect(path, system, directory) {
  if (system.os !== "windows") {
    await chmod2(path, directory ? 448 : 384);
    return;
  }
  const kind2 = directory ? "Directory" : "File";
  const inheritance = directory ? "ContainerInherit,ObjectInherit" : "None";
  const script = [
    "$ErrorActionPreference='Stop'",
    "$p=$env:CTHU_PRIVATE_PATH",
    "$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User",
    "$sections=[Security.AccessControl.AccessControlSections]'Access,Owner'",
    `$acl=[IO.${kind2}]::GetAccessControl($p,$sections)`,
    "if($acl.GetOwner([Security.Principal.SecurityIdentifier]).Value -ne $sid.Value){$acl.SetOwner($sid)}",
    "$acl.SetAccessRuleProtection($true,$false)",
    "foreach($r in @($acl.GetAccessRules($true,$false,[Security.Principal.SecurityIdentifier]))){$acl.RemoveAccessRuleSpecific($r)}",
    `$rule=[Security.AccessControl.FileSystemAccessRule]::new($sid,'FullControl','${inheritance}','None','Allow')`,
    "$acl.AddAccessRule($rule)",
    `[IO.${kind2}]::SetAccessControl($p,$acl)`,
    `$saved=[IO.${kind2}]::GetAccessControl($p,$sections)`,
    "if($saved.GetOwner([Security.Principal.SecurityIdentifier]).Value -ne $sid.Value){throw 'Unexpected private storage owner'}",
    "foreach($r in $saved.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier])){if($r.IdentityReference.Value -ne $sid.Value){throw 'Unexpected ACL principal'}}",
    "if(-not $saved.AreAccessRulesProtected){throw 'ACL inheritance is enabled'}"
  ].join(";");
  await checkedRun(system, "powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], { env: { ...process.env, CTHU_PRIVATE_PATH: path } });
}
async function privateDirectory(path, system) {
  await assertNoLinks(path, system.home);
  await mkdir10(path, { recursive: true, mode: 448 });
  let current = path;
  while (current !== system.home && relative4(system.home, current) !== "..") {
    await protect(current, system, true);
    if (current === join19(system.home, ".cthutool"))
      break;
    current = dirname16(current);
  }
}
async function privateWrite(path, value, system, replace = rename5) {
  await privateDirectory(dirname16(path), system);
  await assertNoLinks(path, system.home);
  const temp = `${path}.tmp-${randomUUID5()}`;
  try {
    const handle = await open(temp, "wx", 384);
    try {
      await protect(temp, system, false);
      await handle.writeFile(value);
      await handle.sync();
    } finally {
      await handle.close();
    }
    await replace(temp, path);
  } finally {
    await rm5(temp, { force: true });
  }
}

// src/domain/dotfiles/configuration.ts
function chezmoi(system, source, host, args, options) {
  return checkedRun(system, "chezmoi", [
    "--source",
    source,
    "--destination",
    system.home,
    "--override-data",
    JSON.stringify({ local: { host } }),
    "--force=false",
    "--interactive=false",
    "--no-pager",
    ...!options?.terminal ? ["--no-tty"] : [],
    ...args
  ], options);
}
async function managedTargets(system, source, host) {
  return (await chezmoi(system, source, host, [
    "managed",
    "--include",
    "files,symlinks",
    "--path-style",
    "absolute",
    "--nul-path-separator"
  ])).split("\x00").filter(Boolean);
}
async function saveBinding(system, input) {
  const old = await readBinding(system);
  let host = input.host ?? (old.host && input.catalog.hosts[old.host] ? old.host : undefined);
  if (!host && input.interactive && input.interaction)
    host = await input.interaction.selectHost(Object.keys(input.catalog.hosts).filter((id) => {
      try {
        assertCompatibleHost(input.catalog, id, system);
        return true;
      } catch {
        return false;
      }
    }));
  if (!host)
    throw new Error("Missing host. Run chc dotfiles init --host <published-id>.");
  assertCompatibleHost(input.catalog, host, system);
  const source = await realpath6(input.source);
  const configFile = old.configFile || (await checkedRun(system, "chezmoi", [
    "execute-template",
    "{{ .chezmoi.configFile }}"
  ])).trim();
  const current = await readOptional(configFile);
  if (old.source && resolve11(old.source) !== source && (current !== undefined || await directoryExists(old.source))) {
    if (!input.migrateFrom || await realpath6(input.migrateFrom) !== await realpath6(old.source))
      throw new Error(`Existing chezmoi source ${old.source}. Supply --migrate-from with the exact previous source path to change it.`);
  }
  const format = extname(configFile).toLowerCase();
  const config = current ? format === ".json" ? JSON.parse(current) : format === ".yaml" || format === ".yml" ? $parse(current) : parse(current) : {};
  const next = {
    ...config,
    sourceDir: source,
    data: { ...config.data, local: { host } }
  };
  const encoded = format === ".json" ? `${JSON.stringify(next, null, 2)}
` : format === ".yaml" || format === ".yml" ? $stringify(next) : stringify(next);
  const backup = join20(stateRoot(system, source), "binding", `${Date.now()}-${digest(current ?? "").slice(0, 12)}.backup`);
  if (current !== undefined)
    await privateWrite(backup, current, system);
  const candidate = join20(stateRoot(system, source), "binding", `candidate${format || ".toml"}`);
  await privateWrite(candidate, encoded, system);
  try {
    const r4 = await system.run("chezmoi", [
      "--config",
      candidate,
      "dump-config",
      "--format",
      "json"
    ]);
    if (r4.code !== 0)
      throw new Error("New chezmoi configuration did not validate");
    await assertNoLinks(configFile, system.home);
    await mkdir11(dirname17(configFile), { recursive: true, mode: 448 });
    const temp = `${configFile}.chc-tmp`;
    await copyFile(candidate, temp, constants3.COPYFILE_EXCL);
    try {
      await rename6(temp, configFile);
    } finally {
      await rm6(temp, { force: true });
    }
  } finally {
    await rm6(candidate, { force: true });
  }
  return {
    source,
    host,
    configFile,
    legacyHint: old.host && old.host !== host ? old.host : process.env.DOTFILES_HOST || undefined,
    previousConfigBackup: current === undefined ? undefined : backup
  };
}
async function directoryExists(path) {
  try {
    return (await lstat4(path)).isDirectory();
  } catch {
    return false;
  }
}
var stateRoot = (s2, source) => join20(s2.home, ".cthutool/state/dotfiles", digest(source).slice(0, 24));
function validateTarget(path, s2) {
  const target = resolve11(path.replace(/^~(?=\/|\\|$)/, s2.home));
  const rel = relative5(s2.home, target);
  if (!rel || rel === ".." || rel.startsWith(`..${sep5}`) || isAbsolute7(rel))
    throw new Error("Select explicit files under home; do not import the home directory");
  const normalized = rel.replaceAll("\\", "/").toLowerCase();
  if (normalized.startsWith(".ssh/") || /(^|\/)(\.cthutool|\.aws|\.gnupg|\.kube|\.git|\.gitconfig|\.netrc|\.npmrc|\.env(?:\..*)?|credentials?|secrets?|id_[^/]+)(\/|$)/.test(normalized) || /\.(pem|key|p12|pfx)$/.test(normalized))
    throw new Error(`Sensitive configuration is excluded: ${rel}`);
  return target;
}
async function fileState(path) {
  try {
    const info = await lstat4(path);
    if (info.isSymbolicLink())
      return { text: await readlink(path), mode: info.mode, link: true };
    if (!info.isFile())
      throw new Error(`Only explicit regular files or links can be reviewed: ${path}`);
    return { text: await readFile18(path, "utf8"), mode: info.mode, link: false };
  } catch (e2) {
    if (e2.code === "ENOENT")
      return { text: undefined, mode: 0, link: false };
    throw e2;
  }
}
async function backupTarget(target, source, s2) {
  const state = await fileState(target);
  if (state.text === undefined)
    return;
  const path = join20(stateRoot(s2, source), "backups", `${Date.now()}-${digest(target).slice(0, 16)}.json`);
  await privateWrite(path, JSON.stringify({ target, ...state }), s2);
  return path;
}
async function adoptFiles(s2, source, host, paths, interactive) {
  if (!paths.length)
    throw new Error("Usage: chc dotfiles config add <home-path...>");
  const targets = [...new Set(paths.map((p2) => validateTarget(p2, s2)))];
  const managed = new Set(await managedTargets(s2, source, host));
  const operations = [];
  for (const target of targets) {
    await assertNoLinks(dirname17(target), s2.home);
    const local = await fileState(target);
    if (local.text === undefined)
      throw new Error(`Adoption target does not exist: ${target}`);
    if (local.link)
      throw new Error(`Select a regular home file: ${target}`);
    let template = false;
    if (managed.has(target)) {
      const path = (await chezmoi(s2, source, host, ["source-path", "--", target])).trim();
      const root = await realpath6(join20(source, "dotfiles/home"));
      await assertNoLinks(path, root);
      template = path.endsWith(".tmpl");
    }
    if (template && !interactive)
      throw new Error(`Template reconciliation requires an interactive terminal: ${target}. Run config add without --json or --no-interactive to open the configured chezmoi merge tool.`);
    operations.push({ target, command: template ? "merge" : "add" });
  }
  const config = JSON.parse(await chezmoi(s2, source, host, ["dump-config", "--format", "json"]));
  if (config.git?.autoadd || config.git?.autocommit || config.git?.autopush)
    throw new Error("Disable chezmoi git.autoAdd, git.autoCommit and git.autoPush before config add; source changes must remain available for Git review.");
  const backups = await Promise.all(targets.map((target) => backupTarget(target, source, s2)));
  for (const operation of operations) {
    await chezmoi(s2, source, host, [
      operation.command,
      ...operation.command === "add" ? ["--recursive=false", "--secrets=error"] : [],
      "--",
      operation.target
    ], { terminal: operation.command === "merge" });
  }
  return {
    reviewed: targets,
    source,
    operations,
    backups,
    notice: "chezmoi updated source files. Review dotfiles/home with Git, then run config diff/apply. No configuration was applied by chc."
  };
}
async function applyConfiguration(s2, source, host, interactive = false) {
  const args = ["--less-interactive", "--include", "files,symlinks,dirs"];
  if (!interactive) {
    try {
      await chezmoi(s2, source, host, [
        "--error-on-conflict",
        "apply",
        "--dry-run",
        ...args
      ]);
    } catch (error) {
      throw new Error(`chezmoi preflight failed; no home files applied. Resolve local differences with config add or run config apply in a terminal for native diff/overwrite/skip prompts. ${error instanceof Error ? error.message : ""}`);
    }
  }
  const targets = await managedTargets(s2, source, host);
  for (const target of targets) {
    await assertNoLinks(dirname17(target), s2.home);
    await backupTarget(target, source, s2);
  }
  await chezmoi(s2, source, host, [`--error-on-conflict=${!interactive}`, "apply", ...args], { terminal: interactive });
  return {
    completed: true,
    interactive,
    source,
    host,
    next: "Runtime versions remain explicit: mise install"
  };
}

// src/runtime/config-prompt-input.ts
import { PassThrough } from "node:stream";
var activeInput;
function configPromptInput() {
  return activeInput;
}
async function withConfigPromptInput(run, terminal = process.stdin) {
  if (process.platform !== "win32" || !terminal.isTTY || activeInput)
    return run();
  const input = new PassThrough;
  const wasRaw = terminal.isRaw === true;
  const wasFlowing = terminal.readableFlowing === true;
  activeInput = input;
  const restore = () => {
    if (activeInput !== input)
      return;
    activeInput = undefined;
    terminal.off("data", forward);
    terminal.setRawMode(wasRaw);
    if (!wasFlowing)
      terminal.pause();
    input.destroy();
  };
  const forward = (chunk) => {
    if (input.listenerCount("keypress") > 0) {
      input.write(chunk);
    } else if (chunk.includes("\x03")) {
      restore();
      process.kill(process.pid, "SIGINT");
    }
  };
  try {
    terminal.setRawMode(true);
    terminal.on("data", forward);
    terminal.resume();
    return await run();
  } finally {
    restore();
  }
}

// src/command/config-menu.command.ts
var import_picocolors2 = __toESM(require_picocolors(), 1);
var interaction = {
  async choose(message2, options, escapeAction = "back") {
    const answer = await select({
      message: `${message2} (${escapeAction === "exit" ? "Esc to exit" : "Esc to go back"})`,
      input: configPromptInput(),
      options
    });
    return isCancel(answer) ? undefined : answer;
  },
  show: (message2) => process.stdout.write(`${message2}
`)
};
var requiredSettings = [
  "dotfiles.host",
  notionTokenKey,
  obsidianApiKey
];
async function runConfigMenu(execute2, ui = interaction, readSettings = readChcConfig) {
  async function editSetting(key2) {
    while (true) {
      const action = await ui.choose(configLabels[key2], [
        { value: "set", label: "Change value" },
        {
          value: "unset",
          label: "Clear saved value",
          hint: "Use the default if available"
        }
      ]);
      if (action === "unset") {
        await execute2(["unset", key2]);
      } else if (action === "set") {
        await execute2(["set", key2]);
      } else {
        return;
      }
    }
  }
  async function anki() {
    while (true) {
      const key2 = await ui.choose("Anki", [
        { value: ankiLocalUrlKey, label: configLabels[ankiLocalUrlKey] },
        { value: ankiUrlKey, label: configLabels[ankiUrlKey] }
      ]);
      if (!key2)
        return;
      await editSetting(key2);
    }
  }
  async function obsidian() {
    while (true) {
      const action = await ui.choose("Obsidian", [
        { value: obsidianUrlKey, label: configLabels[obsidianUrlKey] },
        {
          value: obsidianApiKey,
          label: "Set API key",
          hint: "Enter or replace the API key securely"
        }
      ]);
      if (!action)
        return;
      if (action === obsidianApiKey)
        await execute2(["set", obsidianApiKey]);
      else
        await editSetting(action);
    }
  }
  async function dotfiles() {
    while (true) {
      const [token] = await readSettings([notionTokenKey]);
      const tokenStatus = token.source === "Environment" ? import_picocolors2.default.green("configured") : token.source === "Unavailable" ? import_picocolors2.default.yellow("unavailable") : import_picocolors2.default.yellow("not set");
      const choice = await ui.choose(`Dotfiles · Notion token ${tokenStatus} (read-only)`, [
        { value: "dotfiles.source", label: "Change checkout" },
        { value: "dotfiles.host", label: "Choose published host" }
      ]);
      if (!choice)
        return;
      await execute2(["set", choice]);
    }
  }
  async function source() {
    while (true) {
      const key2 = await ui.choose("CHC source", [
        { value: cliSourceKey, label: "Active checkout" }
      ]);
      if (!key2)
        return false;
      if (await execute2(["set", cliSourceKey])) {
        ui.show("Source operation complete. Open chc config again from the active CLI.");
        return true;
      }
    }
  }
  async function completion() {
    while (true) {
      const key2 = await ui.choose("Shell completion", [
        ...completionKeys.map((key3) => ({
          value: key3,
          label: configLabels[key3]
        }))
      ]);
      if (!key2)
        return;
      await execute2(["set", key2]);
    }
  }
  while (true) {
    const required = await readSettings(requiredSettings);
    const missing = required.filter(({ source: source2 }) => source2 === "Unset").length;
    const unavailable2 = required.filter(({ source: source2 }) => source2 === "Unavailable").length;
    const notice = [
      missing ? `${missing} required ${missing === 1 ? "setting" : "settings"} missing` : undefined,
      unavailable2 ? `${unavailable2} unavailable` : undefined
    ].filter(Boolean).join(" · ");
    const settingLabel = (category, ...settings2) => {
      const labels = [category];
      for (const [key2, name] of settings2) {
        const source2 = required.find((entry) => entry.key === key2)?.source;
        if (source2 === "Unset")
          labels.push(import_picocolors2.default.yellow(`${name} not set`));
        if (source2 === "Unavailable")
          labels.push(import_picocolors2.default.yellow(`${name} unavailable`));
      }
      return labels.join(" · ");
    };
    const choice = await ui.choose(notice ? `CHC Configuration · ${import_picocolors2.default.yellow(notice)}` : "CHC Configuration", [
      {
        value: "source",
        label: "CHC source",
        hint: "Choose the checkout used by CHC"
      },
      {
        value: "completion",
        label: "Shell completion",
        hint: "PowerShell and zsh"
      },
      {
        value: "dotfiles",
        label: settingLabel("Dotfiles", ["dotfiles.host", "Host"], [notionTokenKey, "Notion token"])
      },
      { value: "anki", label: "Anki" },
      {
        value: "obsidian",
        label: settingLabel("Obsidian", [obsidianApiKey, "API key"])
      }
    ], "exit");
    try {
      if (choice === "anki")
        await anki();
      else if (choice === "obsidian")
        await obsidian();
      else if (choice === "dotfiles")
        await dotfiles();
      else if (choice === "completion")
        await completion();
      else if (choice === "source") {
        if (await source())
          return;
      } else
        return;
    } catch (error) {
      ui.show(terminalText(error instanceof Error ? error.message : String(error)));
    }
  }
}
function createConfigMenuCommand(resolveConfig) {
  return defineCommand({
    meta: {
      name: "menu",
      description: "Open the interactive configuration menu"
    },
    args: cliContractArgs,
    run: ({ args }) => runObservedCliCommand(args, { command: "config" }, async (scope) => {
      if (!scope.context.interactive || scope.context.json || scope.context.quiet || !process.stdout.isTTY) {
        const error = createCliError("invalid_option", "chc config requires an interactive terminal. Use chc config list to view settings or chc config --help for direct commands.");
        scope.fail(error);
        writeCommandError(scope.context, processOutput, error);
        process.exitCode = error.exitCode;
        return;
      }
      await withConfigPromptInput(() => runConfigMenu(async (rawArgs) => {
        process.exitCode = 0;
        try {
          await runCommand(resolveConfig(), { rawArgs });
          return process.exitCode === 0;
        } finally {
          process.exitCode = 0;
        }
      }));
    })
  });
}

// src/command/config-output.ts
var import_picocolors3 = __toESM(require_picocolors(), 1);
import { homedir as homedir8 } from "node:os";

// src/command/source-presentation.ts
import { isAbsolute as isAbsolute8, relative as relative6, resolve as resolve12, sep as sep6 } from "node:path";
function presentCliSourceCandidate(candidate, home) {
  const managedState = getCliManagedSourceState(candidate);
  const state = candidate.active ? "active" : managedState === "absent" ? "not installed" : candidate.available ? "ready" : "unavailable";
  return {
    selector: candidate.id,
    kind: candidate.kind,
    ref: candidate.branch ? `branch ${candidate.branch}` : candidate.detached ? "detached" : undefined,
    state,
    displayPath: abbreviateHomePath(candidate.path, home),
    hint: managedState === "absent" ? "Selecting remote will install and switch to it." : state === "unavailable" && candidate.kind === "managed" ? "Repair or move the existing managed path before selecting remote." : state === "unavailable" ? "Refresh apps/cli/dist/index.js or select another checkout." : undefined,
    actionable: candidate.available || managedState === "absent"
  };
}
function sourcePresentationDescription(presentation) {
  return [presentation.kind, presentation.ref, presentation.state].filter(Boolean).join(" · ");
}
function sourceChoiceLabel(candidate, home) {
  const presentation = presentCliSourceCandidate(candidate, home);
  return [
    `${presentation.selector} — ${sourcePresentationDescription(presentation)}`,
    presentation.hint
  ].filter(Boolean).join(" · ");
}
function actionableCliSourceCandidates(candidates, home) {
  return candidates.filter((candidate) => presentCliSourceCandidate(candidate, home).actionable);
}
function abbreviateHomePath(path, home) {
  const resolvedHome = resolve12(home);
  const resolvedPath = resolve12(path);
  const relativePath = relative6(resolvedHome, resolvedPath);
  if (relativePath === "")
    return "~";
  if (relativePath.startsWith(`..${sep6}`) || relativePath === "..")
    return path;
  if (isAbsolute8(relativePath))
    return path;
  return `~${sep6}${relativePath}`;
}

// src/command/config-output.ts
var groupTitles = {
  chc: "CHC",
  completion: "Shell completion",
  dotfiles: "Dotfiles",
  notion: "Notion",
  mcp: "MCP"
};
var indicators = {
  Saved: "●",
  Default: "○",
  System: "◆",
  Environment: "◆",
  Unset: "–",
  Unavailable: "!"
};
function valueLines(entry) {
  if (entry.value === null)
    return [entry.issue ?? "Not set"];
  if (typeof entry.value === "boolean")
    return [entry.value ? "Enabled" : "Disabled"];
  return [terminalText(entry.value)];
}
function groupEntries(entries) {
  const groups = new Map;
  for (const entry of entries) {
    const namespace = entry.key.split(".")[0];
    const group = groups.get(namespace);
    if (group)
      group.push(entry);
    else
      groups.set(namespace, [entry]);
  }
  return [...groups];
}
var plain2 = (value) => value;
function formatConfigTable(entries, options = {}) {
  const c5 = import_picocolors3.default.createColors(options.color ?? (process.stdout.isTTY === true && import_picocolors3.default.isColorSupported));
  const columns = options.columns ?? process.stdout.columns;
  const width = Math.max(16, Math.min(columns || 100, 112));
  const inner = width - 4;
  const keyWidth = Math.max("Setting".length, ...entries.map(({ key: key2 }) => key2.length));
  const sourceLabel = (source) => `${indicators[source]} ${source}`;
  const sourceWidth = Math.max("Source".length, ...entries.map(({ source }) => displayWidth(sourceLabel(source))));
  const valueWidth = inner - keyWidth - sourceWidth - 4;
  const wide = valueWidth >= 24;
  const tones = {
    Saved: c5.green,
    Default: c5.gray,
    System: c5.cyan,
    Environment: c5.cyan,
    Unset: c5.dim,
    Unavailable: c5.yellow
  };
  const cell = (value, size, style = plain2) => style(value) + " ".repeat(size - displayWidth(value));
  const frame = (content) => `${c5.dim("│")} ${content} ${c5.dim("│")}`;
  const fullRow = (value, style) => frame(cell(value, inner, style));
  const rail = (left, right) => c5.dim(left + "─".repeat(width - 2) + right);
  const wideRow = (key2, value, source, valueStyle, sourceStyle) => frame([
    cell(key2, keyWidth, c5.bold),
    cell(value, valueWidth, valueStyle),
    cell(source, sourceWidth, sourceStyle)
  ].join("  "));
  const unset = entries.filter(({ source }) => source === "Unset").length;
  const unavailable2 = entries.filter(({ source }) => source === "Unavailable").length;
  const summary = [
    `${entries.length} ${entries.length === 1 ? "setting" : "settings"}`,
    ...unset ? [`${unset} unset`] : [],
    ...unavailable2 ? [`${unavailable2} unavailable`] : []
  ].join("  ·  ");
  const lines = [
    ...wrapTerminalText("CHC configuration", width).map(c5.bold),
    ...wrapTerminalText(summary, width).map(c5.dim),
    "",
    rail("╭", "╮")
  ];
  if (wide) {
    lines.push(wideRow("Setting", "Effective value", "Source", c5.bold, c5.bold), rail("├", "┤"));
  }
  for (const [index, [group, settings2]] of groupEntries(entries).entries()) {
    if (index > 0)
      lines.push(rail("├", "┤"));
    lines.push(fullRow(groupTitles[group] ?? group, (text3) => c5.bold(c5.cyan(text3))));
    for (const [settingIndex, entry] of settings2.entries()) {
      const source = sourceLabel(entry.source);
      const sourceStyle = tones[entry.source];
      const valueStyle = entry.value === null || entry.source === "Default" ? sourceStyle : plain2;
      if (wide) {
        const values = valueLines(entry).flatMap((value) => wrapTerminalText(value, valueWidth));
        for (const [line, value] of values.entries()) {
          lines.push(wideRow(line === 0 ? entry.key : "", value, line === 0 ? source : "", valueStyle, sourceStyle));
        }
      } else {
        if (settingIndex > 0)
          lines.push(fullRow(""));
        lines.push(...wrapTerminalText(entry.key, inner).map((line) => fullRow(line, c5.bold)));
        for (const value of valueLines(entry)) {
          for (const line of wrapTerminalText(value, inner - 2))
            lines.push(fullRow(`  ${line}`, valueStyle));
        }
        for (const line of wrapTerminalText(`Source  ${source}`, inner - 2))
          lines.push(fullRow(`  ${line}`, sourceStyle));
      }
    }
  }
  lines.push(rail("╰", "╯"));
  const detail = options.detail ? entries[0] : undefined;
  if (detail?.location) {
    const location = terminalText(detail.location);
    lines.push("", c5.bold(detail.key === cliSourceKey ? "Checkout" : detail.key.startsWith("completion.") ? "Shell profile" : detail.readOnly ? "Environment variable (read-only)" : "Source file"));
    lines.push(...wrapTerminalText(location, width - 2).map((line) => `  ${line}`));
  }
  if (detail?.sourceInventory) {
    const { active, candidates, warnings } = detail.sourceInventory;
    const description2 = [
      active.branch,
      active.commit?.slice(0, 12),
      active.dirty === undefined ? undefined : active.dirty ? "dirty" : "clean",
      active.bundlePresent ? "bundle present" : "bundle missing"
    ].filter(Boolean).join(" · ");
    lines.push(...wrapTerminalText(terminalText(description2), width - 2).map((line) => `  ${line}`), "", c5.bold("Available sources"));
    for (const candidate of candidates) {
      const item = presentCliSourceCandidate(candidate, homedir8());
      const label = `${item.selector} · ${sourcePresentationDescription(item)}`;
      lines.push(...wrapTerminalText(terminalText(label), width - 2).map((line) => `  ${line}`));
      lines.push(...wrapTerminalText(terminalText(item.displayPath), width - 4).map((line) => `    ${line}`));
    }
    for (const warning of warnings)
      lines.push(...wrapTerminalText(terminalText(warning), width - 2).map((line) => c5.yellow(`  ${line}`)));
  }
  if (detail?.installationStatus) {
    const status = detail.installationStatus;
    lines.push("", c5.bold("Installation"));
    for (const value of [
      `Version  ${status.version}`,
      `Mode  ${status.mode} · ${status.sourceKind}`,
      `Repository  ${status.repo}`,
      `Bundle  ${status.bundlePath}`,
      [status.commitTime, status.commitMessage].filter(Boolean).join(" · ")
    ].filter(Boolean)) {
      lines.push(...wrapTerminalText(terminalText(value), width - 2).map((line) => `  ${line}`));
    }
  }
  const hints = new Set(entries.filter((entry) => entry.value === null || entry === detail && !entry.readOnly).map(({ configure }) => configure));
  if (hints.size) {
    lines.push("", c5.bold("Configure"));
    for (const hint of hints) {
      for (const [index, line] of wrapTerminalText(hint, width - 4).entries())
        lines.push(`${index === 0 ? c5.cyan("  › ") : "    "}${line}`);
    }
  }
  return lines.join(`
`);
}

// src/command/source.command.ts
var import_picocolors7 = __toESM(require_picocolors(), 1);

// src/command/self-update-output.ts
var import_picocolors4 = __toESM(require_picocolors(), 1);
var defaultDeps2 = {
  output: processOutput,
  isOutputTty: () => process.stdout.isTTY === true,
  createSpinner: spinner
};
var phaseLabels = {
  preflight: "Checking local update state",
  check_remote: "Checking the selected remote ref",
  clone: "Cloning the managed source checkout",
  fetch: "Fetching repository updates",
  checkout: "Checking out the selected ref",
  verify_bundle: "Verifying the committed CLI bundle",
  install_global: "Installing the global command"
};
function identity2(value) {
  return `${value.ref}@${value.shortCommit}`;
}
function createSelfUpdateRenderer(context, options, deps = defaultDeps2) {
  const human = !context.json && !context.quiet;
  const interactiveOutput = human && context.isTty && deps.isOutputTty();
  const colors2 = import_picocolors4.default.createColors(interactiveOutput);
  let activeSpinner;
  let activePhase;
  let headerWritten = false;
  const writeHeader = () => {
    if (!human || headerWritten)
      return;
    headerWritten = true;
    deps.output.stdout.write(`${colors2.cyan("CthuTool update")}
`);
  };
  const stopSpinner = (message2, code) => {
    if (!activeSpinner)
      return;
    if (code)
      activeSpinner.error(message2);
    else
      activeSpinner.stop(message2);
    activeSpinner = undefined;
    activePhase = undefined;
  };
  const renderPlan = (plan) => {
    if (!human)
      return;
    writeHeader();
    deps.output.stdout.write(`source: ${plan.installDir}
`);
    deps.output.stdout.write(`target: ${plan.repo}#${plan.ref}
`);
    if (plan.before) {
      deps.output.stdout.write(`current: ${identity2(plan.before)}
`);
    }
    if (plan.target) {
      deps.output.stdout.write(`latest:  ${identity2(plan.target)}
`);
    }
    if (plan.changes && plan.changes.count > 0) {
      deps.output.stdout.write(`changes: ${plan.changes.count} commit(s)
`);
      for (const change of plan.changes.highlights) {
        deps.output.stdout.write(`  ${change.commit}  ${change.subject}
`);
      }
      if (plan.changes.omitted > 0) {
        deps.output.stdout.write(`  … ${plan.changes.omitted} more commit(s)
`);
      }
    }
  };
  const renderVerboseCommand = (event) => {
    if (!options.verbose)
      return;
    const cwd = event.cwd ? ` (cwd: ${event.cwd})` : "";
    deps.output.stderr.write(`${colors2.dim(`$ ${event.command} ${event.args.join(" ")}${cwd}`)}
`);
    for (const detail of [event.stderr, event.stdout]) {
      if (detail)
        deps.output.stderr.write(`${colors2.dim(detail)}
`);
    }
  };
  return {
    onEvent(event) {
      if (event.type === "command") {
        renderVerboseCommand(event);
        return;
      }
      if (event.type === "plan") {
        renderPlan(event.plan);
        return;
      }
      if (event.type === "failure") {
        if (activeSpinner) {
          stopSpinner(`${phaseLabels[event.phase]} failed`, 1);
        }
        return;
      }
      if (!human)
        return;
      writeHeader();
      const label = phaseLabels[event.phase];
      if (event.type === "phase_started") {
        if (interactiveOutput) {
          if (activeSpinner)
            stopSpinner(phaseLabels[activePhase ?? event.phase]);
          activeSpinner = deps.createSpinner();
          activePhase = event.phase;
          activeSpinner.start(label);
        } else {
          deps.output.stdout.write(`- ${label}
`);
        }
        return;
      }
      if (interactiveOutput) {
        stopSpinner(`${label} complete`);
      } else {
        deps.output.stdout.write(`${colors2.green("✓")} ${label}
`);
      }
    },
    renderCheckResult(plan) {
      if (!human)
        return;
      if (plan.status === "up_to_date" && plan.relinkRequired && plan.target) {
        deps.output.stdout.write(`${colors2.yellow("Global relink required")} · run chc update · ${identity2(plan.target)}
`);
      } else if (plan.status === "up_to_date" && plan.target) {
        deps.output.stdout.write(`${colors2.green("✓")} chc is already up to date · ${identity2(plan.target)}
`);
      } else if (plan.status === "update_available" && plan.target) {
        deps.output.stdout.write(`${colors2.cyan("Update available")} · ${identity2(plan.target)}
`);
      } else if (plan.status === "install_required") {
        deps.output.stdout.write(`${colors2.yellow("Managed installation required")} · run chc update
`);
      }
    },
    renderApplyResult(result) {
      if (!human)
        return;
      const after = result.after ?? result.target;
      if (result.status === "up_to_date" && after) {
        deps.output.stdout.write(`${colors2.green("✓")} chc is already up to date · ${identity2(after)}
`);
        return;
      }
      const before = result.before ? `${identity2(result.before)} → ` : "";
      const target = after ? identity2(after) : result.ref;
      const verb = result.status === "installed" ? "Installed" : "Updated";
      deps.output.stdout.write(`${colors2.green("✓")} ${verb} chc successfully · ${before}${target}
`);
      deps.output.stdout.write("  Run `chc status` for installation details.\n");
    },
    stopForError(error) {
      if (!activeSpinner)
        return;
      const phase = error && typeof error === "object" && "phase" in error ? error.phase : activePhase;
      stopSpinner(phase ? `${phaseLabels[phase]} failed` : "Update failed", 1);
    }
  };
}

// src/command/self-update-status-output.ts
var import_picocolors5 = __toESM(require_picocolors(), 1);
var defaultDeps3 = {
  output: processOutput,
  isOutputTty: () => process.stdout.isTTY === true,
  isColorSupported: () => import_picocolors5.default.isColorSupported
};
var statusMessageLength = 120;
function formatCommitTime(value) {
  const match = value.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})(Z|[+-]\d{2}:\d{2})$/);
  return match ? `${match[1]} ${match[2]} ${match[3]}` : value;
}
function boundStatusMessage(value) {
  const normalized = value.replaceAll(/\s+/g, " ").trim();
  const characters = Array.from(normalized);
  return characters.length <= statusMessageLength ? normalized : `${characters.slice(0, statusMessageLength - 1).join("")}…`;
}
function renderCliInstallationStatus(context, status, deps = defaultDeps3) {
  if (context.json || context.quiet)
    return;
  const colors2 = import_picocolors5.default.createColors(deps.isOutputTty() && deps.isColorSupported());
  const mode = status.mode === "local" ? colors2.magenta("● LOCAL") : colors2.blue("● REMOTE");
  const commit = colors2.yellow(status.commit ?? "unavailable");
  const commitIdentity = status.commitTime ? `${commit} ${colors2.dim(`· ${formatCommitTime(status.commitTime)}`)}` : commit;
  const bundle = status.bundlePresent ? `${colors2.green("✓ present")} ${colors2.dim(`· ${status.bundlePath}`)}` : `${colors2.yellow("! missing")} ${colors2.dim(`· ${status.bundlePath}`)}`;
  const sourceRow = (label, value) => `│  ${colors2.dim(label.padEnd(12))}${value}`;
  const installationRow = (label, value) => `   ${colors2.dim(label.padEnd(12))}${value}`;
  const lines = [
    `${colors2.bold(colors2.cyan("◆ CthuTool"))}  ${colors2.dim(`v${status.version}`)}  ${mode}`,
    "│",
    `├─ ${colors2.bold("Source")}`,
    sourceRow("Kind", status.sourceKind),
    sourceRow("Selector", status.sourceId),
    sourceRow("Repository", status.repo),
    sourceRow("Ref", status.ref),
    sourceRow("Commit", commitIdentity)
  ];
  if (status.commitMessage) {
    lines.push(sourceRow("Message", boundStatusMessage(status.commitMessage)));
  }
  if (status.dirty !== undefined) {
    lines.push(sourceRow("Checkout", `${status.dirty ? "dirty" : "clean"}${status.detached ? " · detached" : ""}`));
  }
  lines.push("│", `└─ ${colors2.bold("Installation")}`, installationRow("Directory", status.installDir), installationRow("Bundle", bundle));
  deps.output.stdout.write(`${lines.join(`
`)}
`);
}

// src/command/self-update.command.ts
var selfUpdateSourceArgs = {
  repo: {
    type: "string",
    description: "Git repository URL to install from"
  },
  ref: {
    type: "string",
    description: "Git branch, tag, or commit to install"
  },
  "install-dir": {
    type: "string",
    description: "Local source checkout directory"
  }
};
var selfUpdateArgs = {
  ...cliContractArgs,
  ...selfUpdateSourceArgs,
  check: {
    type: "boolean",
    description: "Check update availability without applying changes"
  },
  verbose: {
    type: "boolean",
    description: "Show bounded Git and npm command details"
  }
};
function getStringArg(value) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined;
}
function toUpdateCliError(error) {
  return error instanceof SelfUpdateError ? createCliError("update_failed", error.message) : createCliError("update_failed", error instanceof Error ? error.message : "update failed");
}
function writeFailure(context, cliError, error) {
  if (context.json && error instanceof SelfUpdateError) {
    writeJsonValue(processOutput, {
      ok: false,
      error: {
        code: cliError.code,
        message: error.summary,
        phase: error.phase,
        cause: error.causeText,
        hint: error.hint
      }
    });
  } else {
    writeCommandError(context, processOutput, cliError);
  }
  process.exitCode = cliError.exitCode;
}
function createUpdateCommand(route) {
  return defineCommand({
    meta: {
      name: "update",
      description: "Update the running chc source checkout from its Git repository."
    },
    args: selfUpdateArgs,
    async run({ args }) {
      await runObservedCliCommand(args, route.diagnostic, async ({ context, fail }) => {
        const repo = getStringArg(args.repo);
        const ref = getStringArg(args.ref);
        const installDir = getStringArg(args["install-dir"]);
        const renderer = createSelfUpdateRenderer(context, {
          verbose: args.verbose === true
        });
        const managerDeps = createSelfUpdateDeps(renderer.onEvent);
        try {
          if (args.check === true) {
            const result2 = await planSelfUpdate({ repo, ref, installDir }, managerDeps);
            assertSelfUpdatePlanReady(result2);
            if (context.json) {
              writeJsonValue(processOutput, {
                ok: true,
                command: route.jsonCommand,
                result: result2
              });
            } else {
              renderer.renderCheckResult(result2);
            }
            process.exitCode = 0;
            return;
          }
          const result = await runSelfUpdate({ repo, ref, installDir }, managerDeps);
          if (context.json) {
            writeJsonValue(processOutput, {
              ok: true,
              command: route.jsonCommand,
              result
            });
          } else {
            renderer.renderApplyResult(result);
          }
          process.exitCode = 0;
        } catch (error) {
          renderer.stopForError(error);
          const cliError = toUpdateCliError(error);
          fail(cliError, {
            details: {
              installDir,
              ref,
              repo: repo ? redactSelfUpdateText(repo) : undefined,
              phase: error instanceof SelfUpdateError ? error.phase : undefined
            }
          });
          writeFailure(context, cliError, error);
        }
      });
    }
  });
}
var versionCommand = defineCommand({
  meta: {
    name: "version",
    description: "Print the current chc CLI version."
  },
  args: cliContractArgs,
  async run({ args }) {
    await runObservedCliCommand(args, { command: "version" }, ({ context }) => {
      const version = getCliVersion();
      if (context.json) {
        writeJsonValue(processOutput, {
          ok: true,
          command: "version",
          version
        });
      } else {
        processOutput.stdout.write(`chc ${version}
`);
      }
      process.exitCode = 0;
    });
  }
});
function createStatusCommand(route) {
  return defineCommand({
    meta: {
      name: "status",
      description: route.inventory ? "Show chc CLI installation and available sources." : "Show chc CLI installation status."
    },
    args: { ...cliContractArgs, ...selfUpdateSourceArgs },
    async run({ args }) {
      await runObservedCliCommand(args, route.diagnostic, async ({ context, fail }) => {
        try {
          const status = await getCliInstallationStatus({
            repo: getStringArg(args.repo),
            ref: getStringArg(args.ref),
            installDir: getStringArg(args["install-dir"])
          });
          const showInventory = route.inventory !== undefined && !getStringArg(args.repo) && !getStringArg(args.ref) && !getStringArg(args["install-dir"]);
          let inventory;
          let inventoryWarning;
          if (showInventory) {
            try {
              inventory = await route.inventory?.load();
            } catch (error) {
              inventoryWarning = error instanceof Error ? error.message : "Source discovery failed.";
            }
          }
          if (context.json) {
            writeJsonValue(processOutput, {
              ok: true,
              command: route.jsonCommand,
              status,
              ...showInventory ? {
                active: inventory?.active,
                candidates: inventory?.candidates ?? [],
                warnings: [
                  ...inventory?.warnings ?? [],
                  ...inventoryWarning ? [inventoryWarning] : []
                ]
              } : {}
            });
          } else {
            if (route.inventory) {
              route.inventory.render(context, status, inventory, !showInventory);
            } else {
              renderCliInstallationStatus(context, status);
            }
            if (inventoryWarning && !context.quiet) {
              writeWarning(processOutput, inventoryWarning);
            }
          }
          process.exitCode = 0;
        } catch (error) {
          const cliError = toUpdateCliError(error);
          fail(cliError);
          writeFailure(context, cliError, error);
        }
      });
    }
  });
}
var statusCommand = createStatusCommand({
  diagnostic: { command: "status" },
  jsonCommand: "status"
});
var updateCommand = createUpdateCommand({
  diagnostic: { command: "update" },
  jsonCommand: "update"
});
var sourceUpdateCommand = createUpdateCommand({
  diagnostic: { command: "source", subcommand: "update" },
  jsonCommand: "source update"
});

// src/command/source-status-output.ts
var import_picocolors6 = __toESM(require_picocolors(), 1);
import { homedir as homedir9 } from "node:os";
var defaultDeps4 = {
  output: processOutput,
  home: homedir9,
  isOutputTty: () => process.stdout.isTTY === true,
  isColorSupported: () => import_picocolors6.default.isColorSupported
};
function formatCommitTime2(value) {
  const match = value.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})(Z|[+-]\d{2}:\d{2})$/);
  return match ? `${match[1]} ${match[2]} ${match[3]}` : value;
}
function boundMessage(value) {
  const characters = Array.from(value.replaceAll(/\s+/g, " ").trim());
  return characters.length <= 120 ? characters.join("") : `${characters.slice(0, 119).join("")}…`;
}
function renderSourceStatus(context, status, inventory, explicit, deps = defaultDeps4) {
  if (context.json || context.quiet)
    return;
  const colors2 = import_picocolors6.default.createColors(deps.isOutputTty() && deps.isColorSupported());
  const home = deps.home();
  const mode = status.mode === "local" ? colors2.magenta("LOCAL") : colors2.blue("REMOTE");
  const sourceKind = status.sourceKind.toUpperCase();
  const sourceLabel = explicit ? "Selected" : "Active";
  const checkout = status.dirty === undefined ? undefined : status.dirty ? "dirty" : "clean";
  const ref = status.detached ? "detached" : status.ref;
  const bundle = status.bundlePresent ? colors2.green("✓ present") : colors2.yellow("! missing");
  const row = (label, value) => `  ${colors2.dim(label.padEnd(11))}${value}`;
  const lines = [
    `${colors2.bold(colors2.cyan("◆ CthuTool"))}  ${colors2.dim(`v${status.version}`)}  ${mode} ${colors2.dim("·")} ${sourceKind}`,
    "",
    `  ${colors2.green("●")} ${colors2.bold(sourceLabel)}  ${colors2.bold(status.sourceId)}`,
    `    ${[ref, checkout].filter(Boolean).join(" · ")}`,
    `    ${colors2.dim(abbreviateHomePath(status.installDir, home))}`,
    "",
    row("Commit", [
      status.commit ? colors2.yellow(status.commit) : "unavailable",
      status.commitTime ? colors2.dim(`· ${formatCommitTime2(status.commitTime)}`) : undefined
    ].filter(Boolean).join(" "))
  ];
  if (status.commitMessage) {
    lines.push(`  ${" ".repeat(11)}${colors2.dim(boundMessage(status.commitMessage))}`);
  }
  lines.push(row("Repository", status.repo), row("Bundle", bundle), `  ${" ".repeat(11)}${colors2.dim(abbreviateHomePath(status.bundlePath, home))}`);
  if (inventory) {
    const alternatives = inventory.candidates.filter((candidate) => !candidate.active && candidate.id !== status.sourceId);
    lines.push("", `  ${colors2.bold("Other sources")}`);
    if (alternatives.length === 0) {
      lines.push(`  ${colors2.dim("No other sources found.")}`);
    }
    for (const candidate of alternatives) {
      const presentation = presentCliSourceCandidate(candidate, home);
      const marker = presentation.state === "unavailable" ? colors2.yellow("×") : presentation.state === "not installed" ? colors2.dim("◌") : colors2.cyan("○");
      const state = presentation.state === "unavailable" ? colors2.yellow(presentation.state) : presentation.state === "ready" ? colors2.green(presentation.state) : colors2.dim(presentation.state);
      const details = [
        presentation.kind,
        presentation.ref,
        candidate.dirty === undefined ? undefined : candidate.dirty ? "dirty" : "clean",
        state
      ].filter(Boolean);
      lines.push(`  ${marker} ${colors2.bold(presentation.selector)}  ${details.join(" · ")}`, `    ${colors2.dim(presentation.displayPath)}`);
      if (presentation.hint) {
        lines.push(`    ${colors2.yellow(presentation.hint)}`);
      }
    }
    if (alternatives.length > 0) {
      lines.push("", `  ${colors2.dim("Switch: chc config set chc.source <selector>")}`);
    }
  }
  deps.output.stdout.write(`${lines.join(`
`)}
`);
}

// src/command/source.command.ts
var defaultInteraction = {
  async chooseSource(candidates, home) {
    const answer = await select({
      message: "Choose the source for global chc",
      input: configPromptInput(),
      initialValue: candidates.find((candidate) => candidate.active)?.id,
      options: candidates.map((candidate) => ({
        value: candidate.id,
        label: sourceChoiceLabel(candidate, home)
      }))
    });
    return isCancel(answer) ? undefined : answer;
  }
};
var defaultDeps5 = {
  manager: createCliSourceManagerDeps(),
  interaction: defaultInteraction,
  isTty: () => process.stdin.isTTY === true,
  discoverSources: discoverCliSources,
  switchSource: switchCliSource
};
async function chooseCliSource(deps = defaultDeps5) {
  const inventory = await deps.discoverSources(deps.manager);
  const home = deps.manager.home();
  const candidates = actionableCliSourceCandidates(inventory.candidates, home);
  if (!candidates.length)
    throw new Error("No usable CLI source is available. Rebuild a checkout or provide its path.");
  return deps.interaction.chooseSource(candidates, home);
}
var useArgs = {
  ...cliContractArgs,
  selector: {
    type: "positional",
    description: "local, remote, ., a worktree id, or a checkout path",
    required: false
  }
};
function getStringArg2(value) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined;
}
function writeSourceCandidate(candidate, home) {
  const presentation = presentCliSourceCandidate(candidate, home);
  const marker = presentation.state === "active" ? import_picocolors7.default.green("●") : presentation.state === "ready" ? "○" : presentation.state === "not installed" ? "◌" : import_picocolors7.default.yellow("×");
  processOutput.stdout.write(`${marker} ${presentation.selector.padEnd(23)} ${sourcePresentationDescription(presentation)}
`);
  processOutput.stdout.write(`  ${presentation.displayPath}
`);
  if (presentation.hint) {
    processOutput.stdout.write(`  ${import_picocolors7.default.yellow(presentation.hint)}
`);
  }
}
function writeSourceInventory(context, inventory, home) {
  if (context.quiet)
    return;
  writeHumanStatus(context, processOutput, import_picocolors7.default.cyan("CthuTool sources"));
  processOutput.stdout.write(`
`);
  for (const candidate of inventory.candidates) {
    writeSourceCandidate(candidate, home);
    processOutput.stdout.write(`
`);
  }
  for (const warning of inventory.warnings) {
    writeWarning(processOutput, import_picocolors7.default.yellow(warning));
  }
}
function toCliSourceError(error) {
  if (isCliCommandError(error))
    return error;
  if (error instanceof CliSourceError) {
    return createCliError(error.code, error.message);
  }
  return createCliError("source_switch_failed", error instanceof Error ? error.message : "Source operation failed.");
}
function failSourceCommand(scope, error, details = {}) {
  const cliError = toCliSourceError(error);
  scope.fail(cliError, { details });
  writeCommandError(scope.context, processOutput, cliError);
  process.exitCode = cliError.exitCode;
}
function createSourceListCommand(deps) {
  return defineCommand({
    meta: {
      name: "list",
      description: "List the active, local worktree, and managed sources."
    },
    args: cliContractArgs,
    async run({ args }) {
      await runObservedCliCommand(args, { command: "source", subcommand: "list" }, async (scope) => {
        try {
          const inventory = await deps.discoverSources(deps.manager);
          if (scope.context.json) {
            writeJsonValue(processOutput, {
              ok: true,
              command: "source list",
              active: inventory.active,
              candidates: inventory.candidates,
              warnings: inventory.warnings
            });
          } else {
            writeSourceInventory(scope.context, inventory, deps.manager.home());
          }
          process.exitCode = 0;
        } catch (error) {
          failSourceCommand(scope, error, { phase: "discovery" });
        }
      }, { isTty: deps.isTty });
    }
  });
}
function shouldOfferSourceSelectors({
  completedWords,
  path
}) {
  const tail = completedWords.slice(path.length);
  return !tail.some((word) => !word.startsWith("-"));
}
function createSourceUseCommand(deps) {
  const command = defineCommand({
    meta: {
      name: "use",
      description: "Switch global chc to a local, worktree, or managed source."
    },
    args: useArgs,
    async run({ args, rawArgs }) {
      await runObservedCliCommand(args, { command: "source", subcommand: "use" }, async (scope) => {
        if (rawArgs.some((argument) => argument === "--bootstrap" || argument.startsWith("--bootstrap="))) {
          failSourceCommand(scope, createCliError("invalid_option", "Unknown option: --bootstrap. Select remote directly; use `chc update` to update an existing managed checkout."), { phase: "validation" });
          return;
        }
        let selector = getStringArg2(args.selector);
        if (!selector) {
          if (!scope.context.interactive || scope.context.json) {
            failSourceCommand(scope, createCliError("missing_required_argument", "source selector is required in non-interactive mode (use: chc config set chc.source <selector>)"), { phase: "selection" });
            return;
          }
          try {
            selector = await chooseCliSource(deps);
          } catch (error) {
            failSourceCommand(scope, error, { phase: "discovery" });
            return;
          }
          if (!selector) {
            failSourceCommand(scope, createCliError("invalid_option", "source selection cancelled"), { phase: "selection" });
            return;
          }
        }
        try {
          const result = await deps.switchSource(selector, deps.manager);
          if (scope.context.json) {
            writeJsonValue(processOutput, {
              ok: true,
              command: "source use",
              result
            });
          } else {
            const verb = result.status === "already_active" ? "Already using" : result.status === "bootstrapped" ? "Bootstrapped and switched to" : "Switched to";
            writeHumanStatus(scope.context, processOutput, `${import_picocolors7.default.green("✓")} ${verb} ${result.selected.id}`);
            writeHumanStatus(scope.context, processOutput, `  ${result.selected.path}`);
            if (result.selected.kind === "worktree") {
              writeHumanStatus(scope.context, processOutput, import_picocolors7.default.yellow("  Switch away before deleting this worktree; otherwise restore chc with the public remote installer."));
            }
          }
          process.exitCode = 0;
        } catch (error) {
          failSourceCommand(scope, error, {
            phase: "switch",
            selector
          });
        }
      }, { isTty: deps.isTty });
    }
  });
  return registerPositionalCandidates(command, (context) => shouldOfferSourceSelectors(context) ? getCliSourceSelectorCandidates(deps.manager) : []);
}
function createSourceCommand(overrides = {}) {
  const deps = { ...defaultDeps5, ...overrides };
  const statusCommand2 = createStatusCommand({
    diagnostic: { command: "source", subcommand: "status" },
    jsonCommand: "source status",
    inventory: {
      load: () => deps.discoverSources(deps.manager),
      render: (context, status, inventory, explicit) => renderSourceStatus(context, status, inventory, explicit, {
        output: processOutput,
        home: deps.manager.home,
        isOutputTty: () => process.stdout.isTTY === true,
        isColorSupported: () => import_picocolors7.default.isColorSupported
      })
    }
  });
  const registrations = [
    {
      name: "list",
      command: createSourceListCommand(deps),
      visibility: "compat",
      bareBehavior: "run"
    },
    {
      name: "status",
      command: statusCommand2,
      visibility: "public",
      bareBehavior: "run"
    },
    {
      name: "use",
      command: createSourceUseCommand(deps),
      visibility: "public",
      bareBehavior: "run"
    },
    {
      name: "update",
      command: sourceUpdateCommand,
      visibility: "public",
      bareBehavior: "run"
    }
  ];
  return registerCommandGroup(defineCommand({
    meta: {
      name: "source",
      description: "Inspect, switch, and update the source used by global chc."
    },
    subCommands: buildRegisteredSubCommands(registrations)
  }), registrations);
}
var sourceCommand = createSourceCommand();

// src/command/config.command.ts
function canPrompt(args) {
  const context = createCliContext(args);
  return context.interactive && !context.json;
}
async function saveObsidianApiKey(args) {
  const home = homedir10();
  const settings2 = obsidianLocalSettings(await readConfig(chcConfigPath(home)));
  let key2;
  if (args.stdin) {
    key2 = "";
    for await (const chunk of process.stdin) {
      key2 += chunk.toString();
      if (key2.length > 1026)
        throw new Error("Enter the API key from Obsidian settings.");
    }
  } else {
    if (!canPrompt(args))
      throw new Error(`Run ${configHints[obsidianApiKey]} in a terminal or use --stdin.`);
    const [entry] = await readChcConfig([obsidianApiKey]);
    const status = entry.source === "Saved" ? "Configured" : entry.source === "Unavailable" ? "Unavailable" : "Not set";
    const input = await password({
      message: `${configLabels[obsidianApiKey]} · ${status}`,
      input: configPromptInput()
    });
    if (isCancel(input))
      return false;
    key2 = input;
  }
  key2 = validateObsidianApiKey(key2.trim());
  await checkObsidianConnection(settings2, key2);
  await storeObsidianCredential(home, settings2, key2);
  return true;
}
var obsidianAuthCommand = registerPositionalCandidates(defineCommand({
  meta: {
    name: "auth",
    description: "Validate and save an Obsidian MCP credential"
  },
  args: {
    ...cliContractArgs,
    connection: {
      type: "positional",
      required: true,
      description: "Connection to configure (local)"
    },
    stdin: {
      type: "boolean",
      description: "Read the API key from standard input without echoing it"
    }
  },
  run: ({ args }) => configResult(args, "obsidian auth", async () => {
    if (args.connection !== "local")
      throw new Error("Choose the local Obsidian MCP connection.");
    const saved2 = await saveObsidianApiKey(args);
    return {
      result: { saved: saved2 },
      human: saved2 ? "Local Obsidian MCP authenticated." : "Obsidian authentication cancelled."
    };
  })
}), () => ["local"]);
function configResult(args, subcommand, execute2, essential = false) {
  return runObservedCliCommand(args, { command: "config", subcommand }, async (scope) => {
    try {
      const { result, human } = await execute2();
      if (scope.context.json) {
        writeJsonValue(processOutput, {
          ok: true,
          command: subcommand ? `config ${subcommand}` : "config",
          result
        });
      } else {
        const text3 = typeof human === "function" ? human() : human;
        if (essential)
          processOutput.stdout.write(`${text3}
`);
        else
          writeHumanStatus(scope.context, processOutput, text3);
      }
    } catch (error) {
      const failure = isCliCommandError(error) ? error : error instanceof CliSourceError ? createCliError(error.code, error.message) : createCliError("invalid_option", error instanceof Error ? error.message : "Configuration operation failed");
      scope.fail(failure);
      writeCommandError(scope.context, processOutput, failure);
      process.exitCode = failure.exitCode;
    }
  });
}
function listConfig(args, subcommand) {
  return configResult(args, subcommand, async () => {
    const selected = args.namespace ? configKeys.filter((key2) => key2.startsWith(`${args.namespace}.`)) : configKeys;
    if (!selected.length)
      throw new Error("Unknown configuration namespace. Use chc config list to see available keys.");
    const entries = await readChcConfig(selected);
    return {
      result: entries,
      human: () => formatConfigTable(entries)
    };
  }, true);
}
function configKey(key2) {
  if (key2 === "mcp.anki.url")
    return ankiUrlKey;
  if (typeof key2 !== "string" || !Object.hasOwn(configHints, key2))
    throw new Error("Unknown configuration key. Use chc config list to see available keys.");
  return key2;
}
function writableConfigKey(value) {
  const key2 = configKey(value);
  if (key2 === notionTokenKey)
    throw new Error(`${key2} is read-only. ${configHints[key2]}.`);
  return key2;
}
var listArgs = {
  ...cliContractArgs,
  namespace: {
    type: "positional",
    required: false,
    description: "Filter settings by namespace"
  }
};
var keyArgs = {
  ...cliContractArgs,
  key: { type: "positional", required: true, description: "Configuration key" }
};
var bindArgs = {
  ...cliContractArgs,
  source: { type: "string", required: true, description: "CthuTool checkout" },
  host: { type: "string", required: true, description: "Published host ID" },
  "migrate-from": {
    type: "string",
    description: "Exact previous chezmoi source"
  }
};
async function configInput(key2, args) {
  if (typeof args.value === "string")
    return args.value;
  if (!canPrompt(args))
    throw new Error(`Use ${configHints[key2]}.`);
  const [entry] = await readChcConfig([key2]);
  const current = typeof entry?.value === "string" && terminalText(entry.value) === entry.value ? entry.value : undefined;
  const answer = await text({
    message: configLabels[key2],
    input: configPromptInput(),
    placeholder: current,
    defaultValue: current,
    validate: (value) => value?.trim() || current ? undefined : "Enter a value."
  });
  return isCancel(answer) ? undefined : answer.trim() || current;
}
async function setDotfilesBinding(key2, args) {
  const system = createDotfilesSystem();
  if (!await system.which("chezmoi"))
    throw new Error("chezmoi is required to bind Dotfiles. Run chc dotfiles init first.");
  const previous = await readBinding(system);
  const sourceInput = key2 === "dotfiles.source" ? await configInput(key2, args) : undefined;
  if (key2 === "dotfiles.source" && sourceInput === undefined)
    return;
  if (sourceInput !== undefined && !sourceInput.trim())
    throw new Error("Enter a CthuTool checkout path.");
  const { source } = await resolveSource(system, sourceInput);
  const { catalog } = await loadSnapshot(source);
  const compatibleHosts = Object.keys(catalog.hosts).filter((id) => {
    try {
      assertCompatibleHost(catalog, id, system);
      return true;
    } catch {
      return false;
    }
  });
  const explicitHost = key2 === "dotfiles.host" ? args.value : args.host;
  let host = typeof explicitHost === "string" ? explicitHost.trim() : undefined;
  if (explicitHost !== undefined && !host)
    throw new Error("Enter a published host ID.");
  if (key2 === "dotfiles.source" && !host && previous.host && compatibleHosts.includes(previous.host))
    host = previous.host;
  if (!host) {
    if (!canPrompt(args))
      throw new Error(key2 === "dotfiles.source" ? "Provide --host <published-id> for this checkout, or run the command in a terminal." : `Use ${configHints[key2]}.`);
    if (!compatibleHosts.length)
      throw new Error("No published hosts are compatible with this machine.");
    const chosen = await select({
      message: "Choose a published host",
      input: configPromptInput(),
      initialValue: compatibleHosts.includes(previous.host ?? "") ? previous.host : undefined,
      options: compatibleHosts.map((id) => ({
        value: id,
        label: id,
        hint: id === previous.host ? "Current host" : undefined
      }))
    });
    if (isCancel(chosen))
      return;
    host = chosen;
  }
  assertCompatibleHost(catalog, host, system);
  let migrateFrom = typeof args["migrate-from"] === "string" ? args["migrate-from"] : undefined;
  if (key2 === "dotfiles.source" && previous.source && resolve13(previous.source) !== source && !migrateFrom && canPrompt(args)) {
    const migrate = await confirm({
      message: `Change Dotfiles source from ${terminalText(previous.source)} to ${terminalText(source)}?`,
      input: configPromptInput()
    });
    if (isCancel(migrate) || !migrate)
      return;
    migrateFrom = previous.source;
  }
  return saveBinding(system, {
    source,
    host,
    migrateFrom,
    interactive: false,
    catalog
  });
}
async function setConfigValue(args) {
  const key2 = writableConfigKey(args.key);
  if (args.stdin && key2 !== obsidianApiKey)
    throw new Error("--stdin is available for mcp.obsidian.local.apiKey.");
  if ((args.host !== undefined || args["migrate-from"] !== undefined) && key2 !== "dotfiles.source")
    throw new Error("--host and --migrate-from are available for dotfiles.source.");
  let updated2 = false;
  let human = "Configuration update cancelled.";
  if (key2 === cliSourceKey) {
    let selector = typeof args.value === "string" ? args.value.trim() : undefined;
    if (!selector) {
      if (!canPrompt(args))
        throw createCliError("missing_required_argument", `Use ${configHints[key2]}.`);
      selector = await chooseCliSource();
      if (!selector) {
        process.exitCode = 130;
        return { result: { key: key2, updated: false }, human };
      }
    }
    const result = await switchCliSource(selector);
    const verb = result.status === "already_active" ? "Already using" : result.status === "bootstrapped" ? "Bootstrapped and switched to" : "Switched to";
    const guidance = result.selected.kind === "worktree" ? `
  Switch away before deleting this worktree; otherwise restore chc with the public remote installer.` : "";
    return {
      result: { key: key2, updated: true, ...result },
      human: `${verb} ${result.selected.id}
  ${result.selected.path}${guidance}`
    };
  } else if (key2 === "completion.powershell" || key2 === "completion.zsh") {
    const shell = completionShells[key2];
    let value = args.value;
    if (value === undefined) {
      if (!canPrompt(args))
        throw new Error(`Use ${configHints[key2]}.`);
      const state2 = await readCompletionProfile(shell);
      const selected = await select({
        message: configLabels[key2],
        input: configPromptInput(),
        initialValue: state2.enabled ? "true" : "false",
        options: [
          {
            value: "true",
            label: "Enabled",
            hint: state2.enabled ? "Current" : undefined
          },
          {
            value: "false",
            label: "Disabled",
            hint: state2.enabled ? undefined : "Current"
          }
        ]
      });
      if (isCancel(selected))
        return { result: { key: key2, updated: false }, human };
      value = selected;
    }
    if (value !== "true" && value !== "false")
      throw new Error(`Use ${configHints[key2]}.`);
    const state = await setCompletionProfile(shell, value === "true");
    return {
      result: {
        key: key2,
        updated: true,
        value: state.enabled,
        location: state.path
      },
      human: `${configLabels[key2]} ${state.enabled ? "enabled" : "disabled"}: ${state.path}${state.enabled ? `
${state.reloadHint}` : ""}`
    };
  } else if (key2 === obsidianApiKey) {
    if (args.value !== undefined)
      throw new Error(`Use ${configHints[key2]} in a terminal or use --stdin for the API key.`);
    updated2 = await saveObsidianApiKey(args);
    if (updated2)
      human = "Local Obsidian MCP authenticated.";
  } else if (key2 === "dotfiles.source" || key2 === "dotfiles.host") {
    const result = await setDotfilesBinding(key2, args);
    if (result) {
      updated2 = true;
      human = `Bound ${result.host} to ${result.source}.`;
    }
  } else {
    const input = await configInput(key2, args);
    if (input !== undefined) {
      if (key2 === ankiUrlKey)
        await updateAnkiUrl(homedir10(), input);
      else if (key2 === ankiLocalUrlKey)
        await updateAnkiLocalUrl(homedir10(), input);
      else
        await updateObsidianSetting(homedir10(), input);
      updated2 = true;
      human = `Updated ${key2}.`;
    }
  }
  return { result: { key: key2, updated: updated2 }, human };
}
function configSetCandidates({
  completedWords,
  path
}) {
  const tail = completedWords.slice(path.length);
  const positionals = [];
  for (let index = 0;index < tail.length; index++) {
    const word = tail[index];
    if (word === "--host" || word === "--migrate-from")
      index++;
    else if (!word.startsWith("-"))
      positionals.push(word);
  }
  if (!positionals.length)
    return settableConfigKeys;
  if (positionals.length !== 1)
    return [];
  if (positionals[0] === cliSourceKey)
    return getCliSourceSelectorCandidates();
  if (completionKeys.some((key2) => key2 === positionals[0]))
    return ["true", "false"];
  return [];
}
function publicCommand(name, command, bareBehavior = "run") {
  return { name, command, visibility: "public", bareBehavior };
}
function group(name, description2, registrations) {
  return registerCommandGroup(defineCommand({
    meta: { name, description: description2 },
    subCommands: buildRegisteredSubCommands(registrations)
  }), registrations);
}
var bind = defineCommand({
  meta: {
    name: "bind",
    description: "Set the Dotfiles checkout and published host"
  },
  args: bindArgs,
  run: ({ args }) => configResult(args, "dotfiles bind", async () => {
    if (!args.source.trim() || !args.host.trim())
      throw new Error("Provide both --source <checkout> and --host <id>.");
    const result = await setDotfilesBinding("dotfiles.source", {
      ...args,
      value: args.source,
      noInteractive: true
    });
    if (!result)
      throw new Error("Dotfiles binding was cancelled.");
    return { result, human: `Bound ${result.host} to ${result.source}.` };
  })
});
var menuCommand = createConfigMenuCommand(() => configCommand);
var registrations = [
  {
    name: "menu",
    command: menuCommand,
    visibility: "compat",
    bareBehavior: "run"
  },
  publicCommand("list", registerPositionalCandidates(defineCommand({
    meta: {
      name: "list",
      description: "Show effective settings and their sources"
    },
    args: listArgs,
    run: ({ args }) => listConfig(args, "list")
  }), () => [...new Set(configKeys.map((key2) => key2.split(".")[0]))])),
  publicCommand("get", registerPositionalCandidates(defineCommand({
    meta: {
      name: "get",
      description: "Show a single effective setting and its source"
    },
    args: keyArgs,
    run: ({ args }) => configResult(args, "get", async () => {
      const entries = await readChcConfig([configKey(args.key)]);
      return {
        result: entries[0],
        human: () => formatConfigTable(entries, { detail: true })
      };
    }, true)
  }), () => configKeys)),
  publicCommand("set", registerPositionalCandidates(defineCommand({
    meta: {
      name: "set",
      description: "Update a setting; prompt for omitted values"
    },
    args: {
      ...keyArgs,
      value: {
        type: "positional",
        required: false,
        description: "New value (omit to enter securely or select interactively)"
      },
      stdin: {
        type: "boolean",
        description: "Read the MCP API key from standard input"
      },
      host: {
        type: "string",
        description: "Published host ID when setting dotfiles.source"
      },
      "migrate-from": bindArgs["migrate-from"]
    },
    run: ({ args }) => configResult(args, "set", () => {
      if (canPrompt(args) && !args.stdin && (args.value === undefined || args.key === "dotfiles.source"))
        return withConfigPromptInput(() => setConfigValue(args));
      return setConfigValue(args);
    })
  }), configSetCandidates)),
  publicCommand("unset", registerPositionalCandidates(defineCommand({
    meta: { name: "unset", description: "Clear a supported saved setting" },
    args: keyArgs,
    run: ({ args }) => configResult(args, "unset", async () => {
      const key2 = writableConfigKey(args.key);
      if (key2 === ankiUrlKey)
        await updateAnkiUrl(homedir10());
      else if (key2 === ankiLocalUrlKey)
        await updateAnkiLocalUrl(homedir10());
      else if (key2 === obsidianUrlKey)
        await updateObsidianSetting(homedir10());
      else
        throw new Error(`To manage ${key2}, use ${configHints[key2]}.`);
      return { result: { key: key2, updated: true }, human: `Cleared ${key2}.` };
    })
  }), () => [ankiLocalUrlKey, ankiUrlKey, obsidianUrlKey])),
  {
    name: "dotfiles",
    command: group("dotfiles", "Manage the local Dotfiles binding", [
      publicCommand("bind", bind)
    ]),
    visibility: "compat",
    bareBehavior: "help"
  },
  {
    name: "obsidian",
    command: group("obsidian", "Manage local Obsidian MCP authentication", [
      publicCommand("auth", obsidianAuthCommand)
    ]),
    visibility: "compat",
    bareBehavior: "help"
  },
  {
    name: "source",
    command: sourceCommand,
    visibility: "compat",
    bareBehavior: "help"
  },
  {
    name: "completion",
    command: completionCommand,
    visibility: "compat",
    bareBehavior: "help"
  }
];
var configCommand = registerCommandGroup(defineCommand({
  meta: {
    name: "config",
    description: "Configure CHC interactively or view and update individual settings"
  },
  args: cliContractArgs,
  subCommands: buildRegisteredSubCommands(registrations),
  run({ rawArgs }) {
    if (!rawArgs.some((argument) => !argument.startsWith("-")))
      return runCommand(menuCommand, { rawArgs });
  }
}), registrations);

// src/domain/doctor.ts
import { join as join23 } from "node:path";

// src/domain/doctor-mcp.ts
var protocol2 = "2025-06-18";
async function probeLocalAnki(url2, request = fetch) {
  try {
    const response = await request(url2, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "collection.get",
        params: {}
      }),
      redirect: "error",
      signal: AbortSignal.timeout(5000)
    });
    if (response.status === 404) {
      await response.body?.cancel();
      return "unsupported";
    }
    if (!response.ok) {
      await response.body?.cancel();
      return "failed";
    }
    const reply = await response.json();
    if (reply?.jsonrpc !== "2.0" || reply.id !== 1)
      return "unsupported";
    return typeof reply.result?.profile === "string" && typeof reply.result?.session === "string" ? "connected" : "failed";
  } catch (error) {
    const cause = error instanceof Error ? error.cause : undefined;
    const code = cause?.code;
    return code === "ECONNREFUSED" ? "offline" : "failed";
  }
}
async function readMcpReply(response, id) {
  if (!response.headers.get("content-type")?.includes("text/event-stream"))
    return response.json();
  const reader = response.body?.getReader();
  if (!reader)
    throw new Error("MCP returned no response");
  const decoder = new TextDecoder;
  let pending = "";
  let data = [];
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done)
        break;
      pending += decoder.decode(value, { stream: true });
      if (pending.length > 1024 * 1024)
        throw new Error("MCP response too large");
      let lineEnd = pending.indexOf(`
`);
      while (lineEnd !== -1) {
        const line = pending.slice(0, lineEnd).replace(/\r$/, "");
        pending = pending.slice(lineEnd + 1);
        if (line.startsWith("data:"))
          data.push(line.slice(5).trimStart());
        else if (!line && data.length) {
          const reply = JSON.parse(data.join(`
`));
          data = [];
          if (reply.id === id)
            return reply;
        }
        lineEnd = pending.indexOf(`
`);
      }
    }
    throw new Error("MCP closed before a response");
  } finally {
    await reader.cancel().catch(() => {
      return;
    });
  }
}
async function probeRemoteAnki(url2, request = fetch) {
  const signal = AbortSignal.timeout(1e4);
  const headers = {
    Accept: "application/json, text/event-stream",
    "Content-Type": "application/json"
  };
  const send = (message2, method = "POST") => request(url2, {
    method,
    headers,
    ...method === "POST" ? { body: JSON.stringify({ jsonrpc: "2.0", ...message2 }) } : {},
    redirect: "error",
    signal
  });
  try {
    const response = await send({
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: protocol2,
        capabilities: {},
        clientInfo: { name: "chc-doctor", version: "1.0.0" }
      }
    });
    if (response.status === 401 || response.status === 403) {
      const challenge = response.headers.get("www-authenticate") ?? "";
      await response.body?.cancel();
      return /resource_metadata\s*=|authorization_uri\s*=/i.test(challenge) ? "oauth_required" : "auth_required";
    }
    if (!response.ok) {
      await response.body?.cancel();
      return "failed";
    }
    const session = response.headers.get("mcp-session-id");
    if (session)
      headers["Mcp-Session-Id"] = session;
    const initialized = await readMcpReply(response, 1);
    if (initialized.id !== 1 || typeof initialized.result?.protocolVersion !== "string" || !initialized.result.capabilities?.tools)
      return "incompatible";
    headers["MCP-Protocol-Version"] = initialized.result.protocolVersion;
    const notification = await send({ method: "notifications/initialized" });
    await notification.body?.cancel();
    if (!notification.ok)
      return "failed";
    const list = await send({ id: 2, method: "tools/list", params: {} });
    if (!list.ok) {
      await list.body?.cancel();
      return "failed";
    }
    const reply = await readMcpReply(list, 2);
    const names = reply.result?.tools?.map(({ name }) => name) ?? [];
    return reply.id === 2 && names.includes("sync") && names.includes("get_sync_status") ? "connected" : "incompatible";
  } catch {
    return "failed";
  } finally {
    if (headers["Mcp-Session-Id"]) {
      try {
        const response = await send({}, "DELETE");
        await response.body?.cancel();
      } catch {}
    }
  }
}

// src/domain/doctor-toolkit.ts
import { access as access4, readFile as readFile19 } from "node:fs/promises";
import { dirname as dirname18, join as join21, resolve as resolve14 } from "node:path";
var desktopId = `${toolkitId}-chatgpt-desktop`;
async function exists(path) {
  try {
    await access4(path);
    return true;
  } catch (error) {
    if (toolkitMissing(error))
      return false;
    throw error;
  }
}
function compareVersions(a4, b5) {
  const parts = a4.split(".").map(Number);
  const other = b5.split(".").map(Number);
  return parts[0] - other[0] || parts[1] - other[1] || parts[2] - other[2];
}
async function diagnoseToolkit(release3, system, paths = toolkitPathsFor("desktop", system.home)) {
  const run = hostRunner(paths.home, {
    ...process.env,
    GIT_TERMINAL_PROMPT: "0",
    GCM_INTERACTIVE: "never"
  }, 25000);
  const make = (target, status, message2, surface, detail, action) => ({
    id: `toolkit.${target}${surface ? `.${surface}` : ""}`,
    group: "AI Toolkit",
    name: `${target === "claude-3p" ? "Claude Desktop" : toolkitTargetLabels[target]}${surface === "work" ? " (Work)" : surface === "code" ? " (Code)" : ""}`,
    status,
    message: message2,
    ...detail ? { detail } : {},
    ...action ? { action } : {}
  });
  const distribute = (target) => `chc ai-toolkit distribute --target ${target}${target === "chatgpt-web" ? ", then publish the ZIP." : ""}`;
  const missing = (target, surface) => make(target, "warning", "Toolkit not installed", surface, undefined, distribute(target));
  const unavailable2 = (target, message2, surface) => make(target, "skipped", message2, surface);
  const version = (target, installed, enabled, surface, evidence = "Installed and enabled") => {
    if (!isToolkitReleaseVersion(installed))
      return make(target, "warning", "Version could not be verified", surface, evidence, distribute(target));
    const comparison = compareVersions(installed, release3.version);
    if (comparison < 0)
      return make(target, "update", `${installed} → ${release3.version}${target === "chatgpt-web" ? " · Publication receipt" : !enabled ? " · Activation unverified" : ""}`, surface, evidence, distribute(target));
    if (comparison > 0)
      return make(target, "warning", `${installed} · Newer than source ${release3.version}`, surface, evidence, "Check the active CHC source before distributing.");
    if (!enabled)
      return make(target, "warning", `${installed} · Disabled or pending activation`, surface, evidence, distribute(target));
    return make(target, "ok", target === "chatgpt-web" ? `${installed} · Published receipt` : installed, surface, evidence);
  };
  async function inspectDesktop() {
    const codex = createCodexConfigPaths({ homeRoot: paths.home });
    const market = await readToolkitRecord(codex.marketplacePath);
    const entry = Array.isArray(market?.plugins) ? market.plugins.map(toolkitRecord).find((item) => item?.name === desktopId) : undefined;
    const configFile = join21(codex.localCodexRoot, "config.toml");
    const config = await exists(configFile) ? parse(await readFile19(configFile, "utf8")) : undefined;
    const enabled = toolkitRecord(toolkitRecord(config?.plugins)?.[`${desktopId}@personal`])?.enabled === true;
    if (!entry) {
      return config ? missing("chatgpt-desktop") : unavailable2("chatgpt-desktop", "Local profile not detected");
    }
    const source = toolkitRecord(entry.source);
    const manifest = typeof source?.path === "string" ? await readToolkitRecord(join21(resolve14(paths.home, source.path), ".codex-plugin", "plugin.json")) : undefined;
    const installed = manifest?.name === desktopId ? manifest.version : undefined;
    if (!isToolkitReleaseVersion(installed))
      return make("chatgpt-desktop", "warning", "Marketplace source unavailable", undefined, undefined, distribute("chatgpt-desktop"));
    const cached = await readToolkitRecord(join21(codex.cacheRoot, desktopId, installed, ".codex-plugin", "plugin.json"));
    if (cached?.name !== desktopId || cached.version !== installed)
      return make("chatgpt-desktop", "warning", `${installed} · Plugin cache missing`, undefined, undefined, distribute("chatgpt-desktop"));
    return version("chatgpt-desktop", installed, enabled);
  }
  async function inspectWeb() {
    const published = await readToolkitRecord(join21(paths.state, "chatgpt-publication.json"));
    if (isToolkitReleaseVersion(published?.version) && typeof published?.accountPluginId === "string" && typeof published?.releaseId === "string")
      return version("chatgpt-web", published.version, true, undefined, "Local publication receipt; account state is not checked");
    const result = await readToolkitRecord(join21(paths.state, "results", "chatgpt-web.json")) ?? await readToolkitRecord(join21(paths.state, "results", "chatgpt.json"));
    return result?.status === "pending_publication" ? make("chatgpt-web", "warning", "Awaiting publication", undefined, undefined, "Publish the prepared ZIP using Plugin Creator.") : unavailable2("chatgpt-web", "No publication receipt");
  }
  async function inspectCli(target, command, args) {
    if (!await system.which(command))
      return unavailable2(target, "Host CLI not detected");
    const result = await run(command, args);
    if (result.code !== 0)
      return make(target, "warning", "Host inventory unavailable", undefined, undefined, `${command} ${args.join(" ")}`);
    const entry = inventoryEntry(result.stdout, toolkitId);
    return entry ? version(target, entry.version, entry.enabled === true || entry.status === "enabled") : missing(target);
  }
  async function inspectWork() {
    const root = paths.claudeRoot;
    if (!root)
      return unavailable2("claude-3p", "Work installation not supported on this platform", "work");
    const manifest = await readToolkitRecord(join21(root, toolkitId, ".claude-plugin", "plugin.json"));
    if (!manifest) {
      return await exists(dirname18(root)) ? missing("claude-3p", "work") : unavailable2("claude-3p", "Host not detected", "work");
    }
    const receipt = await readToolkitRecord(join21(paths.state, "claude-3p-sync.json"));
    const synced = receipt?.version === manifest.version && receipt?.pluginId === toolkitId && typeof receipt.marker === "string" && !!receipt.marker.trim();
    if (isToolkitReleaseVersion(manifest.version) && compareVersions(manifest.version, release3.version) !== 0)
      return version("claude-3p", manifest.version, synced, "work", synced ? "Installed manifest and local Work sync receipt" : "Work sync unverified");
    if (!synced)
      return make("claude-3p", "warning", `${isToolkitReleaseVersion(manifest.version) ? manifest.version : "Unknown version"} · Work sync unverified`, "work", undefined, "Open Claude Work and confirm the Toolkit has synced.");
    return version("claude-3p", manifest.version, true, "work", "Installed manifest and local Work sync receipt");
  }
  async function inspectCode() {
    if (!await system.which("claude"))
      return unavailable2("claude-3p", "Claude CLI not detected", "code");
    const result = await inspectClaudeCodeToolkit(paths, run);
    if (result.status === "failed")
      throw new Error("Claude Code inventory unavailable");
    return result.version ? version("claude-3p", result.version, result.status === "installed", "code") : missing("claude-3p", "code");
  }
  async function inspectDsh() {
    const installed = await readDshDesktopToolkit(paths, toolkitId);
    if (installed)
      return version("deepseek-harness", installed.version, installed.enabled);
    const profile = join21(process.env.DSH_HOME || join21(paths.home, ".dsh"), "profiles", "desktop", "package.json");
    return await exists(profile) ? missing("deepseek-harness") : unavailable2("deepseek-harness", "Desktop profile not detected");
  }
  async function check3(target, inspect, surface) {
    const selected = release3.skills.some((skill) => skill.targets.includes(target)) || release3.mcp.some((mcp) => mcp.targets.includes(target)) || release3.hooks.some((hook) => hook.targets[target]);
    if (!selected)
      return unavailable2(target, "No package selected", surface);
    try {
      return await inspect();
    } catch {
      return make(target, "error", "Plugin inventory could not be read", surface, undefined, distribute(target));
    }
  }
  const checks = {
    "chatgpt-desktop": () => inspectDesktop(),
    "chatgpt-web": () => inspectWeb(),
    antigravity: () => inspectCli("antigravity", "agy", ["plugin", "list", "--json"]),
    hermes: () => inspectCli("hermes", "hermes", ["plugins", "list", "--user", "--json"]),
    "deepseek-harness": () => inspectDsh()
  };
  return (await Promise.all(toolkitTargets.map((target) => target === "claude-3p" ? Promise.all([
    check3(target, inspectWork, "work"),
    check3(target, inspectCode, "code")
  ]) : check3(target, checks[target])))).flat();
}

// src/domain/dotfiles/environment.ts
import {
  access as access5,
  lstat as lstat5,
  mkdir as mkdir12,
  mkdtemp as mkdtemp2,
  readFile as readFile20,
  readlink as readlink2,
  rm as rm7,
  symlink,
  writeFile as writeFile8
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname as dirname19, join as join22, resolve as resolve15 } from "node:path";
var matchesVersion = (output, desired) => (output.match(/v?\d+\.\d+\.\d+(?:[+-][\w.-]+)?/g) ?? []).some((v2) => v2.replace(/^v/, "") === desired.replace(/^v/, ""));
var expand = (path, s2) => path.replace(/^~(?=\/|\\|$)/, s2.home).replace(/^\$HOME(?=\/|\\|$)/, s2.home);
async function healthChecks(health, system, aliases = []) {
  if (health.mode === "manual")
    return [
      {
        type: "manual",
        status: "manual",
        detail: health.guidance ?? "Manual verification required"
      }
    ];
  const results = [];
  for (const check3 of health.checks) {
    let ok = false;
    let detail = "";
    try {
      switch (check3.type) {
        case "command": {
          const command = await system.which(check3.command) ? check3.command : (await Promise.all(aliases.map(async (a4) => await system.which(a4) ? a4 : undefined))).find(Boolean);
          ok = !!command;
          detail = [check3.command, ...check3.args].join(" ");
          if (command && check3.args.length)
            ok = (await system.run(command, check3.args)).code === 0;
          break;
        }
        case "path":
          await (system.files?.access ?? access5)(expand(check3.path, system));
          ok = true;
          detail = check3.path;
          break;
        case "systemd": {
          ok = true;
          detail = check3.unit;
          if (check3.enabled !== undefined)
            ok = ok && (await system.run("systemctl", [
              "is-enabled",
              "--quiet",
              check3.unit
            ])).code === 0 === check3.enabled;
          if (check3.active !== undefined)
            ok = ok && (await system.run("systemctl", [
              "is-active",
              "--quiet",
              check3.unit
            ])).code === 0 === check3.active;
          break;
        }
        case "kubernetes-api":
          ok = (await system.run(check3.command, check3.args)).code === 0;
          detail = [check3.command, ...check3.args].join(" ");
          break;
        case "kubeconfig": {
          detail = check3.path;
          const path = expand(check3.path, system);
          const st = await (system.files?.stat ?? lstat5)(path);
          const uid = Number((await checkedRun(system, "id", ["-u", check3.owner])).trim());
          const gid = Number((await checkedRun(system, "getent", ["group", check3.group])).split(":")[2]);
          const membership = (await checkedRun(system, "id", ["-Gn"])).trim().split(/\s+/);
          ok = st.isFile() && (st.mode & 511) === Number.parseInt(check3.mode, 8) && st.uid === uid && st.gid === gid && membership.includes(check3.group);
          if (ok)
            await (system.files?.access ?? access5)(path, 4);
          break;
        }
      }
    } catch {
      ok = false;
      detail = detail || ("path" in check3 ? check3.path : ("command" in check3) ? check3.command : ("unit" in check3) ? check3.unit : "Health check failed");
    }
    results.push({ type: check3.type, status: ok ? "ok" : "missing", detail });
  }
  return results;
}
async function diagnose(entries, system) {
  const results = [];
  for (const e2 of entries) {
    const aliases = "aliases" in e2.software ? e2.software.aliases[system.os] ?? [] : [];
    const checks = await healthChecks(e2.software.health, system, aliases);
    if (e2.platform?.version) {
      const check3 = e2.software.health.checks.find((c5) => c5.type === "command");
      if (check3?.type === "command") {
        try {
          const r4 = await system.run(check3.command, e2.platform.handler === "k3s" ? ["--version"] : ["version"]);
          checks.push({
            type: "version",
            status: r4.code === 0 && matchesVersion(r4.stdout, e2.platform.version) ? "ok" : "missing",
            detail: `desired ${e2.platform.version}`
          });
        } catch {
          checks.push({
            type: "version",
            status: "missing",
            detail: `desired ${e2.platform.version}`
          });
        }
      }
    }
    results.push({
      id: e2.id,
      classification: e2.classification,
      severity: e2.software.health.severity,
      checks,
      guidance: e2.platform?.guidance ?? ("guidance" in e2.software ? e2.software.guidance : e2.software.health.guidance)
    });
  }
  const gitIdentity = {};
  for (const field of ["name", "email"]) {
    try {
      const r4 = await system.run("git", ["config", "--get", `user.${field}`]);
      gitIdentity[field] = r4.code === 0 ? r4.stdout.trim() : "";
    } catch {
      gitIdentity[field] = "";
    }
  }
  const prerequisites = [];
  for (const command of ["git", "chezmoi", "mise"])
    prerequisites.push({ command, available: !!await system.which(command) });
  return {
    results,
    gitIdentity,
    prerequisites,
    blockingFailures: results.filter((r4) => r4.severity === "blocking" && r4.checks.some((c5) => c5.status === "missing")).length
  };
}
async function available(e2, s2) {
  const primary = e2.software.health.checks.find((c5) => c5.type === "command" || c5.type === "path");
  if (!primary)
    return false;
  if (primary.type === "path") {
    try {
      await access5(expand(primary.path, s2));
      return true;
    } catch {
      return false;
    }
  }
  if (primary.type !== "command")
    return false;
  for (const name of [
    primary.command,
    ..."aliases" in e2.software ? e2.software.aliases[s2.os] ?? [] : []
  ])
    if (await s2.which(name))
      return true;
  return false;
}
async function trustedInstaller(s2, url2, args, env2) {
  const temp = await mkdtemp2(join22(tmpdir(), "chc-installer-"));
  try {
    const response = await s2.fetch(url2, { signal: AbortSignal.timeout(60000) });
    if (!response.ok)
      throw new Error("Official installer download failed");
    const path = join22(temp, "install.sh");
    await writeFile8(path, new Uint8Array(await response.arrayBuffer()), {
      mode: 384
    });
    await checkedRun(s2, args[0], args.slice(1).concat(path), {
      env: { ...s2.environment ?? process.env, ...env2, HOME: s2.home }
    });
  } finally {
    await rm7(temp, { recursive: true, force: true });
  }
}
async function ensureCommandAlias(e2, s2) {
  if (!("aliases" in e2.software))
    return;
  const aliases = e2.software.aliases[s2.os] ?? [];
  const primary = e2.software.health.checks.find((c5) => c5.type === "command");
  if (primary?.type !== "command" || !aliases.length || await s2.which(primary.command))
    return;
  for (const alias of aliases) {
    const binary = await s2.which(alias);
    if (!binary)
      continue;
    const target = join22(s2.home, ".local/bin", primary.command);
    try {
      const info = await lstat5(target);
      if (info.isSymbolicLink() && resolve15(dirname19(target), await readlink2(target)) === resolve15(binary))
        return;
      throw new Error(`Compatibility target already exists; preserve and review ${target}`);
    } catch (error) {
      if (error.code !== "ENOENT")
        throw error;
    }
    await mkdir12(dirname19(target), { recursive: true });
    await symlink(resolve15(binary), target);
    return;
  }
}
async function installEntry(e2, s2) {
  const p2 = e2.platform;
  if (e2.classification === "runtime" || !p2 || p2.owner !== "dot")
    return {
      id: e2.id,
      status: "external",
      detail: p2?.guidance ?? "Managed by runtime owner; run mise install separately."
    };
  const present = await available(e2, s2);
  if (p2.handler === "k3s")
    return installK3s(e2, s2, present);
  if (p2.handler === "official-release")
    return installRelease(e2, s2, present);
  if (present) {
    await ensureCommandAlias(e2, s2);
    return { id: e2.id, status: "available" };
  }
  if (p2.install === "fallback" || p2.install === "system")
    return {
      id: e2.id,
      status: "manual",
      detail: p2.guidance ?? "Install through the declared external/system owner."
    };
  if (p2.handler) {
    switch (p2.handler) {
      case "docker-engine":
        await trustedInstaller(s2, "https://get.docker.com", ["sudo", "sh"]);
        break;
      case "oh-my-zsh":
        await trustedInstaller(s2, "https://raw.githubusercontent.com/ohmyzsh/ohmyzsh/master/tools/install.sh", ["sh"], { ...process.env, CHSH: "no", RUNZSH: "no", KEEP_ZSHRC: "yes" });
        break;
      case "codex-cli":
        await trustedInstaller(s2, "https://chatgpt.com/codex/install.sh", ["sh"], { ...process.env, CODEX_NON_INTERACTIVE: "1" });
        break;
      case "claude-code":
        await trustedInstaller(s2, "https://claude.ai/install.sh", ["bash"]);
        break;
    }
    return { id: e2.id, status: "installed", handler: p2.handler };
  }
  const pkg = p2.package;
  const invocation = {
    apt: ["sudo", ["apt-get", "install", "-y", "--", pkg]],
    brew: ["brew", ["install", "--formula", "--", pkg]],
    "brew-cask": ["brew", ["install", "--cask", "--", pkg]],
    winget: [
      "winget",
      [
        "install",
        "--exact",
        "--id",
        pkg,
        "--accept-source-agreements",
        "--accept-package-agreements",
        "--disable-interactivity"
      ]
    ],
    "powershell-gallery": [
      "pwsh",
      [
        "-NoProfile",
        "-NonInteractive",
        "-Command",
        "$ErrorActionPreference='Stop';Install-Module -Name $env:CTHU_MODULE -Scope CurrentUser -Force"
      ]
    ]
  };
  const command = invocation[p2.install];
  if (!command)
    return {
      id: e2.id,
      status: "manual",
      detail: p2.guidance ?? "Unsupported automatic install method"
    };
  await checkedRun(s2, command[0], command[1], p2.install === "powershell-gallery" ? { env: { ...process.env, CTHU_MODULE: pkg } } : undefined);
  await ensureCommandAlias(e2, s2);
  return { id: e2.id, status: "installed", method: p2.install };
}
async function installRelease(e2, s2, present) {
  const p2 = e2.platform;
  const release3 = p2?.release;
  if (!release3)
    throw new Error("Missing release metadata");
  const command = e2.software.health.checks.find((c5) => c5.type === "command");
  if (command?.type !== "command")
    throw new Error("Release requires command health");
  if (present) {
    const version = await s2.run(command.command, ["version"]);
    if (version.code !== 0 || !matchesVersion(version.stdout, release3.version))
      return {
        id: e2.id,
        status: "manual",
        detail: `Installed release differs or is unverified; reconcile ${release3.version} manually.`
      };
    return { id: e2.id, status: "available" };
  }
  const arch = s2.arch === "x64" ? "amd64" : s2.arch === "arm64" ? "arm64" : s2.arch;
  const artifact2 = release3.artifacts[arch];
  if (!artifact2)
    throw new Error(`No release for ${arch}`);
  const temp = await mkdtemp2(join22(tmpdir(), "chc-release-"));
  try {
    const response = await s2.fetch(artifact2.url, {
      signal: AbortSignal.timeout(60000)
    });
    if (!response.ok)
      throw new Error("Release download failed");
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (digest(bytes) !== artifact2.sha256.toLowerCase())
      throw new Error(`Release checksum mismatch: ${e2.id}/${arch}`);
    const archive = join22(temp, "release.tar.gz");
    await writeFile8(archive, bytes);
    if (!/^[\w.-]+$/.test(command.command))
      throw new Error("Unsafe release executable name");
    await checkedRun(s2, "tar", [
      "-xzf",
      archive,
      "-C",
      temp,
      "--",
      command.command
    ]);
    const binary = join22(temp, command.command);
    if (!(await lstat5(binary)).isFile())
      throw new Error("Release executable is not a regular file");
    await checkedRun(s2, "sudo", [
      "install",
      "-m",
      "0755",
      binary,
      release3.destination
    ]);
    return { id: e2.id, status: "installed", version: release3.version, arch };
  } finally {
    await rm7(temp, { recursive: true, force: true });
  }
}
async function installK3s(e2, s2, present) {
  const p2 = e2.platform;
  if (!p2?.service || !p2.version)
    throw new Error("Incomplete k3s policy");
  const { service: service2, version } = p2;
  const kube = service2.kubeconfig;
  if (present) {
    const result = await s2.run("k3s", ["--version"]);
    return {
      id: e2.id,
      status: result.code === 0 && matchesVersion(result.stdout, version) ? "available" : "manual",
      detail: `Existing cluster preserved. Desired ${version}; inspect service/component policy manually before changing it.`
    };
  }
  for (const path of ["/var/lib/rancher/k3s", service2.config_path, kube.path]) {
    try {
      await (s2.files?.stat ?? lstat5)(path);
      throw new Error(`Existing cluster material at ${path}; refusing fresh install`);
    } catch (error) {
      if (error.code !== "ENOENT")
        throw error;
    }
  }
  const distro = s2.files ? await s2.files.readText("/etc/os-release") : await readFile20("/etc/os-release", "utf8");
  if (!/^ID=(?:"?)(ubuntu|debian)(?:"?)$/m.test(distro))
    throw new Error("Automatic k3s fresh install supports Debian/Ubuntu only");
  const temp = await mkdtemp2(join22(tmpdir(), "chc-k3s-"));
  try {
    await checkedRun(s2, "sudo", ["groupadd", "--force", kube.group]);
    const config = join22(temp, "config.yaml");
    await writeFile8(config, $stringify({
      "write-kubeconfig": kube.path,
      "write-kubeconfig-mode": kube.mode,
      "write-kubeconfig-group": kube.group,
      disable: service2.fresh_install.disable,
      ...service2.fresh_install.enable.length ? { enable: service2.fresh_install.enable } : {}
    }), { mode: 384 });
    await checkedRun(s2, "sudo", [
      "install",
      "-D",
      "-m",
      "0600",
      config,
      service2.config_path
    ]);
    await trustedInstaller(s2, "https://get.k3s.io", [
      "sudo",
      "env",
      `INSTALL_K3S_VERSION=${version}`,
      "sh"
    ]);
    await checkedRun(s2, "sudo", [
      "systemctl",
      "enable",
      "--now",
      "k3s.service"
    ]);
    const checks = await healthChecks(e2.software.health, s2);
    return {
      id: e2.id,
      status: checks.every((c5) => c5.status === "ok") ? "installed" : "attention",
      checks,
      detail: "New group membership may require a new login. No workloads or GitOps were installed."
    };
  } finally {
    await rm7(temp, { recursive: true, force: true });
  }
}

// src/domain/doctor.ts
var doctorGroups = [
  "CHC",
  "Configuration",
  "Connections",
  "AI Toolkit",
  "Dotfiles",
  "Shell"
];
function summarizeDoctor(checks) {
  const summary = { ok: 0, update: 0, warning: 0, error: 0, skipped: 0 };
  for (const check3 of checks)
    summary[check3.status]++;
  return summary;
}
function finding(group2, id, name, status, message2, action, detail) {
  return {
    group: group2,
    id,
    name,
    status,
    message: message2,
    ...action ? { action } : {},
    ...detail ? { detail } : {}
  };
}
function configFinding(key2, entries, group2 = "Configuration") {
  const entry = entries.get(key2);
  const name = configLabels[key2];
  if (!entry || entry.source === "Unavailable")
    return finding(group2, key2, name, "error", "Could not read setting", configHints[key2], entry?.issue);
  if (entry.source === "Unset")
    return finding(group2, key2, name, "warning", "Not configured", configHints[key2]);
  if (typeof entry.value === "boolean")
    return finding(group2, key2, name, "ok", entry.value ? "Enabled" : "Disabled");
  const message2 = entry.source === "Default" ? "Default value" : key2 === "dotfiles.host" ? String(entry.value) : "Configured";
  return finding(group2, key2, name, "ok", message2);
}
function skippedConnection(id, name, offline, message2 = "Configuration unavailable") {
  return finding("Connections", id, name, "skipped", offline ? "Offline mode" : message2);
}
function diagnosticSystem(system) {
  return {
    ...system,
    run: (command, args, options) => system.run(command, args, {
      ...options,
      timeoutMs: 1e4,
      env: {
        ...options?.env ?? system.environment ?? process.env,
        GIT_TERMINAL_PROMPT: "0",
        GCM_INTERACTIVE: "never"
      }
    })
  };
}
async function diagnoseUpdate(system, offline) {
  if (offline)
    return finding("CHC", "chc.update", "Update", "skipped", "Offline mode");
  try {
    const deps = createSelfUpdateDeps();
    const plan = await planSelfUpdate({}, {
      ...deps,
      run: async (command, args, options) => ({
        command,
        args,
        cwd: options?.cwd,
        ...await system.run(command, [...args], { cwd: options?.cwd })
      })
    });
    if (plan.status === "blocked")
      return finding("CHC", "chc.update", "Update", "warning", plan.block?.message ?? "Update blocked", plan.block?.hint ?? "chc update --check");
    if (plan.status === "update_available")
      return finding("CHC", "chc.update", "Update", "update", plan.before && plan.target ? `${plan.before.shortCommit} → ${plan.target.shortCommit}` : "Update available", "chc update");
    if (plan.status === "install_required")
      return finding("CHC", "chc.update", "Update", "warning", "Installation required", "chc update");
    return finding("CHC", "chc.update", "Update", "ok", "Up to date");
  } catch {
    return finding("CHC", "chc.update", "Update", "warning", "Could not check remote update", "chc update --check");
  }
}
async function diagnoseAnki(entries, offline, system) {
  const local = entries.get(ankiLocalUrlKey);
  const remote = entries.get(ankiUrlKey);
  const localUrl = typeof local?.value === "string" ? local.value : undefined;
  const remoteUrl = typeof remote?.value === "string" ? remote.value : undefined;
  const [localResult, remoteResult] = await Promise.all([
    !offline && localUrl ? probeLocalAnki(localUrl, system.fetch) : undefined,
    !offline && remoteUrl ? probeRemoteAnki(remoteUrl, system.fetch) : undefined
  ]);
  const localCheck = localResult === undefined ? skippedConnection("anki.local", "Local Anki", offline) : localResult === "connected" ? finding("Connections", "anki.local", "Local Anki", "ok", "AnkiConnect v1 available") : localResult === "offline" ? finding("Connections", "anki.local", "Local Anki", remoteResult === "connected" ? "skipped" : "warning", "Anki Desktop offline", remoteResult === "connected" ? undefined : "Start Anki Desktop.") : finding("Connections", "anki.local", "Local Anki", "warning", localResult === "unsupported" ? "AnkiConnect v1 unavailable" : "Local connection failed", "Check the AnkiConnect add-on and chc config get mcp.anki.local.url.");
  const remoteCheck = remoteResult === undefined ? skippedConnection("anki.remote", "Remote Anki", offline) : remoteResult === "connected" ? finding("Connections", "anki.remote", "Remote Anki", "ok", "MCP connected · sync tools available") : remoteResult === "oauth_required" ? finding("Connections", "anki.remote", "Remote Anki", "warning", "OAuth authorization required", "Authorize the Anki MCP in your AI tool.", "Server is reachable; host OAuth credentials are not verified.") : finding("Connections", "anki.remote", "Remote Anki", "warning", remoteResult === "auth_required" ? "Authentication required" : remoteResult === "incompatible" ? "Expected Anki tools unavailable" : "Remote connection failed", "Check the remote MCP and chc config get mcp.anki.remote.url.");
  const checks = [localCheck, remoteCheck];
  if (!offline && localResult !== "connected" && remoteResult !== "connected" && remoteResult !== "oauth_required" && remoteResult !== "auth_required")
    checks.push(finding("Connections", "anki.availability", "Anki availability", "error", "No working Anki connection", "Start local Anki or restore the remote MCP."));
  return checks;
}
async function diagnoseObsidian(entries, offline, system) {
  if (offline)
    return skippedConnection("obsidian", "Obsidian", true);
  if (entries.get(obsidianApiKey)?.source !== "Saved")
    return skippedConnection("obsidian", "Obsidian", false, "API key not available");
  try {
    const settings2 = obsidianLocalSettings(await readConfig(chcConfigPath(system.home)));
    const key2 = await readObsidianCredential(system.home, settings2);
    if (!key2)
      return skippedConnection("obsidian", "Obsidian", false, "API key not available");
    await checkObsidianConnection(settings2, key2, AbortSignal.timeout(1e4));
    return finding("Connections", "obsidian", "Obsidian", "ok", "MCP authenticated");
  } catch (error) {
    const message2 = error instanceof Error && error.message.includes("rejected the API key") ? "API key rejected" : "MCP connection failed";
    return finding("Connections", "obsidian", "Obsidian", "warning", message2, message2 === "API key rejected" ? configHints[obsidianApiKey] : "Open Obsidian and check Local REST API with MCP.");
  }
}
async function diagnoseNotion(entries, offline, system) {
  if (offline)
    return skippedConnection("notion", "Notion", true);
  if (entries.get(notionTokenKey)?.source !== "Environment")
    return skippedConnection("notion", "Notion", false, "NOTION_TOKEN not available");
  try {
    const { source } = await resolveSource(system);
    const signal = AbortSignal.timeout(12000);
    await verifyNotionAccess({
      ...system,
      fetch: (input, options) => system.fetch(input, {
        ...options,
        signal: options?.signal ? AbortSignal.any([signal, options.signal]) : signal
      })
    }, source, requireNotionToken(system));
    return finding("Connections", "notion", "Notion", "ok", "Token and data source permissions verified");
  } catch (error) {
    const message2 = error instanceof NotionError ? error.code === "notion_auth_required" ? "Token rejected" : error.code === "notion_permission" ? "Data source access denied" : "Notion request failed" : "Could not verify Notion access";
    return finding("Connections", "notion", "Notion", "warning", message2, "chc dotfiles notion auth");
  }
}
async function diagnoseDotfiles(entries, offline, system) {
  const checks = [
    configFinding("dotfiles.source", entries, "Dotfiles"),
    configFinding("dotfiles.host", entries, "Dotfiles")
  ];
  let planEntries = [];
  let snapshotReady = false;
  try {
    const { source, binding } = await resolveSource(system);
    const { catalog } = await loadSnapshot(source);
    if (binding.host) {
      assertCompatibleHost(catalog, binding.host, system);
      planEntries = resolvePlan(catalog, binding.host).entries;
    }
    checks.push(finding("Dotfiles", "dotfiles.snapshot", "Published snapshot", "ok", "Valid"));
    snapshotReady = true;
  } catch {
    checks.push(finding("Dotfiles", "dotfiles.snapshot", "Published snapshot", "warning", "Source, snapshot or host is invalid", "chc dotfiles env doctor"));
  }
  try {
    const health = await diagnose(offline ? [] : planEntries, system);
    const missing = health.prerequisites.filter(({ available: available2 }) => !available2).map(({ command }) => command);
    checks.push(finding("Dotfiles", "dotfiles.prerequisites", "Prerequisites", missing.length ? "warning" : "ok", missing.length ? `Missing ${missing.join(", ")}` : "git · chezmoi · mise", missing.length ? "chc dotfiles init" : undefined));
    const identity3 = !!(health.gitIdentity.name && health.gitIdentity.email);
    checks.push(finding("Dotfiles", "dotfiles.git-identity", "Git identity", identity3 ? "ok" : "warning", identity3 ? "Name and email configured" : "Name or email missing", identity3 ? undefined : "Configure git user.name and user.email."));
    if (offline || !snapshotReady || !planEntries.length) {
      checks.push(finding("Dotfiles", "dotfiles.software", "Software health", "skipped", offline ? "Offline mode" : "No bound software plan"));
    } else {
      const failed = health.results.filter(({ checks: checks2 }) => checks2.some(({ status: status2 }) => status2 === "missing"));
      const manual = health.results.filter(({ checks: checks2 }) => checks2.some(({ status: status2 }) => status2 === "manual"));
      const status = health.blockingFailures ? "error" : failed.length ? "warning" : "ok";
      checks.push(finding("Dotfiles", "dotfiles.software", "Software health", status, `${health.results.length - failed.length - manual.filter((row) => !failed.includes(row)).length} verified · ${failed.length} missing · ${manual.length} manual`, failed.length || manual.length ? "chc dotfiles env doctor" : undefined, failed.length ? `Missing: ${failed.map(({ id }) => id).join(", ")}` : undefined));
    }
  } catch {
    checks.push(finding("Dotfiles", "dotfiles.software", "Software health", "warning", "Health check failed", "chc dotfiles env doctor"));
  }
  return checks;
}
async function runDoctor({ offline = false } = {}, machine = createDotfilesSystem()) {
  const system = diagnosticSystem(machine);
  const entries = new Map((await readChcConfig(configKeys)).map((entry) => [entry.key, entry]));
  const installed = entries.get(cliSourceKey)?.installationStatus;
  const installation = !installed ? finding("CHC", "chc.installation", "Installation", "error", "Active installation could not be read", "chc config get chc.source") : finding("CHC", "chc.installation", "Installation", installed.bundlePresent ? "ok" : "error", `${installed.version} · ${installed.sourceKind}${installed.bundlePresent ? "" : " · Bundle missing"}`, installed.bundlePresent ? undefined : "chc update", `${installed.installDir}${installed.commit ? ` · ${installed.commit.slice(0, 12)}` : ""}${installed.dirty ? " · Dirty checkout" : ""}`);
  const [update, anki, obsidian, notion, toolkit, dotfiles] = await Promise.all([
    diagnoseUpdate(system, offline),
    diagnoseAnki(entries, offline, system),
    diagnoseObsidian(entries, offline, system),
    diagnoseNotion(entries, offline, system),
    (async () => {
      try {
        const release3 = await readToolkitRelease(join23(getCliRuntimeRoot(), "ai-toolkit"));
        return [
          finding("AI Toolkit", "toolkit.release", "Source release", "ok", release3.version),
          ...await diagnoseToolkit(release3, system)
        ];
      } catch {
        return [
          finding("AI Toolkit", "toolkit.release", "Source release", "error", "Release could not be read", "chc ai-toolkit status --details")
        ];
      }
    })(),
    diagnoseDotfiles(entries, offline, system)
  ]);
  const checks = [
    installation,
    finding("CHC", "chc.runtime", "Node.js", "ok", process.version),
    update,
    ...[
      ankiLocalUrlKey,
      ankiUrlKey,
      obsidianUrlKey,
      obsidianApiKey,
      notionTokenKey
    ].map((key2) => configFinding(key2, entries)),
    ...anki,
    obsidian,
    notion,
    ...toolkit,
    ...dotfiles,
    ...completionKeys.map((key2) => configFinding(key2, entries, "Shell"))
  ];
  const sensitive = [
    entries.get(ankiUrlKey)?.value,
    entries.get(ankiLocalUrlKey)?.value,
    entries.get(obsidianUrlKey)?.value,
    process.env.NOTION_TOKEN
  ].filter((value) => typeof value === "string" && !!value);
  const redact = (value) => sensitive.reduce((text3, secret) => text3.replaceAll(secret, "[configured value]"), redactSecrets(redactSelfUpdateText(value)));
  return checks.map(({ message: message2, detail, action, ...check3 }) => ({
    ...check3,
    message: redact(message2),
    ...detail ? { detail: redact(detail) } : {},
    ...action ? { action: redact(action) } : {}
  }));
}

// src/command/doctor-output.ts
var import_picocolors8 = __toESM(require_picocolors(), 1);
function formatDoctor(checks, options = {}) {
  const c5 = import_picocolors8.default.createColors(options.color ?? (process.stdout.isTTY === true && import_picocolors8.default.isColorSupported));
  const width = Math.max(20, Math.min(options.columns || process.stdout.columns || 100, 116));
  const nameWidth = Math.min(31, Math.max(16, ...checks.map(({ name }) => displayWidth(name))));
  const statusWidth = 9;
  const messageWidth = width - nameWidth - statusWidth - 6;
  const wide = messageWidth >= 20;
  const statuses2 = {
    ok: { label: "✓ OK", color: c5.green },
    update: { label: "↑ UPDATE", color: c5.cyan },
    warning: { label: "! WARN", color: c5.yellow },
    error: { label: "✕ FAIL", color: c5.red },
    skipped: { label: "○ SKIP", color: c5.dim }
  };
  const pad = (text3, columns) => text3 + " ".repeat(Math.max(0, columns - displayWidth(text3)));
  const lines = [c5.bold("CHC Doctor")];
  for (const group2 of doctorGroups) {
    const rows2 = checks.filter((check3) => check3.group === group2);
    if (!rows2.length)
      continue;
    lines.push("", c5.bold(c5.cyan(group2)));
    for (const check3 of rows2) {
      const status = statuses2[check3.status];
      const name = terminalText(check3.name);
      const message2 = terminalText(check3.message);
      if (wide) {
        const names = wrapTerminalText(name, nameWidth);
        const messages = wrapTerminalText(message2, messageWidth);
        for (let i4 = 0;i4 < Math.max(names.length, messages.length); i4++) {
          lines.push(`  ${pad(names[i4] ?? "", nameWidth)}  ${status.color(pad(i4 === 0 ? status.label : "", statusWidth))}  ${messages[i4] ?? ""}`.trimEnd());
        }
      } else {
        lines.push(...wrapTerminalText(name, width - 2).map((line) => `  ${c5.bold(line)}`));
        lines.push(...wrapTerminalText(`${status.label}  ${message2}`, width - 4).map((line, i4) => `    ${i4 === 0 ? status.color(line) : line}`));
      }
      if (options.details && check3.detail)
        lines.push(...wrapTerminalText(terminalText(check3.detail), width - 4).map((line) => c5.dim(`    ${line}`)));
      if (check3.action && ["error", "warning", "update"].includes(check3.status))
        lines.push(...wrapTerminalText(`→ ${terminalText(check3.action)}`, width - 4).map((line) => `    ${c5.dim(line)}`));
    }
  }
  const summary = summarizeDoctor(checks);
  const counts = [
    `${summary.ok} passed`,
    ...summary.update ? [`${summary.update} update${summary.update === 1 ? "" : "s"}`] : [],
    ...summary.warning ? [`${summary.warning} warning${summary.warning === 1 ? "" : "s"}`] : [],
    ...summary.error ? [`${summary.error} failed`] : [],
    ...summary.skipped ? [`${summary.skipped} skipped`] : []
  ];
  lines.push("", c5.dim("─".repeat(width)));
  lines.push(...wrapTerminalText(counts.join(" · "), width).map(c5.bold));
  return lines.join(`
`);
}

// src/command/doctor.command.ts
var doctorCommand = defineCommand({
  meta: {
    name: "doctor",
    description: "Check CHC configuration, connections, updates and installed Toolkit plugins."
  },
  args: {
    ...cliContractArgs,
    details: {
      type: "boolean",
      description: "Show additional diagnostic details"
    },
    offline: {
      type: "boolean",
      description: "Skip network connection and remote update checks"
    }
  },
  run: ({ args }) => runObservedCliCommand(args, { command: "doctor" }, async (scope) => {
    try {
      const checks = await withToolkitProgress(process.stdout.isTTY === true && !scope.context.json && !scope.context.quiet, "Checking CHC health", () => runDoctor({ offline: args.offline }));
      const summary = summarizeDoctor(checks);
      const exitCode = summary.error ? 1 : 0;
      if (scope.context.json)
        writeJsonValue(processOutput, {
          ok: exitCode === 0,
          command: "doctor",
          result: { summary, checks }
        });
      else if (scope.context.quiet) {
        for (const check3 of checks.filter(({ status }) => status === "error"))
          processOutput.stderr.write(`${check3.name}: ${check3.message}
`);
      } else {
        writeHumanStatus(scope.context, processOutput, formatDoctor(checks, { details: args.details }));
      }
      process.exitCode = exitCode;
    } catch {
      const error = createCliError("invalid_option", "CHC Doctor could not complete the diagnostic checks.");
      scope.fail(error);
      writeCommandError(scope.context, processOutput, error);
      process.exitCode = error.exitCode;
    }
  })
});

// src/command/dotfiles.command.ts
import { lstat as lstat7 } from "node:fs/promises";
import { join as join26 } from "node:path";

// src/domain/dotfiles/notion-sync.ts
var groups = ["software", "toolsets", "hosts"];
var uuid = (s2) => s2.replaceAll("-", "").toLowerCase();
var fieldSchema = {
  software: {
    Name: "title",
    Kind: "select",
    State: "select",
    "Software Kind": "select",
    "Health Config": "rich_text",
    Homepage: "url",
    GitHub: "rich_text",
    Checks: "rich_text",
    Doctor: "select",
    Runtime: "rich_text",
    Guidance: "rich_text",
    ...Object.fromEntries(["Linux", "Darwin", "Windows"].flatMap((p2) => [
      ["Install", "select"],
      ["Package", "rich_text"],
      ["Guidance", "rich_text"],
      ["Owner", "select"],
      ["Handler", "select"],
      ["Config", "rich_text"]
    ].map(([field, type]) => [`${p2} ${field}`, type]))),
    ...Object.fromEntries(["Linux", "Darwin", "Windows"].map((p2) => [`Aliases ${p2}`, "rich_text"]))
  },
  toolsets: { Name: "title", State: "select", Software: "relation" },
  hosts: {
    Name: "title",
    ID: "rich_text",
    State: "select",
    OS: "select",
    Aliases: "rich_text",
    Purpose: "rich_text",
    Shell: "rich_text",
    Terminal: "rich_text",
    Toolsets: "relation",
    Tools: "relation",
    Exclude: "relation"
  }
};
function checkSchema(group2, schema) {
  for (const [field, type] of Object.entries(fieldSchema[group2]))
    if (schema.properties?.[field]?.type !== type)
      throw new Error(`${group2}.${field}: expected Notion ${type} field. See docs/dotfiles/notion-schema.md.`);
}
function value(page, field) {
  const p2 = page.properties[field];
  if (!p2)
    return "";
  switch (p2.type) {
    case "title":
    case "rich_text":
      return (p2[p2.type] ?? []).map((t3) => t3.plain_text ?? t3.text?.content ?? "").join("");
    case "select":
      return p2.select?.name ?? "";
    case "status":
      return p2.status?.name ?? "";
    case "url":
      return p2.url ?? "";
    default:
      throw new Error(`${page.id}.${field}: unsupported ${p2.type}`);
  }
}
var lines = (s2) => s2.split(/[\n,]/).map((s3) => s3.trim()).filter(Boolean);
function stableList(previous, next) {
  const members = new Set(next);
  return [
    ...previous.filter((x3) => members.delete(x3)),
    ...Array.from(members).sort()
  ];
}
function sortedRecord(previous, next) {
  return Object.fromEntries(stableList(Object.keys(previous), Object.keys(next)).map((k2) => [
    k2,
    next[k2]
  ]));
}
function advanced(raw, schema, where) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`${where}: invalid JSON`);
  }
  const envelope = safeParse(strictObject({ version: literal(1), value: schema }), parsed);
  if (!envelope.success)
    throw new Error(`${where}: ${envelope.issues.map((i4) => i4.message).join("; ")}`);
  return envelope.output.value;
}
async function readNotion(client) {
  const schemas = {};
  const pages = {};
  for (const group2 of groups) {
    const id = client.config.sources[group2];
    schemas[group2] = await client.metadata(id);
    pages[group2] = await client.pages(id);
  }
  return { schemas, pages };
}
function normalizeNotion(read, current, previous) {
  const next = {
    tools: {},
    runtime_tools: {},
    toolsets: {},
    hosts: {}
  };
  const identities = {};
  const retired = [];
  const lookup = {
    software: new Map,
    toolsets: new Map,
    hosts: new Map
  };
  const allPages = new Set;
  for (const group2 of groups) {
    checkSchema(group2, read.schemas[group2]);
    const entries = {};
    identities[group2] = entries;
    const keys = new Set;
    const pages = new Set;
    for (const page of read.pages[group2]) {
      const id = uuid(page.id);
      if (!/^[a-f0-9]{32}$/.test(id))
        throw new Error(`${group2}: invalid page UUID`);
      const canonicalPage = id.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
      if (allPages.has(id))
        throw new Error(`${group2}: duplicate page ID ${canonicalPage}`);
      allPages.add(id);
      if (pages.has(id))
        throw new Error(`${group2}: duplicate page ID ${page.id}`);
      pages.add(id);
      const state = value(page, "State");
      if (!["active", "draft", "retired"].includes(state))
        throw new Error(`${page.id}: invalid State ${state}`);
      const key2 = value(page, group2 === "hosts" ? "ID" : "Name").trim();
      const priorEntry = Object.entries(previous.identities[group2] ?? {}).find(([p2]) => uuid(p2) === id)?.[1];
      if (state === "draft") {
        if (priorEntry?.state === "retired")
          entries[canonicalPage] = priorEntry;
        if (priorEntry?.state === "active")
          throw new Error(`${group2}:${priorEntry.key} changed from published to draft; retirement must be explicit`);
        continue;
      }
      if (!/^[a-z0-9]+[a-z0-9.-]*$/.test(key2))
        throw new Error(`${page.id}: invalid stable key ${key2}`);
      if (keys.has(key2))
        throw new Error(`${group2}: duplicate stable key ${key2}`);
      keys.add(key2);
      if (priorEntry && priorEntry.key !== key2 && !previous.identityMigrations.some((m3) => m3.group === group2 && uuid(m3.page) === id && m3.from === priorEntry.key && m3.to === key2))
        throw new Error(`${page.id}: identity ${priorEntry.key} -> ${key2} needs reviewed identityMigrations`);
      if (state === "retired") {
        entries[canonicalPage] = { key: key2, state: "retired" };
        if (priorEntry?.state !== "retired")
          retired.push(`${group2}:${key2}`);
        continue;
      }
      if (priorEntry?.state === "retired")
        throw new Error(`${group2}:${key2}: retired page cannot reactivate without reviewed migration`);
      entries[canonicalPage] = { key: key2, state: "active" };
      lookup[group2].set(id, key2);
    }
    for (const [page, old] of Object.entries(previous.identities[group2] ?? {})) {
      if (old.state === "active" && !pages.has(uuid(page)))
        throw new Error(`${group2}:${old.key} (${page}) disappeared or is not visible; refusing removal`);
      if (old.state === "retired" && !pages.has(uuid(page)))
        entries[page] = old;
    }
  }
  function relations(page, field, group2, old) {
    const p2 = page.properties[field];
    if (p2?.type !== "relation" || p2.has_more)
      throw new Error(`${page.id}.${field}: incomplete relation`);
    const refs = (p2.relation ?? []).map((r4) => {
      const id = lookup[group2].get(uuid(r4.id));
      if (!id)
        throw new Error(`${page.id}.${field}: dangling/inactive relation ${r4.id}`);
      return id;
    });
    return stableList(old, refs);
  }
  for (const page of read.pages.software) {
    const id = lookup.software.get(uuid(page.id));
    if (!id)
      continue;
    const classification = value(page, "Kind");
    const kind2 = value(page, "Software Kind");
    const raw = value(page, "Health Config");
    if (!raw)
      throw new Error(`${id}: Health Config is required; legacy exporter is lossy`);
    const health = advanced(raw, healthSchema, `${id}.Health Config`);
    const checks = lines(value(page, "Checks"));
    const doctor = value(page, "Doctor");
    const automatic = health.checks.filter((c5) => c5.type === "command").map((c5) => [c5.command, ...c5.args].join(" "));
    if (checks.length && JSON.stringify([...checks].sort()) !== JSON.stringify([...automatic].sort()))
      throw new Error(`${id}: Checks conflicts with Health Config`);
    const severity = doctor === "required" ? "blocking" : doctor;
    if (doctor && doctor !== "manual" && severity !== health.severity)
      throw new Error(`${id}: Doctor conflicts with Health Config`);
    if (doctor === "manual" && health.mode !== "manual")
      throw new Error(`${id}: Doctor conflicts with health mode`);
    const common2 = {
      homepage: value(page, "Homepage"),
      ...value(page, "GitHub") ? { github: value(page, "GitHub") } : {},
      kind: kind2,
      health
    };
    if (classification === "runtime")
      next.runtime_tools[id] = {
        ...common2,
        runtime: value(page, "Runtime"),
        owner: "runtime",
        guidance: value(page, "Guidance")
      };
    else if (classification === "package") {
      const platforms = {};
      const aliases = {};
      for (const [os2, prefix] of [
        ["linux", "Linux"],
        ["darwin", "Darwin"],
        ["windows", "Windows"]
      ]) {
        const install = value(page, `${prefix} Install`);
        const fields = [
          "Package",
          "Guidance",
          "Owner",
          "Handler",
          "Config"
        ].map((f4) => value(page, `${prefix} ${f4}`));
        if (!install) {
          if (fields.some(Boolean))
            throw new Error(`${id}.${prefix}: config without Install`);
          continue;
        }
        const [pkg, guidance, owner2, handler, config] = fields;
        platforms[os2] = {
          install,
          package: pkg,
          owner: owner2,
          ...guidance ? { guidance } : {},
          ...handler ? { handler } : {},
          ...config ? advanced(config, platformConfigSchema, `${id}.${prefix} Config`) : {}
        };
        const items = lines(value(page, `Aliases ${prefix}`));
        if (items.length)
          aliases[os2] = stableList(current.tools[id]?.aliases[os2] ?? [], items);
      }
      next.tools[id] = { ...common2, aliases, platforms };
    } else
      throw new Error(`${id}: invalid Kind ${classification}`);
  }
  for (const page of read.pages.toolsets) {
    const id = lookup.toolsets.get(uuid(page.id));
    if (id)
      next.toolsets[id] = relations(page, "Software", "software", current.toolsets[id] ?? []);
  }
  for (const page of read.pages.hosts) {
    const id = lookup.hosts.get(uuid(page.id));
    if (!id)
      continue;
    const old = current.hosts[id];
    next.hosts[id] = {
      aliases: stableList(old?.aliases ?? [], lines(value(page, "Aliases"))),
      os: value(page, "OS"),
      ...value(page, "Purpose") ? { purpose: value(page, "Purpose") } : {},
      shell: value(page, "Shell"),
      terminal: value(page, "Terminal"),
      toolsets: relations(page, "Toolsets", "toolsets", old?.toolsets ?? []),
      tools: relations(page, "Tools", "software", old?.tools ?? []),
      exclude: relations(page, "Exclude", "software", old?.exclude ?? [])
    };
  }
  for (const [group2, old, now] of [
    [
      "software",
      { ...current.tools, ...current.runtime_tools },
      { ...next.tools, ...next.runtime_tools }
    ],
    ["toolsets", current.toolsets, next.toolsets],
    ["hosts", current.hosts, next.hosts]
  ])
    for (const key2 of Object.keys(old)) {
      const renamed = previous.identityMigrations.some((m3) => m3.group === group2 && m3.from === key2 && (m3.to in now));
      if (!(key2 in now) && !renamed && !retired.includes(`${group2}:${key2}`))
        throw new Error(`${group2}:${key2}: published key disappeared without explicit retirement`);
    }
  const catalog = validateCatalog(next);
  catalog.tools = sortedRecord(current.tools, catalog.tools);
  catalog.runtime_tools = sortedRecord(current.runtime_tools, catalog.runtime_tools);
  catalog.toolsets = sortedRecord(current.toolsets, catalog.toolsets);
  catalog.hosts = sortedRecord(current.hosts, catalog.hosts);
  return { catalog, identities, retired };
}
var canonical = (value2) => JSON.stringify(value2, (_key, val) => val && typeof val === "object" && !Array.isArray(val) ? Object.fromEntries(Object.keys(val).sort().map((k2) => [k2, val[k2]])) : val);
function candidateSnapshot(normalized, previous, existing) {
  const docs = [
    { tools: normalized.catalog.tools },
    { runtime_tools: normalized.catalog.runtime_tools },
    { toolsets: normalized.catalog.toolsets },
    { hosts: normalized.catalog.hosts }
  ];
  const old = parseCatalog(existing);
  const oldDocs = [
    { tools: old.tools },
    { runtime_tools: old.runtime_tools },
    { toolsets: old.toolsets },
    { hosts: old.hosts }
  ];
  const files = {};
  GENERATED_FILES.forEach((f4, i4) => {
    const old2 = JSON.parse(JSON.stringify(oldDocs[i4]));
    const next = JSON.parse(JSON.stringify(docs[i4]));
    files[f4] = canonical(old2) === canonical(next) ? existing[f4] : $stringify(next, { lineWidth: 0 });
  });
  const hasChanges = GENERATED_FILES.some((f4) => files[f4] !== existing[f4]) || canonical(normalized.identities) !== canonical(previous.identities) || previous.alignmentReviewed && previous.generation === 0;
  const manifest = {
    ...previous,
    generation: previous.generation + (hasChanges ? 1 : 0),
    identities: normalized.identities,
    files: Object.fromEntries(GENERATED_FILES.map((f4) => [f4, digest(files[f4])]))
  };
  const stableIdentities = Object.fromEntries(groups.map((g4) => [
    g4,
    Object.fromEntries(Object.entries(manifest.identities[g4]).sort(([a4], [b5]) => a4.localeCompare(b5)))
  ]));
  manifest.identities = stableIdentities;
  files[MANIFEST] = `${JSON.stringify(manifest, null, 2)}
`;
  return {
    files,
    manifest,
    retired: normalized.retired,
    hasChanges
  };
}

// src/infra/dotfiles/tooling.ts
import { mkdir as mkdir13, mkdtemp as mkdtemp3, rm as rm8, writeFile as writeFile9 } from "node:fs/promises";
import { tmpdir as tmpdir2 } from "node:os";
import { delimiter as delimiter2, join as join24 } from "node:path";
async function ensureDotfilesTools(system, report = () => {}) {
  const bin = join24(system.home, ".local/bin");
  await mkdir13(bin, { recursive: true });
  process.env.PATH = `${bin}${delimiter2}${process.env.PATH ?? ""}`;
  const tools = [];
  for (const tool of ["chezmoi", "mise"]) {
    report({ type: "tool_check", tool });
    const existing = await system.which(tool);
    let installer;
    if (!existing) {
      installer = system.os === "windows" ? "winget" : await system.which("brew") ? "Homebrew" : "official installer";
      report({ type: "tool_install", tool, installer });
      if (system.os === "windows") {
        await checkedRun(system, "winget", [
          "install",
          "--exact",
          "--id",
          tool === "chezmoi" ? "twpayne.chezmoi" : "jdx.mise",
          "--scope",
          "user",
          "--accept-source-agreements",
          "--accept-package-agreements",
          "--disable-interactivity"
        ]);
      } else if (installer === "Homebrew")
        await checkedRun(system, "brew", ["install", tool]);
      else {
        const temp = await mkdtemp3(join24(tmpdir2(), "chc-tooling-"));
        try {
          const response = await system.fetch(tool === "chezmoi" ? "https://get.chezmoi.io" : "https://mise.run", { signal: AbortSignal.timeout(60000) });
          if (!response.ok)
            throw new Error(`Cannot download official ${tool} installer`);
          const script = join24(temp, "install.sh");
          await writeFile9(script, new Uint8Array(await response.arrayBuffer()), {
            mode: 384
          });
          await checkedRun(system, "sh", [script, ...tool === "chezmoi" ? ["-b", bin] : []], {
            env: {
              ...process.env,
              HOME: system.home,
              MISE_INSTALL_PATH: join24(bin, "mise")
            }
          });
        } finally {
          await rm8(temp, { recursive: true, force: true });
        }
      }
    }
    const path = existing ?? await system.which(tool);
    if (!path)
      throw new Error(`${tool} installation finished but its user launcher is not on PATH. Open a new terminal and rerun chc dotfiles init.`);
    let version;
    try {
      const result = await system.run(tool, ["--version"]);
      if (result.code === 0)
        version = result.stdout.trim().split(/\r?\n/)[0]?.slice(0, 200) || undefined;
    } catch {}
    const preparation = {
      tool,
      path,
      status: existing ? "reused" : "installed",
      version,
      installer
    };
    report({ type: "tool_ready", preparation });
    tools.push(preparation);
  }
  return tools;
}

// src/infra/dotfiles/transaction.ts
import { randomUUID as randomUUID6 } from "node:crypto";
import { lstat as lstat6, mkdir as mkdir14, open as open2, readFile as readFile21, rename as rename7, rm as rm9 } from "node:fs/promises";
import { join as join25 } from "node:path";
var allowed = [...GENERATED_FILES, MANIFEST];
async function durableWrite(path, text3) {
  const f4 = await open2(path, "wx", 384);
  try {
    await f4.writeFile(text3);
    await f4.sync();
  } finally {
    await f4.close();
  }
}
async function withSourceLock(source, fn) {
  const path = join25(source, "dotfiles/notion/.sync-lock");
  const owner2 = JSON.stringify({ pid: process.pid, nonce: randomUUID6() });
  try {
    await mkdir14(path);
  } catch (e2) {
    if (e2.code !== "EEXIST")
      throw e2;
    const info = await lstat6(path);
    if (!info.isDirectory() || info.isSymbolicLink())
      throw new Error(`Unsafe source lock: ${path}`);
    const oldOwner = await readFile21(join25(path, "owner.json"), "utf8");
    const old = JSON.parse(oldOwner);
    let alive = true;
    try {
      process.kill(old.pid, 0);
    } catch (e3) {
      if (e3.code === "ESRCH")
        alive = false;
    }
    if (alive)
      throw new Error(`Notion source is busy (PID ${old.pid}). Do not remove an active writer's lock.`);
    const claim = join25(path, "takeover");
    try {
      await mkdir14(claim);
    } catch {
      throw new Error("Another process is checking a stale source lock; retry later.");
    }
    if (await readFile21(join25(path, "owner.json"), "utf8") !== oldOwner) {
      await rm9(claim, { recursive: true });
      throw new Error("Source lock changed during stale-lock recovery; retry later.");
    }
    const stale = `${path}.stale-${randomUUID6()}`;
    await rename7(path, stale);
    try {
      await mkdir14(path);
    } catch (error) {
      await rm9(stale, { recursive: true, force: true });
      throw error;
    }
    await rm9(stale, { recursive: true });
  }
  await durableWrite(join25(path, "owner.json"), owner2);
  try {
    return await fn();
  } finally {
    if (await readOptional(join25(path, "owner.json")) === owner2)
      await rm9(path, { recursive: true });
  }
}
async function recoverTransaction(source) {
  const dir = join25(source, TRANSACTION);
  let info;
  try {
    info = await lstat6(dir);
  } catch (e2) {
    if (e2.code === "ENOENT")
      return false;
    throw e2;
  }
  if (!info.isDirectory() || info.isSymbolicLink())
    throw new Error(`Unsafe transaction directory: ${dir}`);
  const j = JSON.parse(await readFile21(join25(dir, "journal.json"), "utf8"));
  if (j.version !== 1 || j.items.length !== allowed.length || j.items.some((it, i4) => it.path !== allowed[i4] || !/^[a-f0-9]{64}$/.test(it.before) || !/^[a-f0-9]{64}$/.test(it.after)))
    throw new Error(`Invalid recovery material; inspect ${dir}`);
  const backups = {};
  for (const [i4, item] of j.items.entries()) {
    const old = await readFile21(join25(dir, `${i4}.before`), "utf8");
    if (digest(old) !== item.before)
      throw new Error(`Backup digest mismatch; preserve ${dir}`);
    backups[item.path] = old;
    const current = await readOptional(join25(source, item.path));
    if (current === undefined || ![item.before, item.after].includes(digest(current)))
      throw new Error(`Recovery conflicts with local edits to ${item.path}; preserve and inspect ${dir}`);
  }
  const catalog = parseCatalog(backups);
  const m3 = validateManifest(JSON.parse(backups[MANIFEST]));
  validateSnapshotReferences(catalog, m3);
  for (const f4 of GENERATED_FILES)
    if (m3.files[f4] !== digest(backups[f4]))
      throw new Error(`Previous generation is invalid; inspect ${dir}`);
  for (const [i4, item] of j.items.entries()) {
    if ((await lstat6(join25(source, item.path))).isSymbolicLink())
      throw new Error(`Recovery target is linked: ${item.path}`);
    const target = join25(source, item.path);
    const temp = `${target}.restore-${randomUUID6()}`;
    await durableWrite(temp, backups[item.path]);
    try {
      await rename7(temp, target);
    } finally {
      await rm9(temp, { force: true });
    }
  }
  await rm9(dir, { recursive: true });
  return true;
}
async function publishSnapshot(source, files, baseline, fault) {
  if (Object.keys(files).sort().join() !== [...allowed].sort().join())
    throw new Error("Publication outside generated-file allowlist");
  const dir = join25(source, TRANSACTION);
  await mkdir14(dir, { mode: 448 });
  const journal = { version: 1, items: [] };
  let ready = false;
  try {
    for (const [i4, path] of allowed.entries()) {
      const before = await readFile21(join25(source, path), "utf8");
      if (before !== baseline[path])
        throw new Error(`Source changed since review: ${path}`);
      if ((await lstat6(join25(source, path))).isSymbolicLink())
        throw new Error(`Linked generated target: ${path}`);
      await durableWrite(join25(dir, `${i4}.before`), before);
      await durableWrite(join25(dir, `${i4}.after`), files[path]);
      journal.items.push({
        path,
        before: digest(before),
        after: digest(files[path])
      });
    }
    await durableWrite(join25(dir, "journal.json"), JSON.stringify(journal));
    ready = true;
    for (const [i4, path] of allowed.entries()) {
      if (await readFile21(join25(source, path), "utf8") !== baseline[path])
        throw new Error(`Concurrent source edit: ${path}`);
      fault?.(i4);
      await rename7(join25(dir, `${i4}.after`), join25(source, path));
    }
    await rm9(dir, { recursive: true });
  } catch (error) {
    if (ready) {
      try {
        await recoverTransaction(source);
      } catch (recovery) {
        throw new Error(`Publication failed and recovery needs attention: ${String(recovery)}. Backups: ${dir}`);
      }
    } else
      await rm9(dir, { recursive: true });
    throw error;
  }
}

// src/command/dotfiles-output.ts
var import_picocolors9 = __toESM(require_picocolors(), 1);
import { stripVTControlCharacters as stripVTControlCharacters2 } from "node:util";
var defaultDeps6 = {
  output: processOutput,
  isOutputTty: () => process.stdout.isTTY === true,
  isColorSupported: () => import_picocolors9.default.isColorSupported,
  columns: () => process.stdout.columns ?? 100
};
var text3 = (value2) => stripVTControlCharacters2(value2).replaceAll(/\p{Cc}/gu, (character) => character === `
` ? character : "");
var count = (amount, noun) => `${amount} ${noun}${amount === 1 ? "" : "s"}`;
var graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });
function width(value2) {
  let size = 0;
  for (const { segment } of graphemes.segment(value2)) {
    if (/^\p{Mark}+$/u.test(segment))
      continue;
    const code = segment.codePointAt(0) ?? 0;
    size += /\p{Extended_Pictographic}/u.test(segment) || code >= 4352 && (code <= 4447 || code >= 11904 && code <= 42191 || code >= 44032 && code <= 55203 || code >= 63744 && code <= 64255 || code >= 65040 && code <= 65376 || code >= 131072) ? 2 : 1;
  }
  return size;
}
function wrap(value2, columns) {
  const lines2 = [];
  let line = "";
  for (const { segment } of graphemes.segment(value2)) {
    if (line && width(line + segment) > columns) {
      const boundary = [...line.matchAll(/[ ,/\\]/gu)].at(-1);
      const cut = boundary && boundary.index >= line.length / 2 ? boundary.index + 1 : line.length;
      lines2.push(line.slice(0, cut));
      line = line.slice(cut);
    }
    line += segment;
  }
  lines2.push(line);
  return lines2;
}
function createDotfilesRenderer(context, command, deps = defaultDeps6) {
  const human = !context.json && !context.quiet;
  const c5 = import_picocolors9.default.createColors(deps.isOutputTty() && deps.isColorSupported());
  const columns = Math.max(40, Math.min(100, deps.columns?.() ?? 100));
  let started = false;
  const tone = (value2, style) => ({ success: c5.green, warning: c5.yellow, error: c5.red, muted: c5.dim })[style](value2);
  const write = (line = "") => {
    if (human)
      deps.output.stdout.write(`${line}
`);
  };
  const start = () => {
    if (started || !human)
      return;
    started = true;
    write(`${c5.bold(c5.cyan("◆ CthuTool"))}  ${c5.dim(`dotfiles › ${command.replaceAll(" ", " › ")}`)}`);
  };
  const section = (title) => {
    start();
    write(c5.dim("│"));
    write(`${c5.cyan("◇")} ${c5.bold(text3(title))}`);
  };
  const row = (label, value2, style) => {
    const lines2 = text3(value2).split(`
`).flatMap((line) => wrap(line, columns - 18));
    for (const [index, line] of lines2.entries())
      write(`${c5.dim("│")}  ${c5.dim((index === 0 ? text3(label) : "").padEnd(13))}  ${style ? tone(line, style) : line}`);
  };
  const item = (label, value2, style = "muted") => {
    const symbol2 = { success: "✓", warning: "!", error: "✗", muted: "·" }[style];
    write(`${c5.dim("│")}  ${tone(symbol2, style)} ${c5.bold(text3(label))}${value2 ? `  ${tone(text3(value2), style)}` : ""}`);
  };
  const finish = (message2, style = "success") => {
    write(c5.dim("│"));
    write(`${c5.dim("└")} ${tone(`${style === "success" ? "✓" : style === "error" ? "✗" : "!"} ${message2}`, style)}`);
  };
  const next = (commands) => {
    section("Next steps");
    for (const [index, value2] of commands.entries())
      row(`${index + 1}.`, value2);
  };
  const profile = (plan) => {
    row("Host", plan.host);
    row("Platform", plan.os);
    row("Shell", plan.shell);
    row("Terminal", plan.terminal);
    row("Toolsets", plan.toolsets.join(", ") || "none");
    const packages = plan.entries.filter((e2) => e2.classification === "package").length;
    row("Software", `${packages} packages · ${plan.entries.length - packages} runtimes · ${plan.skipped.length} unsupported`);
  };
  const alignment = (reviewed) => row("Alignment", reviewed ? "reviewed" : "review required before Notion publication", reviewed ? "success" : "warning");
  const sync = (result, pull) => {
    section(pull ? "Notion publication" : "Notion comparison");
    row("Source", result.source);
    row("Generation", String(result.generation));
    alignment(result.alignmentReviewed);
    row("Changes", `${result.changes.length} files · ${result.retired.length} retirements`);
    if (result.changes.length) {
      section(result.published ? "Published files" : "Changed files");
      for (const change of result.changes)
        item(change.path, "", "warning");
    }
    if (!pull) {
      for (const change of result.changes) {
        section(change.path);
        row("Published", "--- local snapshot", "error");
        for (const line of change.before.trimEnd().split(`
`))
          row("", line, "error");
        row("Notion", "+++ candidate snapshot", "success");
        for (const line of change.after.trimEnd().split(`
`))
          row("", line, "success");
      }
    }
    if (result.retired.length) {
      section("Retirements requiring acknowledgement");
      for (const key2 of result.retired)
        item(key2, "--allow-retire", "warning");
    }
    if (result.published)
      next(["git diff -- dotfiles/data dotfiles/notion/manifest.json"]);
    else if (result.hasChanges) {
      if (!result.alignmentReviewed) {
        section("Before publication");
        row("Review", "docs/dotfiles/reconciliation.md", "warning");
      } else
        next([
          `chc dotfiles notion pull${result.retired.length ? ` --allow-retire ${result.retired.join(",")}` : ""}`
        ]);
    }
    finish(result.published ? "Snapshot published locally; ready for Git review" : result.hasChanges ? "Differences found; review before publication" : "Notion and the local snapshot match", result.hasChanges && !result.published ? "warning" : "success");
  };
  const renderers = {
    init(result) {
      section("Host profile");
      profile(result.plan);
      row("Source", result.source);
      row("Binding", result.configFile);
      if (result.previousConfigBackup)
        row("Backup", result.previousConfigBackup);
      if (result.legacyHint)
        row("Previous host", result.legacyHint);
      if (result.adoption) {
        section("Imported home files");
        for (const op of result.adoption.operations)
          item(op.target, op.command, "success");
        row("Review", "git diff -- dotfiles/home");
      }
      next(result.next);
      finish("Host binding saved");
    },
    "env setup"(result) {
      section("dryRun" in result ? "Software plan · dry run" : "Software setup");
      profile(result.plan);
      if ("dryRun" in result) {
        row("Source", result.source);
        section("Installation plan");
        for (const entry of result.plan.entries) {
          const policy = entry.platform;
          const owner2 = entry.classification === "runtime" ? "runtime" : policy?.owner;
          item(entry.id, `${owner2 === "dot" ? `${policy?.install} · ${policy?.package}` : `managed by ${owner2}`} · ${entry.provenance}`);
          const guidance = policy?.guidance ?? ("guidance" in entry.software ? entry.software.guidance : undefined);
          if (guidance)
            row("", guidance);
        }
      } else {
        section("Results");
        for (const entry of result.results) {
          const style = entry.status === "failed" ? "error" : ["installed", "available"].includes(entry.status) ? "success" : "warning";
          item(entry.id, entry.status, style);
          if ("detail" in entry && entry.detail)
            row("", entry.detail);
        }
        row("Summary", Object.entries(result.results.reduce((counts, r4) => {
          counts[r4.status] = (counts[r4.status] ?? 0) + 1;
          return counts;
        }, {})).map(([status, count2]) => `${count2} ${status}`).join(" · ") || "No software selected");
      }
      if (result.plan.skipped.length) {
        section("Unsupported software");
        for (const entry of result.plan.skipped)
          item(entry.id, `${entry.reason} · ${entry.provenance}`, "warning");
      }
      if ("dryRun" in result) {
        next([`chc dotfiles env setup --host ${result.plan.host}`]);
        finish("Preview complete; no installers ran");
      } else {
        next([
          "chc dotfiles env doctor",
          "chc dotfiles config diff",
          "mise install"
        ]);
        finish(result.blockingFailures ? `Setup finished with ${count(result.blockingFailures, "failure")}` : "Software setup complete; review manual and runtime actions above", result.blockingFailures ? "error" : "success");
      }
    },
    "env doctor"(result) {
      section("Machine");
      row("Source", result.source);
      row("Host", result.host ?? "unbound");
      if (result.bindingIssue)
        item("Host binding", result.bindingIssue, "warning");
      section("Prerequisites");
      for (const p2 of result.prerequisites)
        item(p2.command, p2.available ? "available" : "missing", p2.available ? "success" : "warning");
      section("Git identity · read only");
      row("Name", result.gitIdentity.name || "not configured");
      row("Email", result.gitIdentity.email || "not configured");
      if (result.results.length)
        section("Software health");
      for (const entry of result.results) {
        const missing = entry.checks.some((check3) => check3.status === "missing");
        const manual = entry.checks.some((check3) => check3.status === "manual");
        item(entry.id, `${missing ? "missing" : manual ? "manual check" : "ready"} · ${entry.severity}`, missing ? entry.severity === "blocking" ? "error" : "warning" : manual ? "warning" : "success");
        for (const check3 of entry.checks)
          row("", `${check3.status} · ${check3.type} · ${check3.detail}`);
        if (entry.guidance)
          row("", entry.guidance);
      }
      const attention = !!result.bindingIssue || result.prerequisites.some((p2) => !p2.available) || result.results.some((r4) => r4.checks.some((c6) => c6.status !== "ok"));
      finish(result.blockingFailures ? `${count(result.blockingFailures, "blocking software failure")}` : attention ? "Checks complete; review items above" : "All checked software is ready", result.blockingFailures ? "error" : attention ? "warning" : "success");
    },
    "config add"(result) {
      section("Imported home files");
      row("Source", result.source);
      for (const op of result.operations)
        item(op.target, `chezmoi ${op.command}`, "success");
      section("Private backups");
      for (const backup of result.backups)
        if (backup)
          row("Backup", backup);
      next(["git diff -- dotfiles/home", "chc dotfiles config diff"]);
      finish("Source updated; ready for review");
    },
    "config diff"(result) {
      section("Home configuration differences");
      if (result.output.trim()) {
        write();
        if (human)
          deps.output.stdout.write(result.output.endsWith(`
`) ? result.output : `${result.output}
`);
        next([
          "chc dotfiles config add <home-path...>",
          "chc dotfiles config apply"
        ]);
        finish("Differences found", "warning");
      } else
        finish("Home files match the rendered configuration");
    },
    "config apply"(result) {
      section("Home configuration");
      row("Host", result.host);
      row("Source", result.source);
      row("Conflict mode", result.interactive ? "native chezmoi prompts" : "noninteractive preflight");
      next(["chc dotfiles config diff", "mise install"]);
      finish("chezmoi apply completed; check diff for any skipped files");
    },
    "notion auth"() {
      section("Notion credentials");
      row("Token source", "NOTION_TOKEN environment variable");
      row("Access", "software, toolsets and hosts verified");
      next(["chc dotfiles notion diff"]);
      finish("Notion access verified");
    },
    "notion validate"(result) {
      section("Published snapshot · offline");
      row("Source", result.source);
      row("Model", `v${result.modelVersion}`);
      alignment(result.alignmentReviewed);
      section(`Published hosts · ${result.hosts.length}`);
      for (const host of result.hosts)
        item(host, "", "success");
      finish("Snapshot structure, digests and references are valid");
    },
    "notion diff": (result) => sync(result, false),
    "notion pull": (result) => sync(result, true)
  };
  return {
    start,
    progress(event) {
      if (!human)
        return;
      switch (event.type) {
        case "environment":
          section("Environment");
          row("Platform", `${event.os}/${event.arch}${event.wsl ? " · WSL" : ""}`);
          row("Node", event.node);
          break;
        case "tool_check":
          item(event.tool, "checking…");
          break;
        case "tool_install":
          item(event.tool, `missing · installing with ${event.installer}…`, "warning");
          break;
        case "tool_ready": {
          const tool = event.preparation;
          item(tool.tool, tool.status, "success");
          row("Version", tool.version ?? "unavailable");
          row("Executable", tool.path);
          break;
        }
        case "phase":
          section(event.title);
          if (event.detail)
            row("Status", event.detail);
          break;
      }
    },
    result(name, result) {
      if (human)
        renderers[name](result);
    }
  };
}

// src/command/dotfiles.command.ts
var sourceArg = {
  source: {
    type: "string",
    description: "Explicit CthuTool configuration source checkout"
  }
};
var hostArg = {
  host: {
    type: "string",
    description: "Canonical published host (this invocation only; init saves binding)"
  }
};
var defaultConfig = {
  async selectHost(ids) {
    if (!ids.length)
      throw new Error("No compatible published hosts. Define/activate in Notion, publish reviewed snapshot, update checkout, then init.");
    const r4 = await select({
      message: "Bind this machine to a published host",
      options: ids.map((id) => ({ value: id, label: id }))
    });
    return isCancel(r4) ? undefined : r4;
  },
  async chooseFiles(paths) {
    if (!paths.length)
      return [];
    const r4 = await multiselect({
      message: "Select files to import (templates open the chezmoi merge tool; none applies automatically)",
      options: paths.map((p2) => ({ value: p2, label: p2 })),
      required: false
    });
    return isCancel(r4) ? [] : r4;
  }
};
function createDotfilesCommand(overrides = {}) {
  const deps = {
    system: createDotfilesSystem(),
    config: defaultConfig,
    isTty: () => process.stdin.isTTY === true,
    ...overrides
  };
  function leaf(name, description2, extra, action) {
    return defineCommand({
      meta: { name: name.split(" ").at(-1), description: description2 },
      args: { ...cliContractArgs, ...extra },
      async run({ args, rawArgs }) {
        await runObservedCliCommand(args, { command: "dotfiles", subcommand: name }, async (scope) => {
          const renderer = createDotfilesRenderer(scope.context, name);
          try {
            const allowed2 = new Set([
              ...Object.keys(cliContractArgs),
              ...Object.keys(extra),
              "no-interactive"
            ]);
            for (const arg of rawArgs)
              if (arg.startsWith("--") && !allowed2.has(arg.slice(2).split("=")[0]) && arg !== "--")
                throw new Error(`Unknown dotfiles option: ${arg.split("=")[0]}`);
            renderer.start();
            const result = await action(args, scope.context.isTty && scope.context.interactive && !scope.context.json, renderer.progress);
            if (scope.context.json)
              writeJsonValue(processOutput, {
                ok: true,
                command: `dotfiles ${name}`,
                result
              });
            else
              renderer.result(name, result);
            process.exitCode = "blockingFailures" in result && result.blockingFailures > 0 ? 1 : 0;
          } catch (error) {
            const code = error instanceof NotionError ? error.code : "dotfiles_failed";
            const e2 = createCliError(code, redactSecrets(error instanceof Error ? error.message : "Dotfiles operation failed"));
            scope.fail(e2);
            writeCommandError(scope.context, processOutput, e2);
            process.exitCode = e2.exitCode;
          }
        }, { isTty: deps.isTty });
      }
    });
  }
  const string2 = (v2) => typeof v2 === "string" && v2.trim() ? v2.trim() : undefined;
  async function bound(args, required = true) {
    const resolved = await resolveSource(deps.system, string2(args.source));
    const snapshot = await loadSnapshot(resolved.source);
    const host = string2(args.host) ?? resolved.binding.host;
    if (host)
      assertCompatibleHost(snapshot.catalog, host, deps.system);
    else if (required)
      throw new Error("Host is not bound. Run chc dotfiles init --host <published-id>.");
    return { ...resolved, ...snapshot, host };
  }
  const init2 = leaf("init", "Prepare tooling, bind a published host and review existing home files", {
    ...sourceArg,
    ...hostArg,
    "migrate-from": {
      type: "string",
      description: "Explicit previous chezmoi source to migrate, preserving backup"
    }
  }, async (args, interactive, report) => {
    report({
      type: "environment",
      os: deps.system.os,
      arch: deps.system.arch,
      wsl: deps.system.wsl,
      node: process.version
    });
    const tools = await ensureDotfilesTools(deps.system, report);
    report({
      type: "phase",
      title: "Host binding",
      detail: "Preparing published host selection…"
    });
    const { source } = await resolveSource(deps.system, string2(args.source));
    const { catalog } = await loadSnapshot(source);
    const result = await saveBinding(deps.system, {
      source,
      host: string2(args.host),
      migrateFrom: string2(args["migrate-from"]),
      interactive,
      interaction: deps.config,
      catalog
    });
    let adoption;
    if (interactive) {
      const targets = await managedTargets(deps.system, source, result.host);
      const existing = [];
      for (const path of targets) {
        if (path === join26(deps.system.home, ".ssh/config"))
          continue;
        try {
          await lstat7(path);
          existing.push(path);
        } catch (e2) {
          if (e2.code !== "ENOENT")
            throw e2;
        }
      }
      const paths = await deps.config.chooseFiles(existing);
      if (paths.length)
        adoption = await adoptFiles(deps.system, source, result.host, paths, true);
    }
    return {
      ...result,
      environment: {
        os: deps.system.os,
        arch: deps.system.arch,
        wsl: deps.system.wsl,
        node: process.version,
        tools
      },
      plan: resolvePlan(catalog, result.host),
      adoption,
      next: [
        "chc dotfiles env setup --dry-run",
        "chc dotfiles config diff",
        "chc dotfiles config apply",
        "mise install"
      ]
    };
  });
  const setup = leaf("env setup", "Install host software only; --dry-run previews without mutation", {
    ...hostArg,
    "dry-run": {
      type: "boolean",
      description: "Report a plan without running installers"
    }
  }, async (args, interactive, report) => {
    const b5 = await bound(args);
    const plan = resolvePlan(b5.catalog, b5.host);
    if (args["dry-run"])
      return { source: b5.source, dryRun: true, plan };
    const results = [];
    for (const [index, e2] of plan.entries.entries()) {
      report({
        type: "phase",
        title: `Software ${index + 1}/${plan.entries.length} · ${e2.id}`,
        detail: "Checking availability and installation policy…"
      });
      try {
        results.push(await installEntry(e2, {
          ...deps.system,
          run: (command, args2, options = {}) => deps.system.run(command, args2, {
            ...options,
            live: interactive
          })
        }));
      } catch (error) {
        results.push({
          id: e2.id,
          status: "failed",
          detail: redactSecrets(error instanceof Error ? error.message : "Installation failed")
        });
      }
    }
    return {
      plan,
      results,
      blockingFailures: results.filter((r4) => r4.status === "failed").length,
      next: "Review config diff/apply and run mise install separately."
    };
  });
  const doctor = leaf("env doctor", "Read actual machine health and Git identity; works without Notion", hostArg, async (args) => {
    const b5 = await bound(args, false);
    const entries = b5.host ? resolvePlan(b5.catalog, b5.host).entries : [];
    return {
      source: b5.source,
      host: b5.host ?? null,
      bindingIssue: b5.host ? undefined : "Unbound: run chc dotfiles init; no software plan inferred",
      ...await diagnose(entries, deps.system)
    };
  });
  const add = leaf("config add", "Use chezmoi add for files and its configured merge tool for templates", {
    path: {
      type: "positional",
      required: false,
      description: "One or more explicit home file paths"
    }
  }, async (args, interactive) => {
    const b5 = await bound(args);
    const paths = Array.isArray(args._) ? args._.filter((p2) => typeof p2 === "string") : [];
    return adoptFiles(deps.system, b5.source, b5.host, paths, interactive);
  });
  const diff = leaf("config diff", "Compare rendered repository templates with actual home files", hostArg, async (args) => {
    const b5 = await bound(args);
    return {
      output: await chezmoi(deps.system, b5.source, b5.host, [
        "diff",
        "--include",
        "files,symlinks"
      ])
    };
  });
  const apply = leaf("config apply", "Back up files and apply with native chezmoi conflict prompts", hostArg, async (args, interactive, report) => {
    const b5 = await bound(args);
    report({
      type: "phase",
      title: "Home configuration",
      detail: "Backing up files and starting native chezmoi conflict handling…"
    });
    return applyConfiguration(deps.system, b5.source, b5.host, interactive);
  });
  const auth = leaf("notion auth", "Validate NOTION_TOKEN and read access to the configured data sources", sourceArg, async (args) => {
    const token = requireNotionToken(deps.system);
    const { source } = await resolveSource(deps.system, string2(args.source));
    await verifyNotionAccess(deps.system, source, token);
    return { authenticated: true, credentialSource: "environment" };
  });
  const validate2 = leaf("notion validate", "Offline validation of snapshot model, digests and references; no Token", sourceArg, async (args) => {
    const { source } = await resolveSource(deps.system, string2(args.source));
    const b5 = await loadSnapshot(source);
    return {
      source,
      valid: true,
      hosts: Object.keys(b5.catalog.hosts),
      modelVersion: b5.manifest.modelVersion,
      alignmentReviewed: b5.manifest.alignmentReviewed
    };
  });
  function syncCommand(pull) {
    return leaf(`notion ${pull ? "pull" : "diff"}`, pull ? "Publish Notion plan data to local YAML/manifest; no Git commit or machine changes" : "Compare Notion API plan data with the local published YAML snapshot", {
      ...sourceArg,
      ...pull ? {
        "allow-retire": {
          type: "string",
          description: "Comma-separated group:stable-key retirements explicitly acknowledged"
        }
      } : {}
    }, async (args, _interactive, report) => {
      const token = requireNotionToken(deps.system);
      const { source } = await resolveSource(deps.system, string2(args.source));
      async function sync() {
        if (pull)
          await recoverTransaction(source);
        const old = await loadSnapshot(source);
        const baseline = {
          ...old.files,
          [MANIFEST]: old.manifestText
        };
        report({
          type: "phase",
          title: "Notion access",
          detail: "Verifying credentials and data source access…"
        });
        const client = await verifyNotionAccess(deps.system, source, token);
        report({
          type: "phase",
          title: "Notion data",
          detail: "Reading software, toolsets and hosts…"
        });
        const data = await readNotion(client);
        const normalized = normalizeNotion(data, old.catalog, old.manifest);
        const candidate = candidateSnapshot(normalized, old.manifest, old.files);
        const changes = GENERATED_FILES.filter((f4) => candidate.files[f4] !== old.files[f4]).map((path) => ({
          path,
          before: old.files[path],
          after: candidate.files[path]
        }));
        if (candidate.hasChanges && candidate.files[MANIFEST] !== baseline[MANIFEST])
          changes.push({
            path: MANIFEST,
            before: baseline[MANIFEST],
            after: candidate.files[MANIFEST]
          });
        if (pull) {
          if (!old.manifest.alignmentReviewed)
            throw new Error("First Notion alignment is not reviewed. Complete docs/dotfiles/reconciliation.md before publication.");
          const acknowledgements = new Set((string2(args["allow-retire"]) ?? "").split(",").filter(Boolean));
          for (const key2 of candidate.retired)
            if (!acknowledgements.has(key2))
              throw new Error(`Explicit retirement acknowledgement required: --allow-retire ${key2}`);
          for (const key2 of acknowledgements)
            if (!candidate.retired.includes(key2))
              throw new Error(`Unknown retirement acknowledgement: ${key2}`);
          if (candidate.hasChanges)
            await publishSnapshot(source, candidate.files, baseline);
        }
        return {
          source,
          hasChanges: candidate.hasChanges,
          changes,
          retired: candidate.retired,
          published: pull && candidate.hasChanges,
          generation: pull ? candidate.manifest.generation : old.manifest.generation,
          alignmentReviewed: old.manifest.alignmentReviewed
        };
      }
      if (pull) {
        await writableSource(source, deps.system);
        return withSourceLock(source, sync);
      }
      return sync();
    });
  }
  function group2(name, description2, children) {
    const registrations2 = Object.entries(children).map(([name2, command]) => ({
      name: name2,
      command,
      visibility: "public",
      bareBehavior: name2 === "env" || name2 === "config" || name2 === "notion" ? "help" : "run"
    }));
    return registerCommandGroup(defineCommand({
      meta: { name, description: description2 },
      subCommands: buildRegisteredSubCommands(registrations2)
    }), registrations2);
  }
  return group2("dotfiles", "Bind a machine; manage software, home files and Notion plan snapshots", {
    init: init2,
    env: group2("env", "Software environment: explicit installation and actual machine health", { setup, doctor }),
    config: group2("config", "Home files: local adoption, rendered diff and explicit apply", { add, diff, apply }),
    notion: group2("notion", "Notion plan data: credentials, API diff/pull and offline snapshot validation", { auth, diff: syncCommand(false), pull: syncCommand(true), validate: validate2 })
  });
}
var dotfilesCommand = createDotfilesCommand();

// src/command/run-scripts.command.ts
var import_picocolors11 = __toESM(require_picocolors(), 1);

// ../../node_modules/.pnpm/neverthrow@8.2.0/node_modules/neverthrow/dist/index.cjs.js
var defaultErrorConfig = {
  withStackTrace: false
};
var createNeverThrowError = (message2, result, config = defaultErrorConfig) => {
  const data = result.isOk() ? { type: "Ok", value: result.value } : { type: "Err", value: result.error };
  const maybeStack = config.withStackTrace ? new Error().stack : undefined;
  return {
    data,
    message: message2,
    stack: maybeStack
  };
};
function __awaiter(thisArg, _arguments, P4, generator) {
  function adopt(value2) {
    return value2 instanceof P4 ? value2 : new P4(function(resolve16) {
      resolve16(value2);
    });
  }
  return new (P4 || (P4 = Promise))(function(resolve16, reject) {
    function fulfilled(value2) {
      try {
        step(generator.next(value2));
      } catch (e2) {
        reject(e2);
      }
    }
    function rejected(value2) {
      try {
        step(generator["throw"](value2));
      } catch (e2) {
        reject(e2);
      }
    }
    function step(result) {
      result.done ? resolve16(result.value) : adopt(result.value).then(fulfilled, rejected);
    }
    step((generator = generator.apply(thisArg, _arguments || [])).next());
  });
}
function __values(o4) {
  var s2 = typeof Symbol === "function" && Symbol.iterator, m3 = s2 && o4[s2], i4 = 0;
  if (m3)
    return m3.call(o4);
  if (o4 && typeof o4.length === "number")
    return {
      next: function() {
        if (o4 && i4 >= o4.length)
          o4 = undefined;
        return { value: o4 && o4[i4++], done: !o4 };
      }
    };
  throw new TypeError(s2 ? "Object is not iterable." : "Symbol.iterator is not defined.");
}
function __await(v2) {
  return this instanceof __await ? (this.v = v2, this) : new __await(v2);
}
function __asyncGenerator(thisArg, _arguments, generator) {
  if (!Symbol.asyncIterator)
    throw new TypeError("Symbol.asyncIterator is not defined.");
  var g4 = generator.apply(thisArg, _arguments || []), i4, q2 = [];
  return i4 = Object.create((typeof AsyncIterator === "function" ? AsyncIterator : Object).prototype), verb("next"), verb("throw"), verb("return", awaitReturn), i4[Symbol.asyncIterator] = function() {
    return this;
  }, i4;
  function awaitReturn(f4) {
    return function(v2) {
      return Promise.resolve(v2).then(f4, reject);
    };
  }
  function verb(n3, f4) {
    if (g4[n3]) {
      i4[n3] = function(v2) {
        return new Promise(function(a4, b5) {
          q2.push([n3, v2, a4, b5]) > 1 || resume(n3, v2);
        });
      };
      if (f4)
        i4[n3] = f4(i4[n3]);
    }
  }
  function resume(n3, v2) {
    try {
      step(g4[n3](v2));
    } catch (e2) {
      settle(q2[0][3], e2);
    }
  }
  function step(r4) {
    r4.value instanceof __await ? Promise.resolve(r4.value.v).then(fulfill, reject) : settle(q2[0][2], r4);
  }
  function fulfill(value2) {
    resume("next", value2);
  }
  function reject(value2) {
    resume("throw", value2);
  }
  function settle(f4, v2) {
    if (f4(v2), q2.shift(), q2.length)
      resume(q2[0][0], q2[0][1]);
  }
}
function __asyncDelegator(o4) {
  var i4, p2;
  return i4 = {}, verb("next"), verb("throw", function(e2) {
    throw e2;
  }), verb("return"), i4[Symbol.iterator] = function() {
    return this;
  }, i4;
  function verb(n3, f4) {
    i4[n3] = o4[n3] ? function(v2) {
      return (p2 = !p2) ? { value: __await(o4[n3](v2)), done: false } : f4 ? f4(v2) : v2;
    } : f4;
  }
}
function __asyncValues(o4) {
  if (!Symbol.asyncIterator)
    throw new TypeError("Symbol.asyncIterator is not defined.");
  var m3 = o4[Symbol.asyncIterator], i4;
  return m3 ? m3.call(o4) : (o4 = typeof __values === "function" ? __values(o4) : o4[Symbol.iterator](), i4 = {}, verb("next"), verb("throw"), verb("return"), i4[Symbol.asyncIterator] = function() {
    return this;
  }, i4);
  function verb(n3) {
    i4[n3] = o4[n3] && function(v2) {
      return new Promise(function(resolve16, reject) {
        v2 = o4[n3](v2), settle(resolve16, reject, v2.done, v2.value);
      });
    };
  }
  function settle(resolve16, reject, d3, v2) {
    Promise.resolve(v2).then(function(v3) {
      resolve16({ value: v3, done: d3 });
    }, reject);
  }
}
class ResultAsync {
  constructor(res) {
    this._promise = res;
  }
  static fromSafePromise(promise) {
    const newPromise = promise.then((value2) => new Ok(value2));
    return new ResultAsync(newPromise);
  }
  static fromPromise(promise, errorFn) {
    const newPromise = promise.then((value2) => new Ok(value2)).catch((e2) => new Err(errorFn(e2)));
    return new ResultAsync(newPromise);
  }
  static fromThrowable(fn, errorFn) {
    return (...args) => {
      return new ResultAsync((() => __awaiter(this, undefined, undefined, function* () {
        try {
          return new Ok(yield fn(...args));
        } catch (error) {
          return new Err(errorFn ? errorFn(error) : error);
        }
      }))());
    };
  }
  static combine(asyncResultList) {
    return combineResultAsyncList(asyncResultList);
  }
  static combineWithAllErrors(asyncResultList) {
    return combineResultAsyncListWithAllErrors(asyncResultList);
  }
  map(f4) {
    return new ResultAsync(this._promise.then((res) => __awaiter(this, undefined, undefined, function* () {
      if (res.isErr()) {
        return new Err(res.error);
      }
      return new Ok(yield f4(res.value));
    })));
  }
  andThrough(f4) {
    return new ResultAsync(this._promise.then((res) => __awaiter(this, undefined, undefined, function* () {
      if (res.isErr()) {
        return new Err(res.error);
      }
      const newRes = yield f4(res.value);
      if (newRes.isErr()) {
        return new Err(newRes.error);
      }
      return new Ok(res.value);
    })));
  }
  andTee(f4) {
    return new ResultAsync(this._promise.then((res) => __awaiter(this, undefined, undefined, function* () {
      if (res.isErr()) {
        return new Err(res.error);
      }
      try {
        yield f4(res.value);
      } catch (e2) {}
      return new Ok(res.value);
    })));
  }
  orTee(f4) {
    return new ResultAsync(this._promise.then((res) => __awaiter(this, undefined, undefined, function* () {
      if (res.isOk()) {
        return new Ok(res.value);
      }
      try {
        yield f4(res.error);
      } catch (e2) {}
      return new Err(res.error);
    })));
  }
  mapErr(f4) {
    return new ResultAsync(this._promise.then((res) => __awaiter(this, undefined, undefined, function* () {
      if (res.isOk()) {
        return new Ok(res.value);
      }
      return new Err(yield f4(res.error));
    })));
  }
  andThen(f4) {
    return new ResultAsync(this._promise.then((res) => {
      if (res.isErr()) {
        return new Err(res.error);
      }
      const newValue = f4(res.value);
      return newValue instanceof ResultAsync ? newValue._promise : newValue;
    }));
  }
  orElse(f4) {
    return new ResultAsync(this._promise.then((res) => __awaiter(this, undefined, undefined, function* () {
      if (res.isErr()) {
        return f4(res.error);
      }
      return new Ok(res.value);
    })));
  }
  match(ok, _err) {
    return this._promise.then((res) => res.match(ok, _err));
  }
  unwrapOr(t3) {
    return this._promise.then((res) => res.unwrapOr(t3));
  }
  safeUnwrap() {
    return __asyncGenerator(this, arguments, function* safeUnwrap_1() {
      return yield __await(yield __await(yield* __asyncDelegator(__asyncValues(yield __await(this._promise.then((res) => res.safeUnwrap()))))));
    });
  }
  then(successCallback, failureCallback) {
    return this._promise.then(successCallback, failureCallback);
  }
  [Symbol.asyncIterator]() {
    return __asyncGenerator(this, arguments, function* _a2() {
      const result = yield __await(this._promise);
      if (result.isErr()) {
        yield yield __await(errAsync(result.error));
      }
      return yield __await(result.value);
    });
  }
}
function errAsync(err2) {
  return new ResultAsync(Promise.resolve(new Err(err2)));
}
var fromPromise = ResultAsync.fromPromise;
var fromSafePromise = ResultAsync.fromSafePromise;
var fromAsyncThrowable = ResultAsync.fromThrowable;
var combineResultList = (resultList) => {
  let acc = ok([]);
  for (const result of resultList) {
    if (result.isErr()) {
      acc = err2(result.error);
      break;
    } else {
      acc.map((list) => list.push(result.value));
    }
  }
  return acc;
};
var combineResultAsyncList = (asyncResultList) => ResultAsync.fromSafePromise(Promise.all(asyncResultList)).andThen(combineResultList);
var combineResultListWithAllErrors = (resultList) => {
  let acc = ok([]);
  for (const result of resultList) {
    if (result.isErr() && acc.isErr()) {
      acc.error.push(result.error);
    } else if (result.isErr() && acc.isOk()) {
      acc = err2([result.error]);
    } else if (result.isOk() && acc.isOk()) {
      acc.value.push(result.value);
    }
  }
  return acc;
};
var combineResultAsyncListWithAllErrors = (asyncResultList) => ResultAsync.fromSafePromise(Promise.all(asyncResultList)).andThen(combineResultListWithAllErrors);
var $Result = undefined;
(function(Result) {
  function fromThrowable(fn, errorFn) {
    return (...args) => {
      try {
        const result = fn(...args);
        return ok(result);
      } catch (e2) {
        return err2(errorFn ? errorFn(e2) : e2);
      }
    };
  }
  Result.fromThrowable = fromThrowable;
  function combine(resultList) {
    return combineResultList(resultList);
  }
  Result.combine = combine;
  function combineWithAllErrors(resultList) {
    return combineResultListWithAllErrors(resultList);
  }
  Result.combineWithAllErrors = combineWithAllErrors;
})($Result || ($Result = {}));
function ok(value2) {
  return new Ok(value2);
}
function err2(err3) {
  return new Err(err3);
}
class Ok {
  constructor(value2) {
    this.value = value2;
  }
  isOk() {
    return true;
  }
  isErr() {
    return !this.isOk();
  }
  map(f4) {
    return ok(f4(this.value));
  }
  mapErr(_f) {
    return ok(this.value);
  }
  andThen(f4) {
    return f4(this.value);
  }
  andThrough(f4) {
    return f4(this.value).map((_value) => this.value);
  }
  andTee(f4) {
    try {
      f4(this.value);
    } catch (e2) {}
    return ok(this.value);
  }
  orTee(_f) {
    return ok(this.value);
  }
  orElse(_f) {
    return ok(this.value);
  }
  asyncAndThen(f4) {
    return f4(this.value);
  }
  asyncAndThrough(f4) {
    return f4(this.value).map(() => this.value);
  }
  asyncMap(f4) {
    return ResultAsync.fromSafePromise(f4(this.value));
  }
  unwrapOr(_v) {
    return this.value;
  }
  match(ok2, _err) {
    return ok2(this.value);
  }
  safeUnwrap() {
    const value2 = this.value;
    return function* () {
      return value2;
    }();
  }
  _unsafeUnwrap(_4) {
    return this.value;
  }
  _unsafeUnwrapErr(config) {
    throw createNeverThrowError("Called `_unsafeUnwrapErr` on an Ok", this, config);
  }
  *[Symbol.iterator]() {
    return this.value;
  }
}

class Err {
  constructor(error) {
    this.error = error;
  }
  isOk() {
    return false;
  }
  isErr() {
    return !this.isOk();
  }
  map(_f) {
    return err2(this.error);
  }
  mapErr(f4) {
    return err2(f4(this.error));
  }
  andThrough(_f) {
    return err2(this.error);
  }
  andTee(_f) {
    return err2(this.error);
  }
  orTee(f4) {
    try {
      f4(this.error);
    } catch (e2) {}
    return err2(this.error);
  }
  andThen(_f) {
    return err2(this.error);
  }
  orElse(f4) {
    return f4(this.error);
  }
  asyncAndThen(_f) {
    return errAsync(this.error);
  }
  asyncAndThrough(_f) {
    return errAsync(this.error);
  }
  asyncMap(_f) {
    return errAsync(this.error);
  }
  unwrapOr(v2) {
    return v2;
  }
  match(_ok, err3) {
    return err3(this.error);
  }
  safeUnwrap() {
    const error = this.error;
    return function* () {
      yield err2(error);
      throw new Error("Do not use this generator out of `safeTry`");
    }();
  }
  _unsafeUnwrap(config) {
    throw createNeverThrowError("Called `_unsafeUnwrap` on an Err", this, config);
  }
  _unsafeUnwrapErr(_4) {
    return this.error;
  }
  *[Symbol.iterator]() {
    const self = this;
    yield self;
    return self;
  }
}
var fromThrowable = $Result.fromThrowable;
var $ResultAsync = ResultAsync;
var $err = err2;
var $errAsync = errAsync;
var $ok = ok;

// src/domain/script-catalog.ts
var ENTRY_FILE = "index.ts";
var PACKAGED_ENTRY_FILE = "index.js";
var ENTRY_FILES = [PACKAGED_ENTRY_FILE, ENTRY_FILE];
var listSelectable = (catalog) => [...catalog.packages].sort((a4, b5) => a4.id.localeCompare(b5.id)).map((p2) => ({
  id: p2.id,
  title: p2.manifest.title,
  description: p2.manifest.description
}));
var resolvePackage = (catalog, id) => {
  const matches = catalog.packages.filter((p2) => p2.id === id);
  if (matches.length === 0) {
    return $err({ kind: "not_found", id });
  }
  if (matches.length > 1) {
    return $err({ kind: "ambiguous", id });
  }
  const [first] = matches;
  return $ok(first);
};

// src/flow/run-bundled-script.ts
import { join as join27 } from "node:path";
import { pathToFileURL as pathToFileURL2 } from "node:url";
function runBundledScript(pkg, args, context) {
  const entryPath = join27(pkg.rootPath, pkg.entryRelative);
  const href = pathToFileURL2(entryPath).href;
  const startedAt = Date.now();
  const diagnostics = context.diagnostics?.child({ scriptId: pkg.id });
  diagnostics?.emit({
    level: "info",
    event: "cli.script_started",
    phase: "start",
    scriptId: pkg.id,
    details: {
      entryPath,
      scriptArgs: summarizeScriptArgs(args)
    }
  });
  return $ResultAsync.fromPromise(import(href), (e2) => ({
    kind: "load",
    message: e2 instanceof Error ? e2.message : String(e2)
  })).andThen((mod) => {
    const fn = mod.default;
    if (typeof fn !== "function") {
      return $errAsync({
        kind: "no_default_export",
        message: "script entry must default-export a function (see script-package contract)"
      });
    }
    const run = fn;
    return $ResultAsync.fromPromise(Promise.resolve(run(args, context)), (e2) => {
      if (isCliCommandError(e2)) {
        return {
          kind: "execution",
          message: e2.message,
          cliError: e2
        };
      }
      return {
        kind: "execution",
        message: e2 instanceof Error ? e2.message : String(e2)
      };
    });
  }).map(() => {
    diagnostics?.emit({
      level: "info",
      event: "cli.script_completed",
      phase: "complete",
      scriptId: pkg.id,
      durationMs: Math.max(0, Date.now() - startedAt)
    });
    return;
  }).mapErr((error) => {
    if (error.kind === "execution" && error.cliError) {
      diagnostics?.emit({
        level: "error",
        event: "cli.script_failed",
        phase: "execution",
        scriptId: pkg.id,
        durationMs: Math.max(0, Date.now() - startedAt),
        exitCode: error.cliError.exitCode,
        errorCode: error.cliError.code,
        message: error.cliError.message,
        details: { scriptArgs: summarizeScriptArgs(args) }
      });
      return error;
    }
    diagnostics?.emit({
      level: "error",
      event: "cli.script_failed",
      phase: error.kind,
      scriptId: pkg.id,
      durationMs: Math.max(0, Date.now() - startedAt),
      message: error.message,
      details: { scriptArgs: summarizeScriptArgs(args) }
    });
    return error;
  });
}

// src/infra/bundled-script-catalog.ts
var import_picocolors10 = __toESM(require_picocolors(), 1);

// src/infra/bundled-scripts-root.ts
import { existsSync as existsSync6 } from "node:fs";
import { dirname as dirname20, join as join28 } from "node:path";
import { fileURLToPath as fileURLToPath3 } from "node:url";
function getBundledScriptsRoot() {
  const moduleDir = dirname20(fileURLToPath3(import.meta.url));
  const candidates = [
    join28(moduleDir, "scripts"),
    join28(moduleDir, "../scripts"),
    join28(moduleDir, "../src/scripts")
  ];
  return candidates.find((candidate) => existsSync6(candidate)) ?? candidates[0];
}

// src/infra/discover-scripts.ts
import { readdir as readdir4, readFile as readFile22, stat as stat6 } from "node:fs/promises";
import { join as join29 } from "node:path";

// src/domain/script-id.ts
var KEBAB_CASE_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
var normalizeScriptId = (raw) => raw.trim();
var validateScriptId = (raw) => {
  const id = normalizeScriptId(raw);
  if (id.length === 0) {
    return $err({ message: "script id cannot be empty" });
  }
  if (!KEBAB_CASE_RE.test(id)) {
    return $err({
      message: "script id must be kebab-case (lowercase letters, digits, single hyphens between segments)"
    });
  }
  return $ok(id);
};

// src/domain/script-manifest-schema.ts
var scriptManifestSchema = object({
  id: pipe(string(), minLength(1)),
  title: pipe(string(), minLength(1)),
  description: optional(pipe(string())),
  help: optional(object({
    options: array(object({
      flags: pipe(string(), minLength(1)),
      description: pipe(string(), minLength(1))
    })),
    notes: optional(array(string())),
    examples: optional(array(string()))
  }))
});
var parseScriptManifest = (raw) => {
  const result = safeParse(scriptManifestSchema, raw);
  if (!result.success) {
    const message2 = result.issues.map((i4) => i4.message).join("; ");
    return $err({ message: message2 });
  }
  return $ok(result.output);
};

// src/infra/discover-scripts.ts
var MANIFEST_FILE = "script.json";
var reservedScriptIds = new Set(["list", "run"]);
var pushWarning = (warnings, path, message2) => {
  warnings.push({ path, message: message2 });
};
function discoverScripts(scriptsRoot) {
  return $ResultAsync.fromPromise(scanScriptsRoot(scriptsRoot), (e2) => ({
    message: e2 instanceof Error ? e2.message : String(e2)
  }));
}
async function scanScriptsRoot(scriptsRoot) {
  const warnings = [];
  const packages = [];
  const seenIds = new Set;
  let entries;
  try {
    entries = await readdir4(scriptsRoot, { withFileTypes: true });
  } catch (e2) {
    const msg = e2 instanceof Error ? e2.message : String(e2);
    throw new Error(`cannot read bundled scripts directory (${scriptsRoot}): ${msg}`);
  }
  const names = entries.filter((e2) => e2.isDirectory()).map((e2) => e2.name).sort((a4, b5) => a4.localeCompare(b5));
  for (const name of names) {
    const dirPath = join29(scriptsRoot, name);
    const dirIdResult = validateScriptId(name);
    if (dirIdResult.isErr()) {
      pushWarning(warnings, dirPath, `skip non-kebab-case script folder: ${dirIdResult.error.message}`);
      continue;
    }
    const manifestPath = join29(dirPath, MANIFEST_FILE);
    let entryRelative;
    let entryStat;
    for (const candidate of ENTRY_FILES) {
      try {
        const candidateStat = await stat6(join29(dirPath, candidate));
        if (candidateStat.isFile()) {
          entryRelative = candidate;
          entryStat = candidateStat;
          break;
        }
      } catch {}
    }
    let manifestStat;
    try {
      manifestStat = await stat6(manifestPath);
    } catch {
      pushWarning(warnings, dirPath, `missing ${MANIFEST_FILE} or ${ENTRY_FILES.join("/")} under script package`);
      continue;
    }
    if (!manifestStat.isFile() || !entryRelative || !entryStat?.isFile()) {
      pushWarning(warnings, dirPath, `${MANIFEST_FILE} and one of ${ENTRY_FILES.join("/")} must be files`);
      continue;
    }
    let rawJson;
    try {
      rawJson = await readFile22(manifestPath, "utf8");
    } catch (e2) {
      const msg = e2 instanceof Error ? e2.message : String(e2);
      pushWarning(warnings, manifestPath, `cannot read manifest: ${msg}`);
      continue;
    }
    let parsed;
    try {
      parsed = JSON.parse(rawJson);
    } catch (e2) {
      const msg = e2 instanceof Error ? e2.message : String(e2);
      pushWarning(warnings, manifestPath, `invalid JSON: ${msg}`);
      continue;
    }
    const manifestResult = parseScriptManifest(parsed);
    if (manifestResult.isErr()) {
      pushWarning(warnings, manifestPath, `manifest validation failed: ${manifestResult.error.message}`);
      continue;
    }
    const manifest = manifestResult.value;
    if (manifest.id !== name) {
      pushWarning(warnings, manifestPath, `manifest id "${manifest.id}" does not match folder name "${name}"`);
      continue;
    }
    if (reservedScriptIds.has(manifest.id)) {
      pushWarning(warnings, manifestPath, `script id "${manifest.id}" is reserved for a scripts command operation`);
      continue;
    }
    if (seenIds.has(manifest.id)) {
      pushWarning(warnings, dirPath, `duplicate script id "${manifest.id}" ignored (keep first in discovery order)`);
      continue;
    }
    seenIds.add(manifest.id);
    packages.push({
      id: manifest.id,
      rootPath: dirPath,
      manifest,
      entryRelative
    });
  }
  return { packages, warnings };
}

// src/infra/bundled-script-catalog.ts
var maxDescriptionLength = 160;
var maxWarnings = 5;
function boundedDescription(value2) {
  if (!value2) {
    return;
  }
  return value2.length <= maxDescriptionLength ? value2 : `${value2.slice(0, maxDescriptionLength - 1)}…`;
}
function toBundledScriptCatalogRows(catalog) {
  return listSelectable(catalog).map((row) => ({
    ...row,
    description: boundedDescription(row.description)
  }));
}
function loadBundledScriptCatalog() {
  return discoverScripts(getBundledScriptsRoot());
}
async function getBundledScriptIdCandidates() {
  const discovered = await loadBundledScriptCatalog();
  return discovered.isOk() ? toBundledScriptCatalogRows(discovered.value).map((row) => row.id) : [];
}
function formatBundledScriptCatalog(catalog, heading = "AVAILABLE SCRIPTS") {
  const rows2 = toBundledScriptCatalogRows(catalog);
  const width2 = Math.max(0, ...rows2.map((row) => row.id.length));
  const lines2 = [heading, ""];
  if (rows2.length === 0) {
    lines2.push("  No bundled scripts available.");
  } else {
    for (const row of rows2) {
      const detail = row.description ? `${row.title} — ${row.description}` : row.title;
      lines2.push(`  ${import_picocolors10.default.cyan(row.id.padEnd(width2 + 2))}${detail}`);
    }
  }
  if (catalog.warnings.length > 0) {
    lines2.push("", "WARNINGS", "");
    for (const warning of catalog.warnings.slice(0, maxWarnings)) {
      lines2.push(`  ${warning.path}: ${warning.message}`);
    }
    const omitted = catalog.warnings.length - maxWarnings;
    if (omitted > 0) {
      lines2.push(`  ... ${omitted} more warnings`);
    }
  }
  return lines2.join(`
`);
}
async function renderBundledScriptHelpAppendix() {
  const discovered = await loadBundledScriptCatalog();
  if (discovered.isErr()) {
    return [
      "AVAILABLE SCRIPTS",
      "",
      `  Unavailable: ${discovered.error.message}`
    ].join(`
`);
  }
  return formatBundledScriptCatalog(discovered.value);
}

// src/command/run-scripts.command.ts
var defaultDeps7 = {
  isInteractive: () => process.stdin.isTTY === true,
  pickScriptId: async (rows2) => {
    intro(import_picocolors11.default.cyan("▶ Script Selection"));
    const choice = await select({
      message: "Choose a bundled script to run",
      options: rows2.map((o4) => ({
        value: o4.id,
        label: `${o4.title} (${o4.id})`
      }))
    });
    if (isCancel(choice)) {
      return;
    }
    return choice;
  }
};
var scriptRunnerArgs = {
  ...cliContractArgs,
  id: {
    type: "positional",
    description: "Script id (folder name under apps/cli/src/scripts/)",
    required: false
  },
  script: {
    type: "string",
    description: "Same as positional id (for non-interactive CI)",
    alias: "s",
    valueHint: "id"
  }
};
function resolveExplicitId(args) {
  const fromFlag = typeof args.script === "string" ? args.script.trim() : "";
  const fromPos = typeof args.id === "string" ? args.id.trim() : "";
  const resolved = fromFlag || fromPos;
  return resolved.length > 0 ? resolved : undefined;
}
function toScriptArgs(args) {
  const skipped = new Set([
    "_",
    "id",
    "script",
    "json",
    "quiet",
    "noInteractive",
    "no-interactive"
  ]);
  return Object.fromEntries(Object.entries(args).filter(([key2]) => !skipped.has(key2)));
}
function shouldOfferScriptIds({
  completedWords,
  path
}) {
  const tail = completedWords.slice(path.length);
  const last = tail.at(-1);
  if (last === "--script" || last === "-s") {
    return true;
  }
  return !tail.some((word) => !word.startsWith("-"));
}
async function scriptIdCandidates(context) {
  return shouldOfferScriptIds(context) ? await getBundledScriptIdCandidates() : [];
}
function normalizeScriptsArgs(args) {
  const [first] = args;
  if (!first || first === "list" || first === "run" || first === "--help" || first === "-h") {
    return args;
  }
  return ["run", ...args];
}
async function executeBundledScript(args, deps) {
  const context = createCliContext(args, { isTty: deps.isInteractive });
  const commandDiagnostics = createCliCommandDiagnostics(context, processOutput, { command: "scripts" });
  const diagnostics = createCliDiagnostics(context, processOutput, {
    command: "scripts"
  });
  const fail = (error, details) => {
    commandDiagnostics.fail(error, { details });
    writeCommandError(context, processOutput, error);
    process.exitCode = error.exitCode;
  };
  const root = getBundledScriptsRoot();
  const discovered = await loadBundledScriptCatalog();
  if (discovered.isErr()) {
    const error = createCliError("discovery_failed", discovered.error.message);
    fail(error, { phase: "discovery", scriptsRoot: root });
    return;
  }
  const catalog = discovered.value;
  diagnostics.emit({
    level: "debug",
    event: "cli.scripts_discovered",
    phase: "discovery",
    details: {
      packageCount: catalog.packages.length,
      warningCount: catalog.warnings.length
    }
  });
  for (const warning of catalog.warnings) {
    writeWarning(processOutput, import_picocolors11.default.yellow(`${warning.path}: ${warning.message}`));
    diagnostics.emit({
      level: "warn",
      event: "cli.script_discovery_warning",
      phase: "discovery",
      details: {
        message: warning.message,
        path: warning.path
      }
    });
  }
  if (catalog.packages.length === 0) {
    const error = createCliError("discovery_failed", "no valid bundled script packages found (see apps/cli/src/scripts/)");
    fail(error, { phase: "discovery", scriptsRoot: root });
    return;
  }
  const explicitId = resolveExplicitId(args);
  let targetId = explicitId;
  if (!targetId) {
    if (!context.interactive) {
      const error = createCliError("missing_required_argument", "script id is required in non-interactive mode (use: chc scripts run <id>, chc scripts <id>, or --script <id>)");
      fail(error, { phase: "selection" });
      return;
    }
    const options = listSelectable(catalog);
    if (options.length === 1) {
      const [only] = options;
      targetId = only.id;
      diagnostics.emit({
        level: "info",
        event: "cli.script_selected",
        phase: "selection",
        scriptId: targetId,
        details: { selectionMode: "single-option" }
      });
    } else {
      const choice = await deps.pickScriptId(options);
      if (choice === undefined) {
        const error = createCliError("invalid_option", "selection cancelled");
        fail(error, { phase: "selection" });
        return;
      }
      targetId = choice;
      diagnostics.emit({
        level: "info",
        event: "cli.script_selected",
        phase: "selection",
        scriptId: targetId,
        details: { selectionMode: "interactive" }
      });
    }
  } else {
    diagnostics.emit({
      level: "info",
      event: "cli.script_selected",
      phase: "selection",
      scriptId: targetId,
      details: {
        selectionMode: explicitId === args.script ? "flag" : "positional"
      }
    });
  }
  const resolved = resolvePackage(catalog, targetId);
  if (resolved.isErr()) {
    const error = resolved.error.kind === "not_found" ? createCliError("unknown_selection", `unknown script id: ${resolved.error.id}`) : createCliError("ambiguous_selection", `ambiguous script id: ${resolved.error.id}`);
    fail(error, {
      phase: "selection",
      requestedScriptId: resolved.error.id
    });
    return;
  }
  const executed = await runBundledScript(resolved.value, toScriptArgs(args), {
    cli: context,
    diagnostics: diagnostics.child({
      scriptId: resolved.value.id
    })
  });
  if (executed.isErr()) {
    const error = executed.error.kind === "load" || executed.error.kind === "no_default_export" ? createCliError("script_load_failed", executed.error.message) : executed.error.cliError ?? createCliError("script_execution_failed", executed.error.message);
    fail(error, {
      phase: executed.error.kind,
      scriptId: resolved.value.id,
      scriptArgs: summarizeScriptArgs(toScriptArgs(args))
    });
    return;
  }
  commandDiagnostics.complete({
    details: {
      scriptId: resolved.value.id,
      scriptArgs: summarizeScriptArgs(toScriptArgs(args))
    }
  });
  process.exitCode = 0;
}
function createScriptListCommand() {
  return defineCommand({
    meta: {
      name: "list",
      description: "List discovered bundled scripts."
    },
    args: cliContractArgs,
    async run({ args }) {
      await runObservedCliCommand(args, { command: "scripts", subcommand: "list" }, async ({ context, fail }) => {
        const discovered = await loadBundledScriptCatalog();
        if (discovered.isErr()) {
          const error = createCliError("discovery_failed", discovered.error.message);
          fail(error, { details: { phase: "discovery" } });
          writeCommandError(context, processOutput, error);
          process.exitCode = error.exitCode;
          return;
        }
        if (context.json) {
          writeJsonValue(processOutput, {
            ok: true,
            command: "scripts list",
            scripts: toBundledScriptCatalogRows(discovered.value)
          });
        } else {
          writeHumanStatus(context, processOutput, formatBundledScriptCatalog(discovered.value));
        }
        process.exitCode = 0;
      });
    }
  });
}
function createScriptRunCommand(deps) {
  const command = defineCommand({
    meta: {
      name: "run",
      description: "Run a discovered bundled script."
    },
    args: scriptRunnerArgs,
    async run({ args }) {
      await executeBundledScript(args, deps);
    }
  });
  registerPositionalCandidates(command, scriptIdCandidates);
  return registerCommandHelpAppendix(command, async ({ rawArgs }) => {
    const args = parseArgs(rawArgs.slice(2), scriptRunnerArgs);
    const id = resolveExplicitId(args);
    if (!id)
      return;
    const discovered = await loadBundledScriptCatalog();
    if (discovered.isErr()) {
      return `Script help unavailable: ${discovered.error.message}`;
    }
    const selected = resolvePackage(discovered.value, id);
    if (selected.isErr()) {
      return `Unknown bundled script: ${id.slice(0, 120)}. Use chc scripts list.`;
    }
    const { manifest } = selected.value;
    const { help } = manifest;
    if (!help)
      return;
    const width2 = Math.max(0, ...help.options.map((option) => option.flags.length));
    const lines2 = [
      `${manifest.title} (${manifest.id})`,
      "",
      "SCRIPT OPTIONS",
      ""
    ];
    for (const option of help.options) {
      lines2.push(`  ${option.flags.padEnd(width2 + 2)}${option.description}`);
    }
    if (help.notes?.length)
      lines2.push("", ...help.notes);
    if (help.examples?.length) {
      lines2.push("", "EXAMPLES", "", ...help.examples.map((line) => `  ${line}`));
    }
    return lines2.join(`
`);
  });
}
var createScriptsCommand = (deps = defaultDeps7) => {
  const registrations2 = [
    {
      name: "list",
      command: createScriptListCommand(),
      visibility: "public",
      bareBehavior: "run"
    },
    {
      name: "run",
      command: createScriptRunCommand(deps),
      visibility: "public",
      bareBehavior: "run"
    }
  ];
  const command = registerCommandGroup(defineCommand({
    meta: {
      name: "scripts",
      description: "Discover, list, and run bundled scripts under apps/cli/src/scripts/<id>/."
    },
    subCommands: buildRegisteredSubCommands(registrations2)
  }), registrations2);
  registerPositionalCandidates(command, scriptIdCandidates);
  return registerCommandHelpAppendix(command, renderBundledScriptHelpAppendix);
};
var scriptsCommand = createScriptsCommand();

// src/command/root.command.ts
var rootCommand;
var rootCommandRegistrations = [
  {
    name: "config",
    command: configCommand,
    visibility: "public",
    bareBehavior: "run"
  },
  {
    name: "doctor",
    command: doctorCommand,
    visibility: "public",
    bareBehavior: "run"
  },
  {
    name: "dotfiles",
    command: dotfilesCommand,
    visibility: "public",
    bareBehavior: "help"
  },
  {
    name: "ai-toolkit",
    command: createAiToolkitCommand(),
    visibility: "public",
    bareBehavior: "help"
  },
  {
    name: "version",
    command: versionCommand,
    visibility: "compat",
    bareBehavior: "run"
  },
  {
    name: "status",
    command: statusCommand,
    visibility: "compat",
    bareBehavior: "run"
  },
  {
    name: "update",
    command: updateCommand,
    visibility: "public",
    bareBehavior: "run"
  },
  {
    name: "source",
    command: sourceCommand,
    visibility: "compat",
    bareBehavior: "help"
  },
  {
    name: "completion",
    command: completionCommand,
    visibility: "compat",
    bareBehavior: "help"
  },
  {
    name: "__complete",
    command: createInternalCompleteCommand(() => rootCommand),
    visibility: "internal",
    bareBehavior: "run"
  },
  {
    name: "scripts",
    command: scriptsCommand,
    visibility: "public",
    bareBehavior: "help",
    normalizeArgs: normalizeScriptsArgs
  }
];
rootCommand = registerCommandGroup(defineCommand({
  meta: {
    name: "chc",
    description: "CthuTool monorepo CLI"
  },
  subCommands: buildRegisteredSubCommands(rootCommandRegistrations)
}), rootCommandRegistrations);

// src/index.ts
function formatUsageForStdout(value2, hiddenCommands = new Set) {
  return normalizeCommandRows(value2.replace(/`([^`]+)`/g, "$1").replace(/[ \t]+$/gm, ""), hiddenCommands);
}
function normalizeCommandRows(value2, hiddenCommands) {
  const lines2 = value2.split(`
`);
  const normalized = [];
  let inCommands = false;
  let pendingRows = [];
  const flushRows = () => {
    if (pendingRows.length === 0) {
      return;
    }
    const visibleRows = pendingRows.filter((row) => row.name !== "__complete" && !hiddenCommands.has(row.name));
    if (visibleRows.length === 0) {
      pendingRows = [];
      return;
    }
    const width2 = Math.max(...visibleRows.map((row) => row.name.length));
    for (const row of visibleRows) {
      normalized.push(`  ${import_picocolors12.default.bold(import_picocolors12.default.cyan(row.name.padEnd(width2 + 2)))}${row.description}`);
    }
    pendingRows = [];
  };
  for (const line of lines2) {
    const visibleLine = filterUsageCommandChoices(line, hiddenCommands);
    const plain3 = stripAnsi3(visibleLine).trim();
    if (plain3 === "COMMANDS") {
      flushRows();
      inCommands = true;
      normalized.push(visibleLine);
      continue;
    }
    const commandRow = inCommands ? stripAnsi3(visibleLine).match(/^\s{2,}([A-Za-z0-9_-]+)\s{2,}(.+)$/) : null;
    if (commandRow) {
      pendingRows.push({
        name: commandRow[1],
        description: commandRow[2]
      });
      continue;
    }
    flushRows();
    if (inCommands && plain3.length > 0) {
      inCommands = false;
    }
    normalized.push(visibleLine);
  }
  flushRows();
  return normalized.join(`
`);
}
async function showNativeUsage(command, parent) {
  let current = rootCommand;
  const path = ["chc"];
  for (const word of rawArgs) {
    if (word.startsWith("-"))
      continue;
    const registration = getCommandRegistration(current, word);
    if (!registration)
      break;
    if (registration.command === command) {
      parent = { meta: { name: path.join(" ") } };
      break;
    }
    current = registration.command;
    path.push(word);
  }
  const hiddenCommands = new Set(getCommandRegistrations(command)?.filter((registration) => registration.visibility !== "public").map((registration) => registration.name) ?? []);
  const appendix = await getCommandHelpAppendixProvider(command)?.({ rawArgs });
  const rendered = formatUsageForStdout(await renderUsage(command, parent), hiddenCommands);
  process.stdout.write(`${rendered}${appendix ? `

${appendix}` : ""}
`);
}
async function resolveBareTopLevelHelpCommand(rawArgs) {
  if (!rawArgs.length || rawArgs.some((word) => word.startsWith("-")) || rawArgs[0] === "__complete")
    return;
  let current = rootCommand;
  for (const [index, word] of rawArgs.entries()) {
    const registration = getCommandRegistration(current, word);
    if (!registration)
      return;
    if (index === rawArgs.length - 1)
      return registration.bareBehavior === "help" ? {
        command: registration.command,
        parent: {
          meta: { name: ["chc", ...rawArgs.slice(0, -1)].join(" ") }
        }
      } : undefined;
    current = registration.command;
  }
  return;
}
var rawArgs = normalizeRegisteredArgs(rootCommand, process.argv.slice(2));
var bareTopLevelHelpCommand = await resolveBareTopLevelHelpCommand(rawArgs);
if (rawArgs.length === 1 && rawArgs[0] === "--version") {
  process.stdout.write(`chc ${getCliVersion()}
`);
  process.exitCode = 0;
} else if (rawArgs.length === 0) {
  await showNativeUsage(rootCommand);
  process.exitCode = 0;
} else if (bareTopLevelHelpCommand) {
  await showNativeUsage(bareTopLevelHelpCommand.command, bareTopLevelHelpCommand.parent);
  process.exitCode = 0;
} else {
  await runMain(rootCommand, { rawArgs, showUsage: showNativeUsage }).catch(() => {
    process.exitCode = 1;
  });
}
