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
  const to = isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", { value: mod, enumerable: true }) : target;
  if (mod && typeof mod === "object" || typeof mod === "function") {
    for (let key of __getOwnPropNames(mod))
      if (!__hasOwnProp.call(to, key))
        __defProp(to, key, {
          get: __accessProp.bind(mod, key),
          enumerable: true
        });
  }
  if (canCache)
    cache.set(mod, to);
  return to;
};
var __commonJS = (cb, mod) => () => (mod || cb((mod = { exports: {} }).exports, mod), mod.exports);
var __require = /* @__PURE__ */ createRequire(import.meta.url);

// ../../../projects/orca/src/packages/process-host/dist/windows-system-binary.js
var require_windows_system_binary = __commonJS(function(exports) {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.windowsPowerShellPath = windowsPowerShellPath;
  exports.windowsSystem32Binary = windowsSystem32Binary;
  var node_path_1 = __require("node:path");
  function systemRoot(env = process.env) {
    return env.SystemRoot ?? env.SYSTEMROOT ?? env.windir ?? "C:\\Windows";
  }
  function windowsPowerShellPath(env = process.env) {
    return node_path_1.win32.join(systemRoot(env), "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
  }
  function windowsSystem32Binary(fileName, env = process.env) {
    return node_path_1.win32.join(systemRoot(env), "System32", fileName);
  }
});

// ../../../projects/orca/src/packages/process-host/dist/windows-command-line.js
var require_windows_command_line = __commonJS(function(exports) {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.WindowsCmdLineBreakError = undefined;
  exports.quoteWindowsArgument = quoteWindowsArgument;
  exports.quoteWindowsArgumentLikeLibuv = quoteWindowsArgumentLikeLibuv;
  exports.quoteWindowsCmdArgument = quoteWindowsCmdArgument;
  exports.parseWindowsCommandLine = parseWindowsCommandLine;
  exports.validateWindowsCmdArguments = validateWindowsCmdArguments;
  exports.buildWindowsCmdShimCommandLine = buildWindowsCmdShimCommandLine;
  exports.isCmdInterpretedProgram = isCmdInterpretedProgram;
  function quoteWindows(value, escapePercent) {
    if (!(escapePercent ? /[\\"%]/ : /[\\"]/).test(value)) {
      return `"${value}"`;
    }
    let quoted = '"';
    let backslashes = 0;
    for (const char of value) {
      if (char === "\\") {
        backslashes += 1;
        continue;
      }
      if (char === '"') {
        quoted += `${"\\".repeat(backslashes * 2)}""`;
        backslashes = 0;
        continue;
      }
      if (escapePercent && char === "%") {
        quoted += `${"\\".repeat(backslashes * 2)}"^%"`;
        backslashes = 0;
        continue;
      }
      quoted += `${"\\".repeat(backslashes)}${char}`;
      backslashes = 0;
    }
    return `${quoted}${"\\".repeat(backslashes * 2)}"`;
  }
  function quoteWindowsArgument(value) {
    return quoteWindows(value, false);
  }
  function quoteWindowsArgumentLikeLibuv(value) {
    if (value === "") {
      return '""';
    }
    if (!/[ \t"]/.test(value)) {
      return value;
    }
    if (!/["\\]/.test(value)) {
      return `"${value}"`;
    }
    let quoted = '"';
    let backslashes = 0;
    for (const char of value) {
      if (char === "\\") {
        backslashes += 1;
        continue;
      }
      quoted += char === '"' ? `${"\\".repeat(backslashes * 2 + 1)}"` : `${"\\".repeat(backslashes)}${char}`;
      backslashes = 0;
    }
    return `${quoted}${"\\".repeat(backslashes * 2)}"`;
  }
  var CMD_ACTIVE_OR_NON_ASCII = /[^!-~]|[&|<>^%!(),;=]/;
  function quoteWindowsCmdArgument(value) {
    const quotes = value.split('"').length - 1;
    if (quotes > 0 && quotes % 2 === 0 && !CMD_ACTIVE_OR_NON_ASCII.test(value)) {
      return quoteWindowsArgumentLikeLibuv(value);
    }
    return quoteWindows(value, true);
  }
  function parseWindowsCommandLine(line) {
    const argv = [];
    let current = "";
    let quoted = false;
    let started = false;
    let index = 0;
    while (index < line.length) {
      const char = line.charAt(index);
      if (!started && /[ \t]/.test(char)) {
        index += 1;
        continue;
      }
      started = true;
      if (char === "\\") {
        let backslashes = 0;
        while (line[index] === "\\") {
          backslashes += 1;
          index += 1;
        }
        if (line[index] === '"') {
          current += "\\".repeat(Math.floor(backslashes / 2));
          if (backslashes % 2 === 1) {
            current += '"';
            index += 1;
          }
        } else {
          current += "\\".repeat(backslashes);
        }
        continue;
      }
      if (char === '"') {
        if (quoted && line[index + 1] === '"') {
          current += '"';
          index += 2;
          continue;
        }
        quoted = !quoted;
        index += 1;
        continue;
      }
      if (!quoted && /[ \t]/.test(char)) {
        argv.push(current);
        current = "";
        started = false;
        index += 1;
        continue;
      }
      current += char;
      index += 1;
    }
    if (started) {
      argv.push(current);
    }
    return argv;
  }

  class WindowsCmdLineBreakError extends Error {
    constructor() {
      super("cmd.exe cannot receive an argument containing a line break");
      this.name = "WindowsCmdLineBreakError";
    }
  }
  exports.WindowsCmdLineBreakError = WindowsCmdLineBreakError;
  function validateWindowsCmdArguments(values) {
    for (const value of values) {
      if (/[\r\n]/.test(value)) {
        throw new WindowsCmdLineBreakError;
      }
    }
  }
  function buildWindowsCmdShimCommandLine(program, args) {
    validateWindowsCmdArguments([program, ...args]);
    const inner = [program, ...args].map(quoteWindowsCmdArgument).join(" ");
    return `/d /v:off /s /c "${inner}"`;
  }
  var CMD_INTERPRETED_EXTENSIONS = [".cmd", ".bat"];
  function isCmdInterpretedProgram(program) {
    const lower = program.toLowerCase();
    return CMD_INTERPRETED_EXTENSIONS.some((extension) => lower.endsWith(extension));
  }
});

// ../../../projects/orca/src/packages/process-host/dist/windows-cmd-shim-resolution.js
var require_windows_cmd_shim_resolution = __commonJS(function(exports) {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.parseWindowsCmdShim = parseWindowsCmdShim;
  exports.resolveWindowsCmdShim = resolveWindowsCmdShim;
  var node_fs_1 = __require("node:fs");
  var node_path_1 = __require("node:path");
  var DISABLE_FLAG = "ORCA_DISABLE_CMD_SHIM_RESOLUTION";
  var MAX_SHIM_BYTES = 64 * 1024;
  var DP0 = String.raw`(?:%~dp0|%dp0%)\\?`;
  var DP0_NODE_EXE = `"${DP0}node\\.exe"`;
  var dp0Path = (group) => `"${DP0}(?<${group}>[^"\\r\\n]+)"`;
  var ECHO_OFF = String.raw`@echo off\n`;
  var FIND_DP0 = String.raw`GOTO start\n:find_dp0\nSET dp0=%~dp0\nEXIT /b\n:start\nSETLOCAL\nCALL :find_dp0\n`;
  var NODE_PATH_BLOCK = String.raw`(?:@IF NOT DEFINED NODE_PATH \(\n@SET "NODE_PATH=(?<nodePath>[^"\r\n]*)"\n\) ELSE \(\n@SET "NODE_PATH=(?<nodePathElse>[^"\r\n]*)"\n\)\n)?`;
  var PATHEXT_STRIP = String.raw`SET PATHEXT=%PATHEXT:;\.JS;=;%`;
  var NPM_PROG_NODE_SHIM = new RegExp(String.raw`^${ECHO_OFF}${FIND_DP0}IF EXIST ${DP0_NODE_EXE} \(\nSET "_prog=${DP0}node\.exe"\n\) ELSE \(\nSET "_prog=node"\n${PATHEXT_STRIP}\n\)\nendLocal & goto #_undefined_# 2>NUL \|\| title %COMSPEC% & "%_prog%" +${dp0Path("script")} +%\*$`, "i");
  var BRANCHED_NODE_SHIM = new RegExp(String.raw`^(?:@SETLOCAL\n)?${NODE_PATH_BLOCK}@?IF EXIST ${DP0_NODE_EXE} \(\n${DP0_NODE_EXE} +${dp0Path("script")} +%\*\n\) ELSE \(\n(?:@?SETLOCAL\n)?@?${PATHEXT_STRIP}\nnode +${dp0Path("scriptElse")} +%\*\n\)$`, "i");
  var NPM_DIRECT_SHIM = new RegExp(String.raw`^${ECHO_OFF}(?:${FIND_DP0})?${dp0Path("target")} +%\*$`, "i");
  var PNPM_DIRECT_SHIM = new RegExp(String.raw`^(?:@SETLOCAL\n)?@?${dp0Path("target")} +%\*$`, "i");
  var UNSAFE_SHIM_PATH = /[%^&|<>":\r\n]/;
  var DIRECT_TARGET_EXTENSIONS = [".exe", ".com"];
  function isPlainRelativePath(spelled) {
    return !UNSAFE_SHIM_PATH.test(spelled) && !node_path_1.win32.isAbsolute(spelled);
  }
  function canonicalize(contents) {
    return contents.replace(/^\uFEFF/, "").split(/\r?\n/).map((line) => line.trim()).filter((line) => line.length > 0).join(`
`);
  }
  function parseWindowsCmdShim(contents) {
    const canonical = canonicalize(contents);
    const prog = NPM_PROG_NODE_SHIM.exec(canonical)?.groups;
    if (prog?.script) {
      return isPlainRelativePath(prog.script) ? { kind: "node", script: prog.script } : null;
    }
    const branched = BRANCHED_NODE_SHIM.exec(canonical)?.groups;
    if (branched?.script) {
      if (branched.script !== branched.scriptElse || !isPlainRelativePath(branched.script)) {
        return null;
      }
      const nodePath = branched.nodePath;
      if (nodePath === undefined) {
        return { kind: "node", script: branched.script };
      }
      if (nodePath.includes("%") || branched.nodePathElse !== `${nodePath};%NODE_PATH%`) {
        return null;
      }
      return { kind: "node", script: branched.script, nodePathPrefix: nodePath };
    }
    for (const pattern of [NPM_DIRECT_SHIM, PNPM_DIRECT_SHIM]) {
      const target = pattern.exec(canonical)?.groups?.target;
      if (target) {
        return isPlainRelativePath(target) ? { kind: "direct", target } : null;
      }
    }
    return null;
  }
  var parseCache = new Map;
  var PARSE_CACHE_LIMIT = 256;
  var nodeCache = new Map;
  var NODE_CACHE_LIMIT = 256;
  function statFile(path) {
    try {
      const stats = (0, node_fs_1.statSync)(path);
      return stats.isFile() ? stats : null;
    } catch {
      return null;
    }
  }
  function readParsedShim(program) {
    const stats = statFile(program);
    if (!stats || stats.size > MAX_SHIM_BYTES) {
      return null;
    }
    const cached = parseCache.get(program);
    if (cached && cached.mtimeMs === stats.mtimeMs && cached.size === stats.size) {
      return cached.parsed;
    }
    let contents;
    try {
      contents = (0, node_fs_1.readFileSync)(program, "utf8");
    } catch {
      return null;
    }
    const parsed = parseWindowsCmdShim(contents);
    if (parseCache.size >= PARSE_CACHE_LIMIT) {
      parseCache.clear();
    }
    parseCache.set(program, { mtimeMs: stats.mtimeMs, size: stats.size, parsed });
    return parsed;
  }
  function firstEnvKey(env, name) {
    const lower = name.toLowerCase();
    return Object.keys(env).find((key) => key.toLowerCase() === lower && env[key] !== undefined);
  }
  var DEFAULT_PATHEXT = ".COM;.EXE;.BAT;.CMD;.VBS;.VBE;.JS;.JSE;.WSF;.WSH;.MSC";
  function resolveShimNode(directory, env) {
    const pathKey = firstEnvKey(env, "PATH");
    const pathValue = (pathKey ? env[pathKey] : undefined) ?? "";
    const pathExtKey = firstEnvKey(env, "PATHEXT");
    const pathExtValue = (pathExtKey ? env[pathExtKey] : undefined) || DEFAULT_PATHEXT;
    const key = `${directory}
${pathValue}
${pathExtValue}`;
    const cached = nodeCache.get(key);
    if (cached !== undefined && (cached === null || statFile(cached))) {
      return cached;
    }
    const resolved = probeShimNode(directory, pathValue, pathExtValue);
    if (nodeCache.size >= NODE_CACHE_LIMIT) {
      nodeCache.clear();
    }
    nodeCache.set(key, resolved);
    return resolved;
  }
  function probeShimNode(directory, pathValue, pathExtValue) {
    const sibling = node_path_1.win32.join(directory, "node.exe");
    if (statFile(sibling)) {
      return sibling;
    }
    const extensions = pathExtValue.split(";").map((extension) => extension.trim().toLowerCase()).filter((extension) => extension.startsWith("."));
    for (const entry of pathValue.split(";")) {
      const trimmed = entry.trim().replace(/^"(.*)"$/, "$1");
      if (!trimmed || !node_path_1.win32.isAbsolute(trimmed)) {
        continue;
      }
      for (const extension of extensions) {
        const candidate = node_path_1.win32.join(trimmed, `node${extension}`);
        if (!statFile(candidate)) {
          continue;
        }
        return extension === ".exe" ? candidate : null;
      }
    }
    return null;
  }
  function withNodePath(env, prefix) {
    const key = firstEnvKey(env, "NODE_PATH") ?? "NODE_PATH";
    const existing = env[key];
    return { ...env, [key]: existing ? `${prefix};${existing}` : prefix };
  }
  function resolveWindowsCmdShim(program, env) {
    const disableKey = firstEnvKey(env, DISABLE_FLAG);
    if (disableKey && env[disableKey]) {
      return null;
    }
    if (!node_path_1.win32.isAbsolute(program)) {
      return null;
    }
    const parsed = readParsedShim(program);
    if (!parsed) {
      return null;
    }
    const directory = node_path_1.win32.dirname(program);
    if (parsed.kind === "direct") {
      const target = node_path_1.win32.resolve(directory, parsed.target);
      const lower = target.toLowerCase();
      if (!DIRECT_TARGET_EXTENSIONS.some((extension) => lower.endsWith(extension))) {
        return null;
      }
      return statFile(target) ? { program: target, prefixArgs: [] } : null;
    }
    const script = node_path_1.win32.resolve(directory, parsed.script);
    if (!statFile(script)) {
      return null;
    }
    const node = resolveShimNode(directory, env);
    if (!node) {
      return null;
    }
    return {
      program: node,
      prefixArgs: [script],
      ...parsed.nodePathPrefix ? { env: withNodePath(env, parsed.nodePathPrefix) } : {}
    };
  }
});

// ../../../projects/orca/src/packages/process-host/dist/windows-path-executable.js
var require_windows_path_executable = __commonJS(function(exports) {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.clearWindowsPathExecutableCache = clearWindowsPathExecutableCache;
  exports.isBareWindowsExecutable = isBareWindowsExecutable;
  exports.resolveWindowsPathExecutableIfPresent = resolveWindowsPathExecutableIfPresent;
  exports.resolveWindowsPathExecutable = resolveWindowsPathExecutable;
  var node_fs_1 = __require("node:fs");
  var node_path_1 = __require("node:path");
  var windows_system_binary_1 = require_windows_system_binary();
  var LIBUV_WINDOWS_EXTENSIONS = [".com", ".exe"];
  var CMD_SHIM_EXTENSIONS = [".cmd", ".bat"];
  var CACHE_LIMIT = 256;
  var POSITIVE_CACHE_TTL_MS = 5000;
  var NEGATIVE_CACHE_TTL_MS = 5000;
  var executableCache = new Map;
  function clearWindowsPathExecutableCache() {
    executableCache.clear();
  }
  function pruneExecutableCache(now) {
    for (const [key, entry] of executableCache) {
      if (now >= entry.expiresAt) {
        executableCache.delete(key);
      }
    }
    if (executableCache.size >= CACHE_LIMIT) {
      executableCache.clear();
    }
  }
  function firstEnvKey(env, name) {
    const lower = name.toLowerCase();
    return Object.keys(env).find((key) => key.toLowerCase() === lower && env[key] !== undefined);
  }
  function defaultIsFile(filePath) {
    try {
      return (0, node_fs_1.statSync)(filePath).isFile();
    } catch (error) {
      const code = error instanceof Error && "code" in error ? error.code : undefined;
      if (code === "ENOENT" || code === "ENOTDIR") {
        return false;
      }
      try {
        return !(0, node_fs_1.lstatSync)(filePath).isDirectory();
      } catch {
        return false;
      }
    }
  }
  function isBareWindowsExecutable(program) {
    return program.length > 0 && !program.includes("/") && !program.includes("\\") && !program.includes(":") && !program.includes("\x00");
  }
  function candidateNames(program) {
    const lower = program.toLowerCase();
    if ([...LIBUV_WINDOWS_EXTENSIONS, ...CMD_SHIM_EXTENSIONS].some((ext) => lower.endsWith(ext))) {
      return [program];
    }
    return LIBUV_WINDOWS_EXTENSIONS.map((ext) => `${program}${ext}`);
  }
  function probeWindowsPath(program, pathValue, env, isFile) {
    const names = candidateNames(program);
    for (const rawEntry of pathValue.split(";")) {
      const trimmed = rawEntry.trim().replace(/^"(.*)"$/, "$1");
      if (!trimmed || !node_path_1.win32.isAbsolute(trimmed)) {
        continue;
      }
      for (const name of names) {
        const candidate = node_path_1.win32.join(trimmed, name);
        if (isFile(candidate)) {
          return candidate;
        }
      }
    }
    for (const name of names) {
      const candidate = (0, windows_system_binary_1.windowsSystem32Binary)(name, env);
      if (isFile(candidate)) {
        return candidate;
      }
    }
    return null;
  }
  function resolveWindowsPathExecutableIfPresent(program, env = process.env, platform = process.platform, isFile = defaultIsFile, options) {
    if (platform !== "win32" || !isBareWindowsExecutable(program)) {
      return program;
    }
    const pathKey = firstEnvKey(env, "PATH");
    const fallbackPathKey = pathKey ? undefined : firstEnvKey(process.env, "PATH");
    const pathValue = (pathKey ? env[pathKey] : fallbackPathKey ? process.env[fallbackPathKey] : undefined) ?? "";
    const systemRootKey = firstEnvKey(env, "SystemRoot") ?? firstEnvKey(env, "windir");
    const systemRootValue = (systemRootKey ? env[systemRootKey] : undefined) ?? "";
    const useCache = options?.cache ?? isFile === defaultIsFile;
    const now = useCache ? options?.now ? options.now() : Date.now() : 0;
    const cacheKey = useCache ? `${program}\x00${pathValue}\x00${systemRootValue}` : "";
    if (useCache) {
      const cached = executableCache.get(cacheKey);
      if (cached !== undefined) {
        if (now < cached.expiresAt) {
          if (cached.resolved === null) {
            return null;
          }
          if (isFile(cached.resolved)) {
            return cached.resolved;
          }
        }
        executableCache.delete(cacheKey);
      }
    }
    const resolved = probeWindowsPath(program, pathValue, env, isFile);
    if (useCache) {
      if (executableCache.size >= CACHE_LIMIT) {
        pruneExecutableCache(now);
      }
      executableCache.set(cacheKey, {
        resolved,
        expiresAt: now + (resolved !== null ? POSITIVE_CACHE_TTL_MS : NEGATIVE_CACHE_TTL_MS)
      });
    }
    return resolved;
  }
  function resolveWindowsPathExecutable(program, env = process.env, platform = process.platform, isFile = defaultIsFile, options) {
    const resolved = resolveWindowsPathExecutableIfPresent(program, env, platform, isFile, options);
    return resolved ?? (0, windows_system_binary_1.windowsSystem32Binary)(program, env);
  }
});

// ../../../projects/orca/src/packages/process-host/dist/wsl-distro-allowlist.js
var require_wsl_distro_allowlist = __commonJS(function(exports) {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.WSL_DISTRO_NOT_ALLOWLISTED_CODE = exports.WSL_DISTRO_ALLOWLIST_ENV = undefined;
  exports.parseWslDistroAllowlist = parseWslDistroAllowlist;
  exports.assertWslDistroAllowed = assertWslDistroAllowed;
  exports.WSL_DISTRO_ALLOWLIST_ENV = "ORCA_INTERNAL_WSL_DISTRO_ALLOWLIST";
  exports.WSL_DISTRO_NOT_ALLOWLISTED_CODE = "ORCA_WSL_DISTRO_NOT_ALLOWLISTED";
  var EXEMPT_FLAGS = new Set([
    "-l",
    "--list",
    "-v",
    "--verbose",
    "-q",
    "--quiet",
    "--running",
    "--all",
    "-o",
    "--online",
    "--status",
    "--version",
    "--help"
  ]);
  var DISTRO_FLAGS = new Set([
    "-d",
    "--distribution",
    "--distribution-id",
    "-t",
    "--terminate",
    "--unregister"
  ]);
  var VALUE_FLAGS = new Set(["-u", "--user", "--cd", "--shell-type"]);
  var COMMAND_START = new Set(["--exec", "-e", "--"]);
  var DISTRO_NAME = /^[A-Za-z0-9._-]+$/;
  var parsedFor;
  var parsedAllowlist = null;
  var warnedMalformed = false;
  function parseWslDistroAllowlist(value) {
    const names = value.split(",").map((name) => name.trim());
    if (names.some((name) => !DISTRO_NAME.test(name))) {
      return null;
    }
    return new Set(names.map((name) => name.toLowerCase()));
  }
  function isWslProgram(program) {
    const base = program.slice(Math.max(program.lastIndexOf("/"), program.lastIndexOf("\\")) + 1);
    const lower = base.toLowerCase();
    return lower === "wsl" || lower === "wsl.exe";
  }
  function refusalReason(args, allowlist) {
    const targets = [];
    let exemptOnly = true;
    for (let index = 0;index < args.length; index++) {
      const arg = args[index];
      if (COMMAND_START.has(arg) || !arg.startsWith("-")) {
        exemptOnly = false;
        break;
      }
      if (DISTRO_FLAGS.has(arg)) {
        exemptOnly = false;
        const name = args[index + 1];
        targets.push(arg === "--distribution-id" ? "" : name ?? "");
        index++;
        continue;
      }
      if (arg === "--shutdown") {
        return "wsl --shutdown stops every distro";
      }
      if (VALUE_FLAGS.has(arg)) {
        index++;
      }
      if (!EXEMPT_FLAGS.has(arg)) {
        exemptOnly = false;
      }
    }
    if (exemptOnly) {
      return null;
    }
    if (allowlist === null) {
      return `${exports.WSL_DISTRO_ALLOWLIST_ENV} is malformed, so no distro is allowed`;
    }
    if (targets.length === 0) {
      return "the call does not name a distro";
    }
    const refused = targets.find((name) => !allowlist.has(name.toLowerCase()));
    return refused === undefined ? null : `distro "${refused}" is not on the allowlist`;
  }
  function readAllowlist(value) {
    if (parsedFor !== value) {
      parsedFor = value;
      parsedAllowlist = parseWslDistroAllowlist(value);
      if (parsedAllowlist === null && !warnedMalformed) {
        warnedMalformed = true;
        console.warn(`[process-host] ${exports.WSL_DISTRO_ALLOWLIST_ENV} is malformed; refusing every WSL distro exec`);
      }
    }
    return parsedAllowlist;
  }
  function assertWslDistroAllowed(program, args) {
    const value = process.env[exports.WSL_DISTRO_ALLOWLIST_ENV];
    if (value === undefined) {
      return;
    }
    if (!isWslProgram(program)) {
      return;
    }
    const argv = typeof args === "string" ? args.split(/\s+/).filter(Boolean) : args;
    const reason = refusalReason(argv, readAllowlist(value));
    if (reason !== null) {
      throw Object.assign(new Error(`WSL exec refused: ${reason}`), {
        code: exports.WSL_DISTRO_NOT_ALLOWLISTED_CODE
      });
    }
  }
});

// ../../../projects/orca/src/packages/process-host/dist/wsl-not-installed-latch.js
var require_wsl_not_installed_latch = __commonJS(function(exports) {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.WSL_NOT_INSTALLED_CODE = undefined;
  exports.latchWslNotInstalled = latchWslNotInstalled;
  exports.isWslNotInstalledLatched = isWslNotInstalledLatched;
  exports.assertWslNotLatchedAbsent = assertWslNotLatchedAbsent;
  exports.WSL_NOT_INSTALLED_CODE = "ENOENT";
  var wslNotInstalled = false;
  function isWslProgram(program) {
    const base = program.slice(Math.max(program.lastIndexOf("/"), program.lastIndexOf("\\")) + 1);
    const lower = base.toLowerCase();
    return lower === "wsl" || lower === "wsl.exe";
  }
  function latchWslNotInstalled() {
    wslNotInstalled = true;
  }
  function isWslNotInstalledLatched() {
    return wslNotInstalled;
  }
  function assertWslNotLatchedAbsent(program) {
    if (wslNotInstalled && isWslProgram(program)) {
      throw Object.assign(new Error("wsl.exe not spawned: WSL is not installed"), {
        code: exports.WSL_NOT_INSTALLED_CODE
      });
    }
  }
});

// ../../../projects/orca/src/packages/process-host/dist/spawn-resolution.js
var require_spawn_resolution = __commonJS(function(exports) {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.resolveSpawn = resolveSpawn;
  var windows_command_line_1 = require_windows_command_line();
  var windows_cmd_shim_resolution_1 = require_windows_cmd_shim_resolution();
  var windows_path_executable_1 = require_windows_path_executable();
  var wsl_distro_allowlist_1 = require_wsl_distro_allowlist();
  var wsl_not_installed_latch_1 = require_wsl_not_installed_latch();
  function resolveSpawn(spec, platform) {
    const args = spec.args ?? [];
    (0, wsl_not_installed_latch_1.assertWslNotLatchedAbsent)(spec.program);
    (0, wsl_distro_allowlist_1.assertWslDistroAllowed)(spec.program, args);
    const base = {
      cwd: spec.cwd,
      env: spec.env,
      stdio: spec.stdio ?? ["pipe", "pipe", "pipe"],
      serialization: spec.serialization,
      windowsHide: true,
      detached: spec.detached,
      windowsVerbatimArguments: spec.windowsVerbatimArguments,
      shell: false,
      ...spec.terminationBarrier && platform !== "win32" ? { detached: true } : {}
    };
    const program = (0, windows_path_executable_1.resolveWindowsPathExecutable)(spec.program, spec.env ?? process.env, platform);
    if (platform !== "win32" || !(0, windows_command_line_1.isCmdInterpretedProgram)(program)) {
      return { file: program, args, options: base };
    }
    const shim = (0, windows_cmd_shim_resolution_1.resolveWindowsCmdShim)(program, spec.env ?? process.env);
    if (shim) {
      return {
        file: shim.program,
        args: [...shim.prefixArgs, ...args],
        options: {
          ...base,
          ...shim.env ? { env: shim.env } : {},
          windowsVerbatimArguments: undefined
        }
      };
    }
    const comSpec = spec.env?.ComSpec ?? process.env.ComSpec ?? "cmd.exe";
    return {
      file: comSpec,
      args: [(0, windows_command_line_1.buildWindowsCmdShimCommandLine)(program, args)],
      options: { ...base, windowsVerbatimArguments: true }
    };
  }
});

// ../../../projects/orca/src/packages/process-host/dist/spawn-observer.js
var require_spawn_observer = __commonJS(function(exports) {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.E2E_USER_DATA_DIR_ENV = exports.E2E_SPAWN_LOG_ENV = undefined;
  exports.setSpawnObserver = setSpawnObserver;
  exports.notifySpawnObserver = notifySpawnObserver;
  exports.hasSpawnObserver = hasSpawnObserver;
  var node_fs_1 = __require("node:fs");
  var observer = null;
  exports.E2E_SPAWN_LOG_ENV = "ORCA_E2E_SPAWN_LOG";
  exports.E2E_USER_DATA_DIR_ENV = "ORCA_E2E_USER_DATA_DIR";
  function e2eSpawnLog() {
    return process.env[exports.E2E_USER_DATA_DIR_ENV] && process.env[exports.E2E_SPAWN_LOG_ENV] || undefined;
  }
  function setSpawnObserver(next) {
    observer = next;
  }
  function notifySpawnObserver(command, args, blockMs) {
    observer?.(command, args, blockMs);
    const log = e2eSpawnLog();
    if (log) {
      try {
        const limit = Error.stackTraceLimit;
        Error.stackTraceLimit = 60;
        const raw = new Error("spawn-log caller").stack ?? "";
        Error.stackTraceLimit = limit;
        const stack = raw.split(`
`).slice(2).map((line) => line.trim()).filter((line) => !/\((node:|<anonymous>)|^at (new Promise|process\.)/.test(line)).slice(0, 30);
        (0, node_fs_1.appendFileSync)(log, `${JSON.stringify({ file: command, args, at: Date.now(), stack })}
`);
      } catch {}
    }
  }
  function hasSpawnObserver() {
    return observer !== null || e2eSpawnLog() !== undefined;
  }
});

// ../../../projects/orca/src/packages/process-host/dist/native-executable-resolution.js
var require_native_executable_resolution = __commonJS(function(exports) {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.nativeExecutableResolver = exports.NativeExecutableResolver = undefined;
  var node_fs_1 = __require("node:fs");
  var promises_1 = __require("node:fs/promises");
  var node_path_1 = __require("node:path");
  var NATIVE_LOOKUP = /* @__PURE__ */ Symbol("native lookup required");
  function stamp(stats) {
    return [stats.dev, stats.ino, stats.size, stats.mtimeMs, stats.ctimeMs, stats.mode].join(":");
  }
  function statFailure(error) {
    return error && typeof error === "object" && "code" in error && (error.code === "ENOENT" || error.code === "ENOTDIR") ? null : NATIVE_LOOKUP;
  }
  function probeSync(file) {
    let stats;
    try {
      stats = (0, node_fs_1.statSync)(file);
    } catch (error) {
      return statFailure(error);
    }
    if (!stats.isFile()) {
      return NATIVE_LOOKUP;
    }
    try {
      (0, node_fs_1.accessSync)(file, node_fs_1.constants.X_OK);
      return stamp(stats);
    } catch {
      return NATIVE_LOOKUP;
    }
  }
  async function probeAsync(file) {
    let stats;
    try {
      stats = await (0, promises_1.stat)(file);
    } catch (error) {
      return statFailure(error);
    }
    if (!stats.isFile()) {
      return NATIVE_LOOKUP;
    }
    try {
      await (0, promises_1.access)(file, node_fs_1.constants.X_OK);
      return stamp(stats);
    } catch {
      return NATIVE_LOOKUP;
    }
  }

  class NativeExecutableResolver {
    platform;
    now;
    entries = new Map;
    pending = new Map;
    constructor(platform = process.platform, now = () => performance.now()) {
      this.platform = platform;
      this.now = now;
    }
    key(program, env) {
      const path = env.PATH;
      return this.platform === "darwin" && program.length > 0 && !program.includes("/") && !program.includes("\x00") && typeof path === "string" && path.length > 0 && path.split(":").every((entry) => node_path_1.posix.isAbsolute(entry)) ? JSON.stringify([program, path]) : null;
    }
    store(key, entry) {
      if (!this.entries.has(key) && this.entries.size >= 512) {
        const oldest = this.entries.keys().next().value;
        if (oldest !== undefined) {
          this.entries.delete(oldest);
        }
      }
      this.entries.set(key, entry);
    }
    *lookup(program, path, key) {
      const native = { program, file: program };
      if (key === null) {
        return native;
      }
      let previous = this.entries.get(key);
      if (previous && previous.expiresAt <= this.now()) {
        this.entries.delete(key);
        previous = undefined;
      }
      if (previous?.file === null) {
        return native;
      }
      if (previous?.file) {
        const validated = yield previous.file;
        if (this.entries.get(key) !== previous || previous.file === null) {
          return native;
        }
        if (validated === previous.stamp) {
          return { program, file: previous.file, key, entry: previous };
        }
        this.entries.delete(key);
        previous = undefined;
      }
      for (const directory of path.split(":")) {
        const file = `${directory}/${program}`;
        const found = yield file;
        if (found === NATIVE_LOOKUP) {
          return native;
        }
        if (found !== null) {
          if (this.entries.get(key) !== previous) {
            return native;
          }
          const entry = { file, stamp: found, expiresAt: this.now() + 30000 };
          this.store(key, entry);
          return { program, file, key, entry };
        }
      }
      if (this.entries.get(key) === previous) {
        this.entries.delete(key);
      }
      return native;
    }
    resolve(program, env = process.env) {
      const walk = this.lookup(program, env.PATH, this.key(program, env));
      let step = walk.next();
      while (!step.done) {
        step = walk.next(probeSync(step.value));
      }
      return step.value;
    }
    resolveAsync(program, env = process.env) {
      const key = this.key(program, env);
      const path = env.PATH;
      if (key !== null) {
        const pending = this.pending.get(key);
        if (pending) {
          return pending;
        }
      }
      const lookup = async () => {
        const walk = this.lookup(program, path, key);
        let step = walk.next();
        while (!step.done) {
          step = walk.next(await probeAsync(step.value));
        }
        return step.value;
      };
      const result = lookup();
      if (key !== null) {
        if (this.pending.size >= 512) {
          const oldest = this.pending.keys().next().value;
          if (oldest !== undefined) {
            this.pending.delete(oldest);
          }
        }
        this.pending.set(key, result);
        const cleanup = () => {
          if (this.pending.get(key) === result) {
            this.pending.delete(key);
          }
        };
        result.then(cleanup, cleanup);
      }
      return result;
    }
    file(selection, env = process.env) {
      const { key, entry } = selection;
      return key && entry && (key !== JSON.stringify([selection.program, env.PATH]) || entry.expiresAt <= this.now() || this.entries.get(key) !== entry || entry.file === null) ? selection.program : selection.file;
    }
    nativeFallbackStarted(selection) {
      if (selection.key && this.entries.get(selection.key) === selection.entry && selection.entry) {
        selection.entry.file = null;
      }
    }
  }
  exports.NativeExecutableResolver = NativeExecutableResolver;
  exports.nativeExecutableResolver = new NativeExecutableResolver;
});

// ../../../projects/orca/src/packages/process-host/dist/native-process-spawn.js
var require_native_process_spawn = __commonJS(function(exports) {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.dropInheritedNiceBoost = dropInheritedNiceBoost;
  exports.spawnNativeProcess = spawnNativeProcess;
  exports.spawnNativeProcessSync = spawnNativeProcessSync;
  exports.execNativeFileSync = execNativeFileSync;
  var node_child_process_1 = __require("node:child_process");
  var node_os_1 = __require("node:os");
  var native_executable_resolution_1 = require_native_executable_resolution();
  var windows_path_executable_1 = require_windows_path_executable();
  function eligible(options) {
    const stdio = options.stdio;
    return !options.shell && options.uid === undefined && options.gid === undefined && (stdio === undefined || typeof stdio === "string" || stdio.every((value) => value == null || typeof value === "number" || value === "pipe" || value === "ignore" || value === "inherit" || value === "overlapped"));
  }
  function spawnFailure(error) {
    return error instanceof Error && "syscall" in error && typeof error.syscall === "string" && /^spawn(?:Sync)?(?: |$)/.test(error.syscall);
  }
  var CHROMIUM_UI_THREAD_NICE = -8;
  function dropInheritedNiceBoost(pid) {
    if (process.platform !== "linux" || !pid) {
      return;
    }
    try {
      if ((0, node_os_1.getPriority)(pid) === CHROMIUM_UI_THREAD_NICE) {
        (0, node_os_1.setPriority)(pid, node_os_1.constants.priority.PRIORITY_NORMAL);
      }
    } catch {}
  }
  function spawnNativeProcess(program, args, options, selection, observe) {
    let startedAt = performance.now();
    const safeProgram = options.shell ? program : (0, windows_path_executable_1.resolveWindowsPathExecutable)(program, options.env);
    const selected = eligible(options) && options.timeout === undefined && options.signal === undefined ? selection ?? native_executable_resolution_1.nativeExecutableResolver.resolve(safeProgram, options.env) : { program: safeProgram, file: safeProgram };
    const file = native_executable_resolution_1.nativeExecutableResolver.file(selected, options.env);
    const launch = (binary) => {
      try {
        const child = (0, node_child_process_1.spawn)(binary, [...args], {
          ...options,
          ...binary !== safeProgram ? { argv0: options.argv0 || safeProgram } : {}
        });
        dropInheritedNiceBoost(child.pid);
        return child;
      } finally {
        observe?.(binary, args, performance.now() - startedAt);
        startedAt = performance.now();
      }
    };
    let child;
    try {
      child = launch(file);
    } catch (error) {
      if (file === safeProgram || !spawnFailure(error)) {
        throw error;
      }
      const fallback = launch(safeProgram);
      if (fallback.pid && fallback.pid > 0) {
        native_executable_resolution_1.nativeExecutableResolver.nativeFallbackStarted(selected);
      }
      return fallback;
    }
    if (file === safeProgram || child.pid && child.pid > 0) {
      return child;
    }
    child.on("error", () => {});
    const fallback = launch(safeProgram);
    if (fallback.pid && fallback.pid > 0) {
      native_executable_resolution_1.nativeExecutableResolver.nativeFallbackStarted(selected);
    }
    return fallback;
  }
  function noChildSyncFailure(result) {
    if (result === null || typeof result !== "object") {
      return false;
    }
    const value = result;
    return value.pid === 0 && value.status === null && value.signal === null && spawnFailure(value.error ?? result);
  }
  function logicalError(error, file, program) {
    if (!(error instanceof Error) || file === program) {
      return;
    }
    for (const prefix of ["Command failed: ", "spawnSync ", "spawn "]) {
      if (error.message.startsWith(`${prefix}${file}`)) {
        error.message = `${prefix}${program}${error.message.slice(prefix.length + file.length)}`;
        break;
      }
    }
  }
  function runNativeSync(program, args, options, run, started, observe) {
    let startedAt = performance.now();
    const safeProgram = options.shell ? program : (0, windows_path_executable_1.resolveWindowsPathExecutable)(program, options.env);
    const deadline = options.timeout && options.timeout > 0 ? startedAt + options.timeout : null;
    const selected = eligible(options) ? native_executable_resolution_1.nativeExecutableResolver.resolve(safeProgram, options.env) : { program: safeProgram, file: safeProgram };
    const file = native_executable_resolution_1.nativeExecutableResolver.file(selected, options.env);
    const launch = (binary) => {
      try {
        return run(binary, {
          ...options,
          ...binary !== safeProgram ? { argv0: options.argv0 || safeProgram } : {},
          ...deadline ? { timeout: Math.max(1, Math.ceil(deadline - performance.now())) } : {}
        });
      } catch (error) {
        logicalError(error, binary, program);
        throw error;
      } finally {
        observe?.(binary, args, performance.now() - startedAt);
        startedAt = performance.now();
      }
    };
    let result;
    try {
      result = launch(file);
    } catch (error) {
      if (file === safeProgram || !noChildSyncFailure(error) || deadline && performance.now() >= deadline) {
        throw error;
      }
      try {
        const fallback = launch(safeProgram);
        if (started(fallback)) {
          native_executable_resolution_1.nativeExecutableResolver.nativeFallbackStarted(selected);
        }
        return fallback;
      } catch (fallbackError) {
        if (fallbackError && typeof fallbackError === "object" && "pid" in fallbackError && typeof fallbackError.pid === "number" && fallbackError.pid > 0) {
          native_executable_resolution_1.nativeExecutableResolver.nativeFallbackStarted(selected);
        }
        throw fallbackError;
      }
    }
    if (file !== safeProgram && noChildSyncFailure(result) && (!deadline || performance.now() < deadline)) {
      result = launch(safeProgram);
      if (started(result)) {
        native_executable_resolution_1.nativeExecutableResolver.nativeFallbackStarted(selected);
      }
    }
    if (result && typeof result === "object" && "error" in result) {
      logicalError(result.error, file, program);
    }
    return result;
  }
  function spawnNativeProcessSync(program, args, options, observe) {
    return runNativeSync(program, args, options, (file, opts) => (0, node_child_process_1.spawnSync)(file, [...args], { ...opts, encoding: null }), (result) => result.pid > 0, observe);
  }
  function execNativeFileSync(program, args, options, observe) {
    return runNativeSync(program, args, options, (file, opts) => (0, node_child_process_1.execFileSync)(file, [...args], opts), () => true, observe);
  }
});

// ../../../projects/orca/src/packages/process-host/dist/spawn-process.js
var require_spawn_process = __commonJS(function(exports) {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.spawnProcess = spawnProcess;
  exports.setDefaultProcessLauncher = setDefaultProcessLauncher;
  exports.launchWithDefaultProcessLauncher = launchWithDefaultProcessLauncher;
  exports.terminateChild = terminateChild;
  var spawn_resolution_1 = require_spawn_resolution();
  var spawn_observer_1 = require_spawn_observer();
  var native_process_spawn_1 = require_native_process_spawn();
  function spawnProcess(spec, selection) {
    const resolved = (0, spawn_resolution_1.resolveSpawn)(spec, process.platform);
    return (0, native_process_spawn_1.spawnNativeProcess)(resolved.file, resolved.args, resolved.options, selection?.program === resolved.file ? selection : undefined, (0, spawn_observer_1.hasSpawnObserver)() ? spawn_observer_1.notifySpawnObserver : undefined);
  }
  var defaultLauncher = null;
  function setDefaultProcessLauncher(next) {
    defaultLauncher = next;
  }
  function launchWithDefaultProcessLauncher(spec, outputCapture = "head") {
    return spec.launch ? spec.launch(spec, outputCapture) : defaultLauncher?.(spec, outputCapture) ?? null;
  }
  function terminateChild(child, signal) {
    try {
      child.kill(signal);
    } catch {}
  }
});

// ../../../projects/orca/src/packages/process-host/dist/process-tree-kill-gate.js
var require_process_tree_kill_gate = __commonJS(function(exports) {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.setProcessTreeKillGate = setProcessTreeKillGate;
  exports.admitProcessTreeKill = admitProcessTreeKill;
  var gate = null;
  function setProcessTreeKillGate(next) {
    gate = next;
  }
  function admitProcessTreeKill(kill) {
    try {
      return gate?.(kill) ?? true;
    } catch {
      return true;
    }
  }
});

// ../../../projects/orca/src/packages/process-host/dist/windows-tree-kill.js
var require_windows_tree_kill = __commonJS(function(exports) {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.WINDOWS_TASKKILL_AFTER_ROOT_EXIT_MS = exports.WINDOWS_TASKKILL_DEADLINE_MS = exports.WINDOWS_TASKKILL_WAIT_MS = undefined;
  exports.trackedWindowsTreeKill = trackedWindowsTreeKill;
  exports.windowsTreeKillFor = windowsTreeKillFor;
  exports.inFlightWindowsTreeKill = inFlightWindowsTreeKill;
  exports.startWindowsTreeKill = startWindowsTreeKill;
  exports.waitForWindowsTreeKill = waitForWindowsTreeKill;
  exports._setWindowsTaskkillLauncherForTests = _setWindowsTaskkillLauncherForTests;
  var node_child_process_1 = __require("node:child_process");
  var node_os_1 = __require("node:os");
  var windows_system_binary_1 = require_windows_system_binary();
  exports.WINDOWS_TASKKILL_WAIT_MS = 5000;
  exports.WINDOWS_TASKKILL_DEADLINE_MS = 30000;
  exports.WINDOWS_TASKKILL_AFTER_ROOT_EXIT_MS = 2000;
  var launchSystemTaskkill = (rootPid) => (0, node_child_process_1.spawn)((0, windows_system_binary_1.windowsSystem32Binary)("taskkill.exe"), ["/pid", String(rootPid), "/t", "/f"], {
    stdio: "ignore",
    windowsHide: true,
    shell: false
  });
  var launchTaskkill = launchSystemTaskkill;
  var treeKills = new WeakMap;
  function trackedWindowsTreeKill(child) {
    const kill = treeKills.get(child);
    return kill && kill.verdict() !== "unverifiable" ? kill : undefined;
  }
  function windowsTreeKillFor(child) {
    return treeKills.get(child);
  }
  function inFlightWindowsTreeKill(child) {
    const kill = treeKills.get(child);
    return kill?.verdict() === "live" ? kill.settled : undefined;
  }
  function startWindowsTreeKill(child, rootPid, killRoot) {
    const existing = trackedWindowsTreeKill(child);
    if (existing) {
      return existing;
    }
    let verdict = "live";
    let resolveSettled = () => {};
    const settled = new Promise((resolve) => {
      resolveSettled = resolve;
    });
    const kill = { verdict: () => verdict, settled };
    treeKills.set(child, kill);
    let killer;
    let deadline;
    let afterRootExit;
    const abandon = () => {
      try {
        killer?.kill();
      } catch {}
      finish("unverifiable");
    };
    const onRootExit = () => {
      afterRootExit ??= setTimeout(abandon, exports.WINDOWS_TASKKILL_AFTER_ROOT_EXIT_MS);
      afterRootExit.unref?.();
    };
    function finish(next) {
      if (verdict !== "live") {
        return;
      }
      verdict = next;
      clearTimeout(deadline);
      clearTimeout(afterRootExit);
      child.off("exit", onRootExit);
      if (next === "unverifiable") {
        killRoot();
      }
      resolveSettled(next);
    }
    try {
      killer = launchTaskkill(rootPid);
    } catch {
      finish("unverifiable");
      return kill;
    }
    if (process.platform === "win32" && killer.pid !== undefined) {
      try {
        if ((0, node_os_1.getPriority)(killer.pid) > node_os_1.constants.priority.PRIORITY_NORMAL) {
          (0, node_os_1.setPriority)(killer.pid, node_os_1.constants.priority.PRIORITY_NORMAL);
        }
      } catch {}
    }
    killer.once("error", () => finish("unverifiable"));
    killer.once("close", (code) => finish(code === 0 ? "exited" : "unverifiable"));
    deadline = setTimeout(abandon, exports.WINDOWS_TASKKILL_DEADLINE_MS);
    deadline.unref?.();
    child.once("exit", onRootExit);
    if (childProcessExited(child)) {
      onRootExit();
    }
    return kill;
  }
  function waitForWindowsTreeKill(kill, waitMs = exports.WINDOWS_TASKKILL_WAIT_MS) {
    if (kill.verdict() !== "live") {
      return Promise.resolve(kill.verdict() === "exited");
    }
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(false), waitMs);
      timer.unref?.();
      kill.settled.then((verdict) => {
        clearTimeout(timer);
        resolve(verdict === "exited");
      });
    });
  }
  function childProcessExited(child) {
    return (child.exitCode ?? null) !== null || (child.signalCode ?? null) !== null;
  }
  function _setWindowsTaskkillLauncherForTests(launcher) {
    launchTaskkill = launcher ?? launchSystemTaskkill;
  }
});

// ../../../projects/orca/src/packages/process-host/dist/process-tree-termination.js
var require_process_tree_termination = __commonJS(function(exports) {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.signalProcessTree = signalProcessTree;
  exports.forceTerminateProcessTree = forceTerminateProcessTree;
  exports.childProcessHasExited = childProcessHasExited;
  exports.posixProcessGroupQuiet = posixProcessGroupQuiet;
  exports.processGroupExists = processGroupExists;
  var node_child_process_1 = __require("node:child_process");
  var process_tree_kill_gate_1 = require_process_tree_kill_gate();
  var windows_tree_kill_1 = require_windows_tree_kill();
  var PROBE_INTERVAL_MS = 25;
  var SUBPROCESS_TIMEOUT_MS = 2000;
  var MAX_PS_OUTPUT_BYTES = 8 * 1024 * 1024;
  function signalProcessTree(child, signal) {
    if (!child.pid) {
      killRoot(child, signal);
      return Promise.resolve(true);
    }
    if (process.platform === "win32") {
      const tracked = (0, windows_tree_kill_1.trackedWindowsTreeKill)(child);
      if (tracked) {
        return (0, windows_tree_kill_1.waitForWindowsTreeKill)(tracked);
      }
      if (childProcessHasExited(child)) {
        killRoot(child, signal);
        return Promise.resolve(false);
      }
      return taskkillTree(child, child.pid, signal);
    }
    if (!(0, process_tree_kill_gate_1.admitProcessTreeKill)({
      pid: child.pid,
      site: "run-process-tree",
      scope: "posix-process-group"
    })) {
      killRoot(child, signal);
      return Promise.resolve(false);
    }
    try {
      process.kill(-child.pid, signal);
      return Promise.resolve(true);
    } catch {
      return Promise.resolve(!processGroupExists(child.pid));
    }
  }
  async function forceTerminateProcessTree(child) {
    const signaled = await signalProcessTree(child, "SIGKILL");
    if (!signaled) {
      return false;
    }
    if (process.platform !== "win32" && child.pid) {
      return waitForPosixProcessGroupQuiescence(child.pid);
    }
    return true;
  }
  function childProcessHasExited(child) {
    return (child.exitCode ?? null) !== null || (child.signalCode ?? null) !== null;
  }
  function taskkillTree(child, rootPid, signal) {
    if (!(0, process_tree_kill_gate_1.admitProcessTreeKill)({ pid: rootPid, site: "run-process-tree", scope: "win-taskkill-tree" })) {
      killRoot(child, signal);
      return Promise.resolve(false);
    }
    return (0, windows_tree_kill_1.waitForWindowsTreeKill)((0, windows_tree_kill_1.startWindowsTreeKill)(child, rootPid, () => killRoot(child, signal)));
  }
  async function posixProcessGroupQuiet(processGroupId) {
    if (!processGroupExists(processGroupId)) {
      return true;
    }
    const states = await readPosixProcessGroupStates(processGroupId);
    return states !== null && states.every((state) => state.startsWith("Z"));
  }
  async function waitForPosixProcessGroupQuiescence(processGroupId) {
    const deadline = Date.now() + SUBPROCESS_TIMEOUT_MS;
    while (true) {
      if (!processGroupExists(processGroupId)) {
        return true;
      }
      const states = await readPosixProcessGroupStates(processGroupId);
      if (states ? states.every((state) => state.startsWith("Z")) : !processGroupExists(processGroupId)) {
        return true;
      }
      if (Date.now() >= deadline) {
        return false;
      }
      await new Promise((resolve) => setTimeout(resolve, PROBE_INTERVAL_MS));
    }
  }
  var runningTableRead;
  var queuedTableRead;
  function indexGroupStates(output) {
    if (output === null) {
      return null;
    }
    const groups = new Map;
    for (const line of output.split(`
`)) {
      const match = line.trim().match(/^(\d+)\s+(\S+)/);
      if (match) {
        const id = Number(match[1]);
        const states = groups.get(id);
        if (states) {
          states.push(match[2]);
        } else {
          groups.set(id, [match[2]]);
        }
      }
    }
    return groups;
  }
  function startTableRead() {
    runningTableRead = readPosixProcessTable().then(indexGroupStates).finally(() => {
      runningTableRead = undefined;
    });
    return runningTableRead;
  }
  function readTableAfterNow() {
    if (!runningTableRead) {
      return startTableRead();
    }
    queuedTableRead ??= runningTableRead.then(() => {
      queuedTableRead = undefined;
      return startTableRead();
    });
    return queuedTableRead;
  }
  function readPosixProcessGroupStates(processGroupId) {
    return readTableAfterNow().then((groups) => groups ? groups.get(processGroupId) ?? [] : null);
  }
  function readPosixProcessTable() {
    return new Promise((resolve) => {
      let probe;
      try {
        probe = (0, node_child_process_1.spawn)("ps", ["-axo", "pgid=,state="], {
          stdio: ["ignore", "pipe", "ignore"],
          windowsHide: true,
          shell: false
        });
      } catch {
        resolve(null);
        return;
      }
      let output = "";
      let truncated = false;
      let settled = false;
      const finish = (table) => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);
        resolve(table);
      };
      probe.stdout?.on("data", (chunk) => {
        const text = chunk.toString();
        if (output.length + text.length > MAX_PS_OUTPUT_BYTES) {
          truncated = true;
          return;
        }
        output += text;
      });
      probe.stdout?.on("error", () => {});
      probe.once("error", () => finish(null));
      probe.once("close", (code) => {
        if (code !== 0 || truncated) {
          finish(null);
          return;
        }
        finish(output);
      });
      const timer = setTimeout(() => {
        probe.kill();
        finish(null);
      }, SUBPROCESS_TIMEOUT_MS);
      timer.unref?.();
    });
  }
  function processGroupExists(processGroupId) {
    try {
      process.kill(-processGroupId, 0);
      return true;
    } catch (error) {
      return !(typeof error === "object" && error !== null && ("code" in error) && error.code === "ESRCH");
    }
  }
  function killRoot(child, signal) {
    try {
      child.kill(signal);
    } catch {}
  }
});

// ../../../projects/orca/src/packages/process-host/dist/posix-group-termination.js
var require_posix_group_termination = __commonJS(function(exports) {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.PROCESS_EXIT_GRACE_MS = undefined;
  exports.createPosixGroupTermination = createPosixGroupTermination;
  var promises_1 = __require("node:timers/promises");
  var process_tree_termination_1 = require_process_tree_termination();
  exports.PROCESS_EXIT_GRACE_MS = 2000;
  function createPosixGroupTermination(child, onTerminated, waitForGroup = false) {
    let stopping = false;
    let reported = false;
    let attempt;
    let grace;
    let resolveAttempt;
    const report = () => {
      if (reported) {
        return;
      }
      reported = true;
      clearTimeout(grace);
      onTerminated();
      resolveAttempt?.(true);
    };
    const absent = () => !child.pid || !(0, process_tree_termination_1.processGroupExists)(child.pid);
    return {
      stop() {
        if (attempt) {
          return attempt;
        }
        stopping = true;
        attempt = new Promise((resolve) => {
          resolveAttempt = resolve;
        });
        if (reported || absent()) {
          report();
          resolveAttempt?.(true);
          return attempt;
        }
        (0, process_tree_termination_1.signalProcessTree)(child).catch(() => false);
        if (absent()) {
          report();
          return attempt;
        }
        grace = setTimeout(() => {
          (0, process_tree_termination_1.forceTerminateProcessTree)(child).catch(() => false).then(async (verified) => {
            if (verified) {
              report();
            } else {
              try {
                child.kill("SIGKILL");
              } catch {}
              if (waitForGroup && child.pid) {
                while (!reported && !await (0, process_tree_termination_1.posixProcessGroupQuiet)(child.pid)) {
                  await (0, promises_1.setTimeout)(1000);
                }
                report();
              }
            }
            resolveAttempt?.(verified);
          });
        }, exports.PROCESS_EXIT_GRACE_MS);
        if (!waitForGroup) {
          grace.unref?.();
        }
        return attempt;
      },
      close() {
        if (!stopping || absent()) {
          report();
        }
      }
    };
  }
});

// ../../../projects/orca/src/packages/process-host/dist/growing-byte-buffer.js
var require_growing_byte_buffer = __commonJS(function(exports) {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.GrowingByteBuffer = undefined;

  class GrowingByteBuffer {
    storage = Buffer.alloc(0);
    start = 0;
    length = 0;
    get byteLength() {
      return this.length;
    }
    append(bytes) {
      if (bytes.byteLength === 0) {
        return;
      }
      const required = this.length + bytes.byteLength;
      if (this.start + required > this.storage.byteLength) {
        this.reclaimHeadRoom(required);
      }
      const source = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      source.copy(this.storage, this.start + this.length);
      this.length = required;
    }
    appendRetainedSuffix(bytes, maxBytes) {
      if (!Number.isSafeInteger(maxBytes) || maxBytes < 0) {
        throw new RangeError("Retained suffix limit must be a non-negative safe integer");
      }
      if (maxBytes === 0) {
        this.clear();
        return;
      }
      const source = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      if (source.byteLength >= maxBytes) {
        this.storage = Buffer.from(source.subarray(source.byteLength - maxBytes));
        this.start = 0;
        this.length = maxBytes;
        return;
      }
      this.retainSuffix(maxBytes - source.byteLength);
      this.append(source);
    }
    indexOfByte(value, byteOffset = 0) {
      return this.storage.subarray(this.start, this.start + this.length).indexOf(value, byteOffset);
    }
    takePrefixString(byteLength, encoding = "utf8") {
      if (!Number.isSafeInteger(byteLength) || byteLength < 0 || byteLength > this.length) {
        throw new RangeError("Prefix length exceeds retained bytes");
      }
      const value = this.storage.toString(encoding, this.start, this.start + byteLength);
      this.discardPrefix(byteLength);
      return value;
    }
    discardPrefix(byteLength) {
      if (!Number.isSafeInteger(byteLength) || byteLength < 0 || byteLength > this.length) {
        throw new RangeError("Prefix length exceeds retained bytes");
      }
      this.start += byteLength;
      this.length -= byteLength;
      if (this.length === 0) {
        this.start = 0;
      }
    }
    retainSuffix(maxBytes) {
      if (!Number.isSafeInteger(maxBytes) || maxBytes < 0) {
        throw new RangeError("Suffix limit must be a non-negative safe integer");
      }
      if (this.length <= maxBytes) {
        return;
      }
      this.start += this.length - maxBytes;
      this.length = maxBytes;
      if (this.length === 0) {
        this.start = 0;
      }
    }
    toString(encoding = "utf8") {
      return this.storage.toString(encoding, this.start, this.start + this.length);
    }
    toBuffer() {
      return Buffer.from(this.storage.subarray(this.start, this.start + this.length));
    }
    takeString(encoding = "utf8") {
      const value = this.toString(encoding);
      this.clear();
      return value;
    }
    takeBuffer() {
      const value = this.storage.subarray(this.start, this.start + this.length);
      this.clear();
      return value;
    }
    clear() {
      this.storage = Buffer.alloc(0);
      this.start = 0;
      this.length = 0;
    }
    reclaimHeadRoom(required) {
      if (required * 2 <= this.storage.byteLength) {
        this.storage.copy(this.storage, 0, this.start, this.start + this.length);
      } else {
        const capacity = Math.max(required, Math.max(256, this.storage.byteLength * 2));
        const next = Buffer.allocUnsafe(capacity);
        this.storage.copy(next, 0, this.start, this.start + this.length);
        this.storage = next;
      }
      this.start = 0;
    }
  }
  exports.GrowingByteBuffer = GrowingByteBuffer;
});

// ../../../projects/orca/src/packages/process-host/dist/bounded-output-sink.js
var require_bounded_output_sink = __commonJS(function(exports) {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.createOutputSink = createOutputSink;
  var node_buffer_1 = __require("node:buffer");
  var growing_byte_buffer_1 = require_growing_byte_buffer();
  function createOutputSink(maxBytes, outputCapture = "head") {
    const chunks = [];
    const tail = outputCapture === "tail" ? new growing_byte_buffer_1.GrowingByteBuffer : undefined;
    let bytes = 0;
    const buffer = () => tail ? tail.toBuffer() : chunks.length === 0 ? node_buffer_1.Buffer.alloc(0) : chunks.length === 1 ? chunks[0] : node_buffer_1.Buffer.concat(chunks);
    return {
      buffer,
      write(raw) {
        const chunk = node_buffer_1.Buffer.isBuffer(raw) ? raw : node_buffer_1.Buffer.from(raw);
        const remaining = maxBytes - bytes;
        bytes += chunk.length;
        if (tail) {
          tail.appendRetainedSuffix(chunk, maxBytes);
          return;
        }
        if (remaining <= 0) {
          return;
        }
        chunks.push(chunk.length > remaining ? chunk.subarray(0, remaining) : chunk);
      },
      text: () => tail?.toString() ?? buffer().toString("utf8"),
      truncated: () => bytes > maxBytes
    };
  }
});

// ../../../projects/orca/src/packages/process-host/dist/child-termination-reporter.js
var require_child_termination_reporter = __commonJS(function(exports) {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.createChildTerminationReporter = createChildTerminationReporter;
  function createChildTerminationReporter(callback, secondary) {
    let reported = false;
    const report = () => {
      if (reported) {
        return;
      }
      reported = true;
      callback?.();
      secondary?.();
    };
    return { report, reportIf: (confirmed) => confirmed ? report() : undefined };
  }
});

// ../../../projects/orca/src/packages/process-host/dist/process-spec.js
var require_process_spec = __commonJS(function(exports) {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.DEFAULT_MAX_OUTPUT_BYTES = exports.DEFAULT_PROCESS_TIMEOUT_MS = undefined;
  exports.DEFAULT_PROCESS_TIMEOUT_MS = 30000;
  exports.DEFAULT_MAX_OUTPUT_BYTES = 8 * 1024 * 1024;
});

// ../../../projects/orca/src/packages/process-host/dist/run-process-sync.js
var require_run_process_sync = __commonJS(function(exports) {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.runProcessSync = runProcessSync;
  var spawn_resolution_1 = require_spawn_resolution();
  var native_process_spawn_1 = require_native_process_spawn();
  var spawn_observer_1 = require_spawn_observer();
  var process_spec_1 = require_process_spec();
  function runProcessSync(spec) {
    const resolved = (0, spawn_resolution_1.resolveSpawn)(spec, process.platform);
    return runResolvedProcessSync(spec, resolved);
  }
  function runResolvedProcessSync(spec, resolved) {
    const result = (0, native_process_spawn_1.spawnNativeProcessSync)(resolved.file, resolved.args, {
      ...resolved.options,
      input: spec.input,
      timeout: spec.timeoutMs === null ? undefined : spec.timeoutMs ?? process_spec_1.DEFAULT_PROCESS_TIMEOUT_MS,
      killSignal: "SIGKILL",
      maxBuffer: spec.maxOutputBytes ?? process_spec_1.DEFAULT_MAX_OUTPUT_BYTES,
      encoding: null
    }, (0, spawn_observer_1.hasSpawnObserver)() ? spawn_observer_1.notifySpawnObserver : undefined);
    const timedOut = result.error ? "code" in result.error && result.error.code === "ETIMEDOUT" : false;
    if (result.error && !timedOut) {
      throw result.error;
    }
    return {
      code: result.status,
      signal: result.signal,
      stdout: spec.captureStdoutAsBytes ? "" : result.stdout?.toString("utf8") ?? "",
      ...spec.captureStdoutAsBytes ? { stdoutBytes: result.stdout ?? Buffer.alloc(0) } : {},
      stderr: spec.captureStderrAsBytes ? "" : result.stderr?.toString("utf8") ?? "",
      ...spec.captureStderrAsBytes ? { stderrBytes: result.stderr ?? Buffer.alloc(0) } : {},
      outputTruncated: false,
      timedOut
    };
  }
});

// ../../../projects/orca/src/packages/process-host/dist/run-process.js
var require_run_process = __commonJS(function(exports) {
  Object.defineProperty(exports, "__esModule", { value: true });
  exports.spawnProcess = exports.setDefaultProcessLauncher = exports.runProcessSync = undefined;
  exports.runProcess = runProcess;
  var spawn_process_1 = require_spawn_process();
  var posix_group_termination_1 = require_posix_group_termination();
  var process_tree_termination_1 = require_process_tree_termination();
  var windows_tree_kill_1 = require_windows_tree_kill();
  var bounded_output_sink_1 = require_bounded_output_sink();
  var child_termination_reporter_1 = require_child_termination_reporter();
  var process_spec_1 = require_process_spec();
  var BARRIER_UNVERIFIED_EXIT_GRACE_MS = 1e4;
  function runProcess(spec, outputCapture = "head") {
    if (spec.signal?.aborted) {
      spec.onChildTerminated?.();
      spec.onTreeTerminationVerified?.();
      return Promise.resolve({ code: null, signal: null, stdout: "", stderr: "", timedOut: false });
    }
    const waitForPosixGroup = spec.terminationBarrier === "wait-for-posix-group";
    const maxOutputBytes = spec.maxOutputBytes ?? process_spec_1.DEFAULT_MAX_OUTPUT_BYTES;
    return new Promise((resolve, reject) => {
      const terminationReporter = (0, child_termination_reporter_1.createChildTerminationReporter)(spec.onChildTerminated);
      const treeTerminationReporter = (0, child_termination_reporter_1.createChildTerminationReporter)(spec.onTreeTerminationVerified, terminationReporter.report);
      let child;
      let launched = null;
      try {
        launched = (0, spawn_process_1.launchWithDefaultProcessLauncher)(spec, outputCapture);
        child = launched?.child ?? (0, spawn_process_1.spawnProcess)(spec);
      } catch (error) {
        treeTerminationReporter.report();
        return reject(error);
      }
      const stdout = (0, bounded_output_sink_1.createOutputSink)(maxOutputBytes, outputCapture);
      const stderr = (0, bounded_output_sink_1.createOutputSink)(maxOutputBytes, outputCapture);
      let timedOut = false;
      let settled = false;
      let barrierStopping = false;
      let barrierAttemptComplete = false;
      let barrierTerminationVerified = false;
      let initialBarrierTermination;
      let deferredExit = null;
      let deferredClose = null;
      let deferredError = null;
      let rootExitedBeforeBarrier = false;
      const onGroupTerminated = () => {
        treeTerminationReporter.report();
        if (barrierStopping) {
          markBarrierTerminationVerified();
        }
      };
      launched?.ownedGroup?.onTerminated(onGroupTerminated);
      const nativeGroupTermination = launched?.ownedGroup ?? ((spec.terminationBarrier === true || waitForPosixGroup) && process.platform !== "win32" ? (0, posix_group_termination_1.createPosixGroupTermination)(child, onGroupTerminated, waitForPosixGroup) : undefined);
      const settle = (act) => {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);
        clearTimeout(graceTimer);
        clearTimeout(barrierDeadlineTimer);
        spec.signal?.removeEventListener("abort", onAbort);
        act();
      };
      child.stdout?.on("data", (chunk) => {
        stdout.write(chunk);
        if (spec.killOnOutputLimit && stdout.truncated()) {
          stopAndSettle();
        }
      });
      child.stderr?.on("data", (chunk) => {
        stderr.write(chunk);
        spec.onStderr?.(chunk);
        if (spec.killOnOutputLimit && stderr.truncated()) {
          stopAndSettle();
        }
        if (typeof spec.terminationBarrier === "object") {
          spec.terminationBarrier.observeStderr?.(chunk);
        }
      });
      for (const stream of [child.stdin, child.stdout, child.stderr]) {
        stream?.on("error", () => {});
      }
      let graceTimer;
      let barrierDeadlineTimer;
      const signalBarrierTree = (signal) => (typeof spec.terminationBarrier === "object" ? spec.terminationBarrier.signal(child, signal) : (0, process_tree_termination_1.signalProcessTree)(child, signal)).catch(() => false);
      const forceBarrierTree = () => (typeof spec.terminationBarrier === "object" ? spec.terminationBarrier.force(child) : (0, process_tree_termination_1.forceTerminateProcessTree)(child)).catch(() => false);
      const resolveFromClose = (code, signal) => settle(() => resolve({
        code,
        signal,
        stdout: spec.captureStdoutAsBytes ? "" : stdout.text(),
        ...spec.captureStdoutAsBytes ? { stdoutBytes: stdout.buffer() } : {},
        stderr: spec.captureStderrAsBytes ? "" : stderr.text(),
        ...spec.captureStderrAsBytes ? { stderrBytes: stderr.buffer() } : {},
        timedOut,
        outputTruncated: stdout.truncated() || stderr.truncated(),
        stdoutTruncated: stdout.truncated(),
        stderrTruncated: stderr.truncated()
      }));
      const settleBarrierOutcome = () => {
        const rootExit = deferredClose ?? deferredExit;
        if (deferredError) {
          return settle(() => reject(deferredError));
        }
        resolveFromClose(rootExit?.code ?? null, rootExit?.signal ?? null);
      };
      const markBarrierTerminationVerified = () => {
        barrierAttemptComplete = true;
        barrierTerminationVerified = true;
        treeTerminationReporter.report();
        resolveBarrierIfSafe();
      };
      const killRootUnlessTreeKillInFlight = () => {
        if (!(0, windows_tree_kill_1.inFlightWindowsTreeKill)(child)) {
          (0, spawn_process_1.terminateChild)(child, "SIGKILL");
        }
      };
      const resolveBarrierIfSafe = () => {
        const rootExit = deferredClose ?? deferredExit;
        if (barrierTerminationVerified || !nativeGroupTermination && rootExitedBeforeBarrier && rootExit) {
          return settleBarrierOutcome();
        }
        if (!barrierAttemptComplete) {
          return;
        }
        barrierDeadlineTimer ??= setTimeout(settleBarrierOutcome, BARRIER_UNVERIFIED_EXIT_GRACE_MS);
        barrierDeadlineTimer.unref?.();
      };
      const stopAndSettle = () => {
        if (nativeGroupTermination) {
          if (barrierStopping) {
            return;
          }
          barrierStopping = true;
          nativeGroupTermination.stop().then((verified) => {
            barrierAttemptComplete = true;
            barrierTerminationVerified = verified;
            resolveBarrierIfSafe();
          });
          return;
        }
        if (spec.terminationBarrier) {
          barrierStopping = true;
          initialBarrierTermination ??= signalBarrierTree();
          if (process.platform === "win32") {
            (0, windows_tree_kill_1.inFlightWindowsTreeKill)(child)?.then((verdict) => verdict === "exited" && markBarrierTerminationVerified());
            initialBarrierTermination.then((terminated) => terminated && markBarrierTerminationVerified());
          }
        } else {
          (0, spawn_process_1.terminateChild)(child);
        }
        graceTimer ??= setTimeout(() => {
          if (spec.terminationBarrier) {
            const initialTermination = initialBarrierTermination ?? Promise.resolve(false);
            if (process.platform === "win32") {
              if (typeof spec.terminationBarrier === "object") {
                Promise.all([initialTermination, forceBarrierTree()]).then(([initialTerminated, forceTerminated]) => {
                  barrierAttemptComplete = true;
                  barrierTerminationVerified = initialTerminated || forceTerminated;
                  treeTerminationReporter.reportIf(barrierTerminationVerified);
                  if (!barrierTerminationVerified) {
                    killRootUnlessTreeKillInFlight();
                  }
                  resolveBarrierIfSafe();
                });
                return;
              }
              initialTermination.then((terminated) => {
                if (!terminated) {
                  killRootUnlessTreeKillInFlight();
                }
                barrierAttemptComplete = true;
                barrierTerminationVerified = terminated;
                treeTerminationReporter.reportIf(barrierTerminationVerified);
                resolveBarrierIfSafe();
              });
              return;
            }
            Promise.all([initialTermination, forceBarrierTree()]).then(([_initialTerminated, forceTerminated]) => {
              barrierAttemptComplete = true;
              barrierTerminationVerified = forceTerminated;
              treeTerminationReporter.reportIf(barrierTerminationVerified);
              if (!barrierTerminationVerified) {
                (0, spawn_process_1.terminateChild)(child, "SIGKILL");
              }
              resolveBarrierIfSafe();
            });
            return;
          }
          (0, spawn_process_1.terminateChild)(child, "SIGKILL");
          resolveFromClose(null, null);
        }, posix_group_termination_1.PROCESS_EXIT_GRACE_MS);
        graceTimer.unref?.();
      };
      let awaitingPid = launched !== null && child.pid === undefined;
      let stopDeferred = false;
      const requestStop = () => {
        if (!awaitingPid) {
          stopAndSettle();
          return;
        }
        if (stopDeferred) {
          return;
        }
        stopDeferred = true;
        launched?.withdrawPendingLaunch();
        graceTimer ??= setTimeout(() => resolveFromClose(null, null), posix_group_termination_1.PROCESS_EXIT_GRACE_MS);
        graceTimer.unref?.();
      };
      if (awaitingPid) {
        child.once("spawn", () => {
          awaitingPid = false;
          if (stopDeferred) {
            clearTimeout(graceTimer);
            graceTimer = undefined;
            stopAndSettle();
          }
        });
      }
      const timer = spec.timeoutMs === null ? undefined : setTimeout(() => {
        timedOut = true;
        requestStop();
      }, spec.timeoutMs ?? process_spec_1.DEFAULT_PROCESS_TIMEOUT_MS);
      timer?.unref?.();
      const onAbort = () => requestStop();
      spec.signal?.addEventListener("abort", onAbort, { once: true });
      if (spec.signal?.aborted) {
        onAbort();
      }
      child.once("error", (error) => {
        treeTerminationReporter.reportIf(!child.pid);
        if (barrierStopping) {
          deferredError = error;
          resolveBarrierIfSafe();
          return;
        }
        settle(() => reject(error));
      });
      child.once("exit", (code, signal) => {
        if (!barrierStopping) {
          rootExitedBeforeBarrier = true;
        }
        deferredExit = { code, signal };
        if (barrierStopping) {
          resolveBarrierIfSafe();
        }
      });
      child.once("close", (code, signal) => {
        deferredClose = { code, signal };
        if (nativeGroupTermination) {
          nativeGroupTermination.close();
        } else {
          (barrierStopping ? terminationReporter : treeTerminationReporter).report();
        }
        if (!barrierStopping) {
          rootExitedBeforeBarrier = true;
          return resolveFromClose(code, signal);
        }
        resolveBarrierIfSafe();
      });
      child.stdin?.end(spec.input);
    });
  }
  var run_process_sync_1 = require_run_process_sync();
  Object.defineProperty(exports, "runProcessSync", { enumerable: true, get: function() {
    return run_process_sync_1.runProcessSync;
  } });
  var spawn_process_2 = require_spawn_process();
  Object.defineProperty(exports, "setDefaultProcessLauncher", { enumerable: true, get: function() {
    return spawn_process_2.setDefaultProcessLauncher;
  } });
  Object.defineProperty(exports, "spawnProcess", { enumerable: true, get: function() {
    return spawn_process_2.spawnProcess;
  } });
});

import net from "node:net";
import { spawn } from "node:child_process";
import { PassThrough } from "node:stream";
import { mkdtempSync, rmSync } from "node:fs";
import { join as join3 } from "node:path";

var SERVER_PATH_KEY_EXACT = new Set([
  "cwd",
  "workdir",
  "working_dir",
  "working_directory",
  "worktree_root",
  "repo_root",
  "project_root",
  "task_folder_root",
  "workspace_root",
  "home_dir",
  "homedir",
  "repo.maintenance_key"
]);
var QUOTED_FORWARD_SLASH_WSL_PATH_SOURCE = /(["'`])\/\/wsl(?:\$|\.localhost)?[\\/](?:(?!\1)[^<>\n\r])+\1/.source;
var UNQUOTED_FORWARD_SLASH_WSL_PATH_SOURCE = /(?<![A-Za-z0-9._/-])\/\/wsl(?:\$|\.localhost)?[\\/](?:\\ |[^\s"'`<>)])*/.source;
var SERVER_PATH_PATTERNS = [
  /(["'`])file:\/\/(?:(?!\1)[^<>\n\r])+\1/gi,
  /file:\/\/(?:\\ |[^\s"'`<>)])+/gi,
  /(["'`])(?:\/[A-Za-z0-9._-]+\/|~[\\/])(?:(?!\1)[^<>\n\r])+\1/gi,
  new RegExp(QUOTED_FORWARD_SLASH_WSL_PATH_SOURCE, "gi"),
  /(["'`])[A-Za-z]:[\\/](?:(?!\1)[^<>\n\r])+\1/gi,
  /(["'`])\\\\[^\\\s"'`<>\n\r)]+\\(?:(?!\1)[^<>\n\r])+\1/gi,
  new RegExp(UNQUOTED_FORWARD_SLASH_WSL_PATH_SOURCE, "gi"),
  /(?<![A-Za-z0-9._/-])~[\\/](?:\\ |[^\s"'`<>)])+/g,
  /(?<![A-Za-z0-9./])\/[A-Za-z0-9._-]+\/(?:\\ |[^\s"'`<>)]*)/g,
  /(?<![A-Za-z0-9])[A-Za-z]:[\\/](?:\\ |[^\s"'`<>\n\r)]*)/gi,
  /\\\\[^\\\s"'`<>\n\r)]+\\(?:\\ |[^\s"'`<>\n\r)]*)/gi,
  /%(?:USERPROFILE|APPDATA|LOCALAPPDATA|HOMEDRIVE|HOMEPATH)%[^\s"'`<>)]*/gi
];

var seen = (chars, length, wanted) => `(?=[${chars}]{0,${Math.min(length - 1, 40)}}[${wanted}])`;
var body = (chars, length) => `[${chars}]{${length},}`;
var mixed = (chars, length) => seen(chars, length, "a-z") + seen(chars, length, "A-Z") + body(chars, length);
var alnum = (chars, length) => seen(chars, length, "0-9") + seen(chars, length, "A-Za-z") + body(chars, length);
var either = (chars, length) => `(?:${mixed(chars, length)}|${alnum(chars, length)})`;
var WORD = "A-Za-z0-9";
var HEX = "a-f0-9";
var URL_SAFE = "\\w-";
var END = "(?!-|_*[A-Za-z0-9])";
var S = "\\\\?/";
var HTTPS = `(?:https:${S}${S})?`;
var HOST = `(?<=https:${S}${S})(?:[\\w-]{1,63}\\.){1,4}`;
var UUID = "[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}";
var NOT_IN_REF = "(?<![:./][\\w-]{0,40}(?<![Tt]oken|TOKEN|[Bb]ot|BOT|[Kk]ey|KEY|[Tt]elegram|TELEGRAM|:\\d{1,6}):)";
var NOT_CODE_FILE = "(?!(?:\\.[a-z]+)?\\.(?:[jt]sx?|py|go|rs|java|kt|swift|cs)\\b)";
var BASE64_DIGITS = "(?:[MNO][DTjz][AEIMQUYcgk][wxyz0-5]){5,6}[\\w-]{0,3}";
var SHAPES = {
  "openai-key": `sk-(?:(?:proj|svcacct|admin)-${either(URL_SAFE, 40)}|${either(WORD, 32)}[\\w-]*)`,
  "anthropic-key": `sk-ant-${either(URL_SAFE, 40)}`,
  "openrouter-key": `sk-or-v1-${alnum(HEX, 64)}`,
  "xai-api-key": `xai-${either(WORD, 40)}${END}`,
  "groq-key": `gsk_${mixed(WORD, 52)}`,
  "hugging-face-token": `hf_${mixed(WORD, 34)}`,
  "replicate-token": `r8_${mixed(WORD, 37)}`,
  "github-token": `(?:gh[pousr]_${either(WORD, 36)}|github_pat_${either("\\w", 36)}|ghs_\\d{1,12}_eyJ[\\w-]{10,200}\\.[\\w-]{10,}\\.[\\w-]{10,})`,
  "gitlab-token": `(?:gl(?:pat|dt|rt|cbt|ft|agent|soat)-${mixed(URL_SAFE, 20)}(?:\\.[0-9A-Za-z]{2}\\.[0-9A-Za-z]{7,})?|glptt-${alnum(HEX, 40)}|gl(?:oas|ft)-${alnum(HEX, 64)}|glimt-${alnum("a-z0-9", 25)})`,
  "aws-access-key-id": "(?:AKIA|ASIA)[A-Z0-9]{16}(?![A-Za-z0-9])",
  "google-api-key": "AIza[\\w-]{35}(?![A-Za-z0-9-])",
  "google-oauth-token": `(?:GOCSPX-${mixed(URL_SAFE, 28)}|ya29\\.(?:[\\w-]{1,20}\\.)?${mixed(URL_SAFE, 40)}|(?<![+/])1//${seen(URL_SAFE, 40, "0-9")}${mixed(URL_SAFE, 40)})`,
  "slack-token": `(?:xoxe\\.)?(?:xox[abeoprs]|xapp|xwfp)-(?:\\d{1,16}-){0,4}${either(`${WORD}-`, 20)}`,
  "telegram-bot-token": `${NOT_IN_REF}(?:bot)?\\d{5,15}:${seen(URL_SAFE, 35, "a-z")}${seen(URL_SAFE, 35, "A-Z")}[\\w-]{34,35}${END}${NOT_CODE_FILE}`,
  "discord-bot-token": `${BASE64_DIGITS}\\.[\\w-]{6}\\.${mixed(URL_SAFE, 27)}`,
  "webhook-url": `${HTTPS}(?:${[
    `hooks\\.slack(?:-gov)?\\.com${S}(?:services|triggers)${S}[A-Z0-9]{8,}${S}\\w{8,}${S}${either(WORD, 24)}`,
    `discord(?:app)?\\.com${S}api${S}(?:v\\d+${S})?webhooks${S}\\d{17,20}${S}${either(URL_SAFE, 60)}`,
    `open\\.(?:feishu\\.cn|larksuite\\.com)${S}open-apis${S}bot${S}(?:v2${S})?hook${S}${UUID}`,
    `${HOST}webhook\\.office\\.com${S}webhookb2${S}${UUID}@${UUID}${S}IncomingWebhook${S}[0-9a-f]{32}${S}${UUID}`,
    `${HOST}(?:logic\\.azure|api\\.powerplatform)\\.com(?::\\d+)?${S}[^\\s"'<>\`]{1,600}?[?&;]sig=${mixed(`${URL_SAFE}%+/=`, 36)}`
  ].join("|")})`,
  "orca-webhook-key": "orcawh_[\\w-]{43}",
  "linear-api-key": `lin_api_${either(WORD, 40)}${END}`,
  "notion-token": `ntn_${mixed(WORD, 40)}`,
  "npm-token": `npm_${mixed(WORD, 36)}`,
  "pypi-token": `pypi-AgE${mixed(URL_SAFE, 50)}`,
  "stripe-key": `(?:[sr]k_live_${mixed(WORD, 24)}|whsec_${mixed(`${WORD}+/`, 32)})`,
  "sendgrid-key": `SG\\.${mixed(URL_SAFE, 22)}\\.[\\w-]{43}`,
  "digitalocean-token": `do[opr]_v1_${alnum(HEX, 64)}`,
  "supabase-key": `(?:sb_secret_${mixed(URL_SAFE, 22)}|sbp_${alnum(HEX, 40)})`,
  "shopify-token": `shp(?:at|rt)_${alnum(WORD, 32)}`,
  "sentry-token": `sntrys_eyJ[\\w=+/-]{80,}`,
  "tailscale-key": `tskey-(?:api|auth|client|scim|webhook)-[A-Za-z0-9]{10,}-${either(WORD, 18)}`,
  "doppler-token": `dp\\.(?:ct|pt|sa|said|scim|audit|st(?:\\.[a-z0-9_-]{2,35})?)\\.${mixed(WORD, 40)}`,
  "1password-token": `ops_eyJ[\\w=+/-]{200,}`
};
var KINDS = Object.keys(SHAPES);
var ANY_KEY = `(?<![A-Za-z0-9])(?:${KINDS.map((kind) => `(${SHAPES[kind]})`).join("|")})`;
var FIND = new RegExp(ANY_KEY);
var FIND_ALL = new RegExp(ANY_KEY, "g");

var SECRET_KEY = String.raw`(?:[A-Za-z0-9_]+_)?(?:token|access[_-]?token|refresh[_-]?token|api[_-]?key|client[_-]?secret|secret|password|account[_-]?key|access[_-]?key|private[_-]?key)`;
var SECRET_KEY_END = String.raw`(?:\\?["'])?\s*[:=]`;
var NEXT_SECRET = String.raw`[\s,;&{]{0,8}\\?["']?\b${SECRET_KEY}${SECRET_KEY_END}`;
var BEFORE_NEXT_SECRET = String.raw`(?!${NEXT_SECRET})`;
var BEFORE_NEXT_QUOTED_SECRET = String.raw`(?!${NEXT_SECRET}[ \t]*")`;
var QUOTED_VALUE_END = String.raw`(?=\r|\n|$)`;
var SECRET_ASSIGNMENT_PATTERN = new RegExp(String.raw`\b(${SECRET_KEY})${SECRET_KEY_END}\s*(?:\\"(?:${BEFORE_NEXT_SECRET}(?:\\[^"\r\n]|[^"\\\r\n]))*(?:\\"|\\?${QUOTED_VALUE_END}|(?=${NEXT_SECRET}))|"(?:${BEFORE_NEXT_QUOTED_SECRET}(?:\\.|[^"\\\r\n]))*"|"(?:${BEFORE_NEXT_SECRET}(?:\\.|[^"\\\r\n]))*(?:\\?${QUOTED_VALUE_END}|(?=${NEXT_SECRET}))|'[^'\r\n]*(?:'|${QUOTED_VALUE_END})|(?:Bearer[ \t]+)?[^&\s,;]+)`, "gi");
var PATH_PATTERNS = [
  /(["'`])file:\/\/(?:(?!\1)[^<>\n\r])+\1/gi,
  /\bfile:\/\/[^\s"'`<>)]+/gi,
  new RegExp(QUOTED_FORWARD_SLASH_WSL_PATH_SOURCE, "gi"),
  new RegExp(UNQUOTED_FORWARD_SLASH_WSL_PATH_SOURCE, "gi"),
  /(["'`])\/[A-Za-z0-9._-]+\/(?:(?!\1)[^<>\n\r])+\1/g,
  /(["'`])[A-Za-z]:\\(?:(?!\1)[^<>\n\r])+\1/gi,
  /(["'`])\\\\[^\\\s"'`<>\n\r)]+\\(?:(?!\1)[^<>\n\r])+\1/gi,
  /(?<![A-Za-z0-9./])\/[A-Za-z0-9._-]+\/(?:\\ |[^\s"'`<>)]*(?<!\\(?= )))/g,
  /(?<![A-Za-z0-9])[A-Za-z]:\\(?:\\ |[^\s"'`<>\n\r)]*)/gi,
  /\\\\[^\\\s"'`<>\n\r)]+\\(?:\\ |[^\s"'`<>\n\r)]*)/gi,
  /%(?:USERPROFILE|APPDATA|LOCALAPPDATA|HOMEDRIVE|HOMEPATH)%[^\s"'`<>)]*/gi
];
var HOME_OR_DRIVE = String.raw`(?:(?<![A-Za-z0-9._/+~-])~(?:[\\/](?!\.)|\[redacted-path)|(?<![A-Za-z0-9])[A-Z]:(?:\/|\[redacted-path))`;
var LATE_PATH_PATTERNS = [
  new RegExp(String.raw`(["'\x60])${HOME_OR_DRIVE}(?:(?!\1)[^<>\n\r])+\1`, "gi"),
  new RegExp(String.raw`${HOME_OR_DRIVE}(?:\\ |[^\s"'\x60<>)])+`, "gi"),
  /\[redacted-path\](?:\\ [^\s"'`<>)]*)+/g
];

import { AsyncLocalStorage } from "node:async_hooks";

var GITLAB_PAT_RE = /(?<![A-Za-z0-9])glpat-([A-Za-z0-9_-]{20,}(?:\.[0-9a-zA-Z]{2}\.[0-9a-zA-Z]{7,})?)/g;
function hasMixedTokenChars(body) {
  const hasLower = /[a-z]/.test(body);
  const hasUpper = /[A-Z]/.test(body);
  const hasDigit = /\d/.test(body);
  return hasLower && hasUpper || hasDigit && (hasLower || hasUpper);
}
function replaceMixedToken(pattern) {
  return (input, marker) => input.replace(pattern, (match, body) => hasMixedTokenChars(body) ? marker : match);
}
var PROVIDER_PATTERNS = [
  { tag: "anthropic-key", re: /sk-ant-[a-zA-Z0-9_-]{40,}/g },
  { tag: "openai-key", re: /sk-(?:proj-)?[a-zA-Z0-9_-]{32,}/g },
  { tag: "github-token", re: /gh[pousr]_[A-Za-z0-9]{36,}/g },
  { tag: "github-token", re: /github_pat_[A-Za-z0-9_]{22,}/g },
  { tag: "gitlab-token", replace: replaceMixedToken(GITLAB_PAT_RE) },
  {
    tag: "aws-access-key-id",
    re: /AKIA[0-9A-Z]{16}|(?<![A-Za-z0-9])ASIA[0-9A-Z]{16}(?![A-Za-z0-9])/g
  },
  {
    tag: "aws-secret-access-key",
    re: /aws_secret_access_key\s*[:=]\s*[A-Za-z0-9/+=]{40}/gi
  },
  { tag: "slack-token", re: /xox[baprsoe]-[A-Za-z0-9-]{10,}/g },
  { tag: "slack-token", re: /(?<![A-Za-z0-9])xapp-\d-[A-Za-z0-9-]{10,}/g },
  {
    tag: "pem",
    re: /-----BEGIN [A-Z ]+-----[\s\S]*?(?:-----END [A-Z ]+-----|(?![\s\S]))/g
  }
];
var ENV_QUOTED_VALUE = String.raw`"[^"\\]*(?:\\[\s\S][^"\\]*)*"|'[^'\\]*(?:\\[\s\S][^'\\]*)*'`;
var ENV_LINE = new RegExp(String.raw`^[^\S\r\n\u2028\u2029]*([A-Z_][A-Z0-9_]*)[^\S\r\n\u2028\u2029]*=[^\S\r\n\u2028\u2029]*(?:(?:${ENV_QUOTED_VALUE})[^\S\r\n\u2028\u2029]*(?=[\r\n\u2028\u2029]|(?![\s\S]))|\S.*)`, "my");
var CLIENT_ATTR_BLOCKLIST = new Set([
  "env",
  "environment",
  "env_vars",
  "api_key",
  "api-key",
  "apikey",
  "authorization",
  "bearer",
  "cookie",
  "password",
  "set-cookie",
  "secret",
  "token",
  "proxy-authorization",
  "headers.authorization"
]);
var SERVER_ATTR_BLOCKLIST_EXTRA = new Set([
  "install_id",
  "installid",
  "distinct_id",
  "distinctid"
]);

var contextStorage = new AsyncLocalStorage;

var retainedBreadcrumbs = new Map;
var coalescedBreadcrumbs = new Map;

import { randomUUID } from "node:crypto";
var mainProcessLifecycleIdentity = Object.freeze({
  mainProcessPid: process.pid,
  mainProcessLaunchId: randomUUID(),
  mainProcessStartedAt: new Date(Date.now() - process.uptime() * 1000).toISOString()
});

var import_windows_system_binary2 = __toESM(require_windows_system_binary());

class PromiseSettlementWaiters {
  promise;
  waiters = new Set;
  settlement = null;
  constructor(promise, onSettled) {
    this.promise = promise;
    this.promise.then((value) => this.settle({ status: "fulfilled", value }, onSettled), (error) => this.settle({ status: "rejected", error }, onSettled));
  }
  get waiterCount() {
    return this.waiters.size;
  }
  wait(options = {}) {
    if (options.signal?.aborted) {
      options.onAbandon?.("abort");
      return Promise.reject(options.createAbortError?.() ?? createDefaultAbortError());
    }
    if (this.settlement && !options.deferSettled) {
      return settleWaiterImmediately(this.settlement, options.onFulfilled);
    }
    return new Promise((resolve, reject) => {
      let waiter;
      const abandon = (reason, error) => {
        if (!this.waiters.delete(waiter)) {
          return;
        }
        cleanupWaiter(waiter);
        options.onAbandon?.(reason);
        reject(error);
      };
      const onAbort = () => {
        const error = options.createAbortError?.() ?? createDefaultAbortError();
        if (options.abortInMicrotask) {
          queueMicrotask(() => abandon("abort", error));
        } else {
          abandon("abort", error);
        }
      };
      waiter = {
        ready: !options.deferSettled,
        resolve,
        reject,
        onFulfilled: options.onFulfilled,
        signal: options.signal,
        onAbort
      };
      if (options.timeoutMs !== undefined) {
        waiter.timer = setTimeout(() => abandon("timeout", options.createTimeoutError?.() ?? new Error("Promise settlement wait timed out")), Math.max(1, options.timeoutMs));
        const timer = waiter.timer;
        if (typeof timer === "object" && timer !== null && "unref" in timer && typeof timer.unref === "function") {
          timer.unref();
        }
      }
      this.waiters.add(waiter);
      options.signal?.addEventListener("abort", onAbort, { once: true });
      if (options.signal?.aborted) {
        onAbort();
      }
      if (options.deferSettled) {
        queueMicrotask(() => {
          waiter.ready = true;
          const settlement = this.settlement;
          if (settlement && this.waiters.delete(waiter)) {
            cleanupWaiter(waiter);
            settleWaiter(settlement, waiter);
          }
        });
      }
    });
  }
  settle(settlement, onSettled) {
    if (this.settlement) {
      return;
    }
    this.settlement = settlement;
    for (const waiter of this.waiters) {
      if (!waiter.ready) {
        continue;
      }
      this.waiters.delete(waiter);
      cleanupWaiter(waiter);
      settleWaiter(settlement, waiter);
    }
    onSettled?.();
  }
}
var sharedWaiters = new WeakMap;
function sharedPromiseSettlementWaiters(promise) {
  let waiters = sharedWaiters.get(promise);
  if (!waiters) {
    waiters = new PromiseSettlementWaiters(promise);
    sharedWaiters.set(promise, waiters);
  }
  return waiters;
}
function cleanupWaiter(waiter) {
  if (waiter.timer) {
    clearTimeout(waiter.timer);
  }
  waiter.signal?.removeEventListener("abort", waiter.onAbort);
}
function settleWaiter(settlement, waiter) {
  if (settlement.status === "rejected") {
    waiter.reject(settlement.error);
    return;
  }
  try {
    waiter.onFulfilled?.(settlement.value);
    waiter.resolve(settlement.value);
  } catch (error) {
    waiter.reject(error);
  }
}
function settleWaiterImmediately(settlement, onFulfilled) {
  return new Promise((resolve, reject) => settleWaiter(settlement, { resolve, reject, onFulfilled }));
}
function createDefaultAbortError() {
  const error = new Error("Promise settlement wait aborted");
  error.name = "AbortError";
  return error;
}

var normalizedAbortReasons = new WeakMap;
function abortSignalReason(signal) {
  if (signal.reason instanceof Error) {
    return signal.reason;
  }
  let reason = normalizedAbortReasons.get(signal);
  if (!reason) {
    reason = Object.assign(new Error("The operation was aborted."), { name: "AbortError" });
    normalizedAbortReasons.set(signal, reason);
  }
  return reason;
}
function throwIfSignalAborted(signal) {
  if (signal?.aborted) {
    throw abortSignalReason(signal);
  }
}
function waitForPromiseWithSignal(promise, signal) {
  if (!signal) {
    return promise;
  }
  return sharedPromiseSettlementWaiters(promise).wait({
    signal,
    deferSettled: true,
    createAbortError: () => abortSignalReason(signal)
  });
}

import { readFileSync } from "node:fs";

import { createRequire as createRequire2 } from "node:module";
import { dirname, isAbsolute, join } from "node:path";

var BUN_VIRTUAL_PATH_RE = /^(?:\/\$bunfs\/|(?:\\\\\?\\)?[A-Za-z]:[\\/](?:~BUN|\$bunfs)[\\/])/i;
function isBunVirtualPath(scriptPath) {
  return typeof scriptPath === "string" && BUN_VIRTUAL_PATH_RE.test(scriptPath);
}
function readBunMain() {
  return typeof Bun !== "undefined" && typeof Bun.main === "string" ? Bun.main : undefined;
}
function isBunCompiledExecutable(scriptPath) {
  if (!("bun" in process.versions)) {
    return false;
  }
  if (scriptPath !== undefined) {
    return isBunVirtualPath(scriptPath);
  }
  return isBunVirtualPath(process.argv[1]) || isBunVirtualPath(readBunMain());
}
function isBunStandaloneRuntime() {
  if (isBunCompiledExecutable()) {
    return true;
  }
  return "bun" in process.versions && (process.env.BUN_BE_BUN === "1" || !process.env.VITEST);
}

var SLOT = Symbol.for("orca.host.appEnvironment");

var ORCA_APP_RESOURCES_PATH_ENV = "ORCA_APP_RESOURCES_PATH";
var DAEMON_JIT_HELPERS = {
  linux: "linux-daemon-v4",
  darwin: process.arch === "x64" ? "macos-daemon-v5-x64" : "macos-daemon-v5",
  win32: "windows-daemon-v4"
};

function compiledSiblingBaseDir() {
  const resourcesDir = process.env[ORCA_APP_RESOURCES_PATH_ENV]?.trim();
  if (resourcesDir && isAbsolute(resourcesDir)) {
    return resourcesDir;
  }
  return dirname(process.execPath);
}
function installSiblingRequire(fallbackFilename) {
  return createRequire2(isBunCompiledExecutable() ? join(compiledSiblingBaseDir(), "package.json") : fallbackFilename);
}

var HOST_IS_DARWIN = typeof process !== "undefined" && process.platform === "darwin";
var PS_MAX_BUFFER_BYTES = 32 * 1024 * 1024;
var PROCESS_TABLE_SNAPSHOT_MAX_STALENESS_MS = 500;
class ProcessTableCaptureError extends Error {
  reason;
  code = "process_table_unreadable";
  constructor(reason) {
    super(`process table unreadable: ${reason}`);
    this.reason = reason;
    this.name = "ProcessTableCaptureError";
  }
}

var snapshotValue = (snapshot) => snapshot.value;
function createProcessTableSnapshotReader(deps) {
  const ttlMs = deps.ttlMs ?? PROCESS_TABLE_SNAPSHOT_MAX_STALENESS_MS;
  let cached = null;
  let expiryTimer = null;
  let lastUsedMs = 0;
  let inFlight = null;
  let inFlightCapturedAtMs = 0;
  let inFlightMode = null;
  let sequence = 0;
  let freshQueued = null;
  function armExpiry(next, delayMs) {
    expiryTimer = setTimeout(() => {
      expiryTimer = null;
      if (cached !== next) {
        return;
      }
      const remainingMs = ttlMs - (deps.now() - lastUsedMs);
      if (lastUsedMs > next.completedAtMs && remainingMs > 0 && remainingMs <= ttlMs) {
        armExpiry(next, remainingMs);
      } else {
        cached = null;
      }
    }, delayMs);
    expiryTimer.unref?.();
  }
  async function runSnapshot(mode = "poll") {
    let capturedAtMs = deps.now();
    inFlightCapturedAtMs = capturedAtMs;
    inFlightMode = mode;
    const promise = deps.runPs(mode, (atMs) => {
      capturedAtMs = Math.min(capturedAtMs, atMs);
      inFlightCapturedAtMs = capturedAtMs;
    }).then((value) => ({ value, capturedAtMs, completedAtMs: deps.now() }));
    inFlight = promise;
    try {
      const next = await promise;
      cached = next;
      lastUsedMs = next.completedAtMs;
      clearTimeout(expiryTimer ?? undefined);
      expiryTimer = null;
      if (ttlMs > 0 && Number.isFinite(ttlMs)) {
        armExpiry(next, ttlMs);
      }
      return next;
    } finally {
      if (inFlight === promise) {
        inFlight = null;
        inFlightMode = null;
      }
    }
  }
  async function getSnapshotEntry() {
    if (cached && deps.now() - cached.completedAtMs < ttlMs) {
      return cached;
    }
    if (inFlight) {
      return inFlight;
    }
    if (freshQueued) {
      return freshQueued.promise;
    }
    return runSnapshot();
  }
  async function getSnapshot() {
    return (await getSnapshotEntry()).value;
  }
  async function getSnapshotWithAge(afterMs, signal) {
    throwIfSignalAborted(signal);
    const { value, capturedAtMs } = await (afterMs === undefined ? waitForPromiseWithSignal(getSnapshotEntry(), signal) : captureAfter(afterMs, signal));
    if (afterMs !== undefined && capturedAtMs < afterMs) {
      throw new ProcessTableCaptureError("capture_before_request");
    }
    return { value, capturedAgeMs: Math.max(0, Math.ceil(deps.now() - capturedAtMs)) };
  }
  async function captureAfter(afterMs, signal) {
    signal?.throwIfAborted();
    if (cached && cached.capturedAtMs >= afterMs) {
      lastUsedMs = deps.now();
      return cached;
    }
    if (inFlight && inFlightMode === "after-boundary" && inFlightCapturedAtMs >= afterMs) {
      return waitForPromiseWithSignal(inFlight, signal);
    }
    const prior = inFlight ?? freshQueued?.promise;
    if (prior) {
      await waitForPromiseWithSignal(prior, signal).catch(() => {
        return;
      });
      return captureAfter(afterMs, signal);
    }
    return waitForPromiseWithSignal(runSnapshot("after-boundary"), signal);
  }
  function getFreshSnapshot() {
    const requestSequence = ++sequence;
    if (freshQueued?.startSequence === null) {
      return freshQueued.promise.then(snapshotValue);
    }
    const priorFresh = freshQueued?.promise ?? null;
    const priorScan = inFlight;
    const entry = {
      promise: Promise.resolve(undefined),
      startSequence: null
    };
    entry.promise = Promise.resolve().then(async () => {
      for (const prior of [priorFresh, priorScan]) {
        if (!prior) {
          continue;
        }
        try {
          await prior;
        } catch {}
      }
      entry.startSequence = ++sequence;
      if (entry.startSequence <= requestSequence) {
        throw new Error("fresh process snapshot did not start after request");
      }
      return runSnapshot("fresh");
    });
    freshQueued = entry;
    const clearQueued = () => {
      if (freshQueued === entry) {
        freshQueued = null;
      }
    };
    entry.promise.then(clearQueued, clearQueued);
    return entry.promise.then(snapshotValue);
  }
  function peekSnapshot() {
    if (cached && deps.now() - cached.completedAtMs < ttlMs) {
      return Promise.resolve(cached.value);
    }
    return (inFlight ?? freshQueued?.promise)?.then(snapshotValue) ?? null;
  }
  return {
    getSnapshot,
    getSnapshotWithAge,
    getFreshSnapshot,
    peekSnapshot,
    reset: () => {
      clearTimeout(expiryTimer ?? undefined);
      expiryTimer = null;
      cached = null;
      inFlight = null;
      sequence = 0;
      freshQueued = null;
    }
  };
}

var ORCAD_WINDOWS_PROCESS_TREE_FILENAME = "windows-process-tree.node";
var ORCAD_PROCESS_QUERY_FILENAME = "bin/orca-process-query";
var ORCAD_PROCESS_QUERY_SHA256_FILENAME = `${ORCAD_PROCESS_QUERY_FILENAME}.sha256`;
var ORCAD_SERVER_TARGET_FILENAME = ".server-target";
var ORCAD_NODE_RUNTIME_MARKER_FILENAME = ".runtime-node";
var ORCAD_NODE_PTY_DIR = "node_modules/node-pty";
var ORCAD_CLI_ENTRY_FILENAME = "out/cli/index.js";
var ORCAD_CLI_PACKAGE_FILENAME = "out/package.json";
var ORCAD_NODE_PTY_JS_ARTIFACTS = [
  "package.json",
  "lib/conpty_console_list_agent.js",
  "lib/eventEmitter2.js",
  "lib/index.js",
  "lib/interfaces.js",
  "lib/shared/conout.js",
  "lib/terminal.js",
  "lib/types.js",
  "lib/unixTerminal.js",
  "lib/utils.js",
  "lib/windowsConoutConnection.js",
  "lib/windowsPtyAgent.js",
  "lib/windowsTerminal.js",
  "lib/worker/conoutSocketWorker.js"
].map((file) => `${ORCAD_NODE_PTY_DIR}/${file}`);
var ORCAD_PARCEL_WATCHER_ENTRY = "node_modules/@parcel/watcher/index.js";
var ORCAD_PARCEL_WATCHER_NATIVE = "node_modules/@parcel/watcher/watcher.node";
var ORCAD_EMOJI_SHORTCODE_DATASET = "node_modules/emojibase-data/en/shortcodes/emojibase.json";
var ORCAD_PDF_CHARACTER_MAPS_FILENAME = "google-pdf-character-maps.br";
var ORCAD_LAUNCHER_FILENAME = "orcad.js";
var ORCAD_SERVER_ENTRY_FILENAME = "orcad-server.js";
var ORCAD_BOOT_FILENAME = "orcad-boot.js";
var ORCAD_FOREIGN_SQLITE_READER_ENTRY = "foreign-sqlite-reader-entry.js";
var ORCAD_PORT_SCAN_COMMAND_WORKER_ENTRY = "port-scan-command-worker-entry.js";
var ORCAD_SESSION_SCANNER_SERVICE_ENTRY = "session-scanner-service-entry.js";
var ORCAD_SESSION_SEARCH_WORKER_ENTRY = "session-search-worker-entry.js";
var ORCAD_COMPUTER_SIDECAR_ENTRY = "computer-sidecar.js";
var ORCAD_COMPUTER_USE_RUNTIME_ARTIFACTS = [
  "computer-use-linux/runtime.py",
  "computer-use-windows/runtime.ps1"
];
var ORCAD_RIPGREP_LICENSE_ARTIFACTS = [
  "ripgrep/licenses/JEMALLOC-COPYING",
  "ripgrep/licenses/LICENSE-MIT",
  "ripgrep/licenses/LLVM-LIBUNWIND-LICENSE.TXT",
  "ripgrep/licenses/MUSL-COPYRIGHT",
  "ripgrep/licenses/PCRE2-LICENCE.md",
  "ripgrep/licenses/README.md",
  "ripgrep/licenses/RUST-CRATE-NOTICES.txt",
  "ripgrep/licenses/SLJIT-LICENSE",
  "ripgrep/licenses/UNLICENSE"
];
var ORCAD_PLUGIN_AUTHORING_ARTIFACTS = [
  "declarative/orca.d.ts",
  "declarative/orca-components.d.ts",
  "declarative/orca-components-layout.d.ts",
  "declarative/orca-components-data.d.ts",
  "declarative/orca-runtime.mjs",
  "declarative/orca-testing.mjs",
  "declarative/orca-test-hooks.mjs",
  "declarative/orca-test-register.mjs",
  "types/orca-host.d.ts",
  "types/orca-frame.d.ts",
  "types/orca-worker.d.ts",
  "types/orca-services.d.ts",
  "types/orca-testing.d.ts"
].map((file) => `resources/plugins/${file}`);
var ORCAD_NATIVE_CHAT_VISUALS_ARTIFACTS = [
  "native-chat-visuals/.claude-plugin/plugin.json",
  "native-chat-visuals/skills/orca-chat-visuals/SKILL.md"
];
var ORCAD_MOBILE_WEB_DIR = "out/mobile-web";
var ORCAD_MOBILE_WEB_MANIFEST = `${ORCAD_MOBILE_WEB_DIR}/manifest.json`;
var ORCAD_ARTIFACTS = [
  { filename: ORCAD_CLI_ENTRY_FILENAME },
  { filename: ORCAD_CLI_PACKAGE_FILENAME },
  { filename: ORCAD_LAUNCHER_FILENAME },
  { filename: ORCAD_BOOT_FILENAME },
  { filename: ORCAD_SERVER_ENTRY_FILENAME },
  { filename: "parcel-watcher-process-entry.js" },
  { filename: "daemon-entry.js" },
  { filename: "runtime-environment-store-worker-entry.js" },
  { filename: "profile-state-writer-worker-entry.js" },
  { filename: "profile-state-backup-worker-entry.js" },
  { filename: "command-path-directory-worker-entry.js" },
  { filename: ORCAD_FOREIGN_SQLITE_READER_ENTRY },
  { filename: "journal-sql-worker-entry.js" },
  { filename: "journal-sql-reader-entry.js" },
  { filename: "agent-identity-worker-entry.js" },
  { filename: "bots-db-worker-entry.js" },
  { filename: "codex-project-trust-worker-entry.js" },
  { filename: "codex-history-disk-usage-worker-entry.js" },
  { filename: "codex-account-copies-worker-entry.js" },
  { filename: "github-cache-writer-worker-entry.js" },
  { filename: "codex-rollout-history-references-worker-entry.js" },
  { filename: "orchestration-reader-entry.js" },
  { filename: "page-metadata-worker-entry.js" },
  { filename: ORCAD_PORT_SCAN_COMMAND_WORKER_ENTRY },
  { filename: ORCAD_SESSION_SCANNER_SERVICE_ENTRY },
  { filename: "wsl-transcript-fs-process-entry.js" },
  { filename: ORCAD_SESSION_SEARCH_WORKER_ENTRY },
  { filename: "worker-thread-child-process-entry.js" },
  { filename: "speech-migration-worker-entry.js" },
  { filename: "claude-profile-setup-worker-entry.js" },
  { filename: "claude-conversation-fork-worker-entry.js" },
  { filename: "usage-scan-worker-entry.js" },
  { filename: "workspace-space-scan-worker-entry.js" },
  { filename: "stt-worker.js" },
  { filename: "google-pdf-text-worker-entry.js" },
  { filename: ORCAD_PDF_CHARACTER_MAPS_FILENAME },
  { filename: "browser-cookie-source-sites-worker-entry.js" },
  { filename: ORCAD_COMPUTER_SIDECAR_ENTRY },
  ...ORCAD_COMPUTER_USE_RUNTIME_ARTIFACTS.map((filename) => ({ filename })),
  { filename: ORCAD_SERVER_TARGET_FILENAME },
  { filename: ORCAD_NODE_RUNTIME_MARKER_FILENAME },
  { filename: ORCAD_PARCEL_WATCHER_ENTRY },
  { filename: ORCAD_PARCEL_WATCHER_NATIVE },
  { filename: ORCAD_EMOJI_SHORTCODE_DATASET },
  ...ORCAD_NODE_PTY_JS_ARTIFACTS.map((filename) => ({ filename })),
  ...ORCAD_RIPGREP_LICENSE_ARTIFACTS.map((filename) => ({ filename })),
  ...ORCAD_NATIVE_CHAT_VISUALS_ARTIFACTS.map((filename) => ({ filename })),
  ...ORCAD_PLUGIN_AUTHORING_ARTIFACTS.map((filename) => ({ filename })),
  { filename: ORCAD_MOBILE_WEB_MANIFEST }
];
var TARGET_ONLY_ARTIFACTS = new Set([
  ORCAD_SERVER_TARGET_FILENAME,
  ORCAD_NODE_RUNTIME_MARKER_FILENAME,
  ORCAD_PARCEL_WATCHER_NATIVE
]);

var warned = false;
function reportWindowsCommandLineRecoveryHealth(rows) {
  if (warned) {
    return;
  }
  const self = rows.find((row) => row.pid === process.pid);
  if (!self || (self.commandLine ?? "") !== "") {
    return;
  }
  warned = true;
  const recovered = rows.filter((row) => (row.commandLine ?? "") !== "").length;
  console.warn("[windows-process-table] command-line recovery is refused on this host: the querying " + "process has no command line of its own, so NtQueryInformationProcess" + "(ProcessCommandLineInformation) is failing for every process. Agent identity matching " + "falls back to image names. A hooked ntdll that does not know class 60 is the usual cause.", { processes: rows.length, withCommandLine: recovered });
}

var import_process_host = __toESM(require_run_process());
var import_windows_system_binary = __toESM(require_windows_system_binary());
var WINDOWS_CIM_QUERY_TIMEOUT_MS = 3000;
var WINDOWS_CIM_MAX_OUTPUT_BYTES = 8 * 1024 * 1024;
var WITHHELD_COMMAND_LINE_IMAGE = "lsass.exe";
var POWERSHELL_PROCESS_QUERY = "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; & { " + "Get-CimInstance -ClassName Win32_Process -Property CommandLine,CreationDate,Name,ParentProcessId,ProcessId " + `-Filter "Name <> '${WITHHELD_COMMAND_LINE_IMAGE}'"; ` + "Get-CimInstance -ClassName Win32_Process -Property CreationDate,Name,ParentProcessId,ProcessId " + `-Filter "Name = '${WITHHELD_COMMAND_LINE_IMAGE}'" } | ` + "Select-Object CommandLine,Name,ParentProcessId,ProcessId," + "@{Name='CreationTimeMs';Expression={([DateTimeOffset]$_.CreationDate).ToUnixTimeMilliseconds()}} | " + "ConvertTo-Json -Compress";
function fieldAsString(value) {
  if (typeof value === "string") {
    return value;
  }
  return value === null || value === undefined ? "" : String(value);
}
function fieldAsNumber(value) {
  if (typeof value === "number") {
    return value;
  }
  return typeof value === "string" ? Number.parseInt(value, 10) : Number.NaN;
}
function parseWindowsCimProcessRows(stdout) {
  const trimmed = stdout.trim();
  if (!trimmed) {
    return [];
  }
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return null;
  }
  const items = Array.isArray(parsed) ? parsed : [parsed];
  return items.flatMap((item) => {
    if (!item || typeof item !== "object") {
      return [];
    }
    const row = item;
    const pid = fieldAsNumber(row.ProcessId);
    const ppid = fieldAsNumber(row.ParentProcessId);
    if (!Number.isFinite(pid) || !Number.isFinite(ppid)) {
      return [];
    }
    const name = fieldAsString(row.Name);
    const commandLine = fieldAsString(row.CommandLine);
    const creationTimeMs = fieldAsNumber(row.CreationTimeMs);
    return [
      {
        pid,
        ppid,
        name,
        command: commandLine || name,
        ...creationTimeMs > 0 ? { creationTimeMs } : {},
        ...commandLine.trim().length === 0 ? { commandLineUnavailable: true } : {}
      }
    ];
  });
}
async function readWindowsProcessRowsWithCim() {
  const result = await import_process_host.runProcess({
    program: import_windows_system_binary.windowsPowerShellPath(),
    args: ["-NoProfile", "-NonInteractive", "-Command", POWERSHELL_PROCESS_QUERY],
    timeoutMs: WINDOWS_CIM_QUERY_TIMEOUT_MS,
    maxOutputBytes: WINDOWS_CIM_MAX_OUTPUT_BYTES
  });
  if (result.timedOut || result.code !== 0) {
    throw new Error(`windows process table CIM scan failed (code=${result.code} timedOut=${result.timedOut})`);
  }
  const rows = parseWindowsCimProcessRows(result.stdout);
  if (!rows || rows.length === 0) {
    throw new Error("windows process table CIM scan returned no rows");
  }
  return rows;
}

class WindowsProcessTableTimeoutError extends Error {
  constructor(message) {
    super(message);
    this.name = "WindowsProcessTableTimeoutError";
  }
}

function toIdentityRow(row) {
  return {
    pid: row.pid,
    ppid: row.ppid,
    name: row.name,
    ...typeof row.creationTimeMs === "number" ? { creationTimeMs: row.creationTimeMs } : {}
  };
}
var identityProjections = new WeakMap;

var __filename = "/home/neil/projects/orca/.claude/worktrees/review-trim-chatfix/src/main/windows/windows-process-table.ts";
var cachedRequireNative;
function getRequireNative() {
  cachedRequireNative ??= installSiblingRequire(__filename);
  return cachedRequireNative;
}
var PROCESS_DATA_FLAG = { None: 0, Memory: 1, CommandLine: 2, CreationTime: 4 };
var RELAY_ADDON_FILENAME = `./${ORCAD_WINDOWS_PROCESS_TREE_FILENAME}`;
var FLAGGED_ADDON_IMPORT = "ReadProcessMemory";
function stagedRelayAddonIsUnpatched() {
  const addonPath = getRequireNative().resolve?.(RELAY_ADDON_FILENAME);
  if (!addonPath) {
    return false;
  }
  try {
    return readFileSync(addonPath).includes(FLAGGED_ADDON_IMPORT);
  } catch {
    return false;
  }
}
var warnedAboutCimFallback = false;
var cachedModule;
var moduleLoader = loadWindowsProcessTree;
var cimScan = readWindowsProcessRowsWithCim;
function adaptAddon(addon) {
  return {
    ...addon,
    ProcessDataFlag: PROCESS_DATA_FLAG,
    supportedProcessDataFlags: addon.supportedProcessDataFlags,
    getProcessCreationTime: addon.getProcessCreationTime,
    getAllProcesses: (callback, flags) => addon.getProcessList(callback, flags ?? 0)
  };
}
function loadWindowsProcessTree() {
  if (cachedModule !== undefined) {
    return cachedModule;
  }
  if (process.platform !== "win32") {
    cachedModule = null;
    return cachedModule;
  }
  try {
    cachedModule = getRequireNative()("@vscode/windows-process-tree");
    return cachedModule;
  } catch {}
  try {
    const addon = getRequireNative()(RELAY_ADDON_FILENAME);
    if (typeof addon?.getProcessList !== "function") {
      cachedModule = null;
      return cachedModule;
    }
    if (stagedRelayAddonIsUnpatched()) {
      console.warn(`[windows-process-table] the addon staged beside the relay bundle still imports ` + `${FLAGGED_ADDON_IMPORT}, so it was built from unpatched source and reads every ` + "process address space. Refusing it and falling back to the CIM scan; redeploy the " + "relay so the staged addon is rebuilt.");
      cachedModule = null;
      return cachedModule;
    }
    cachedModule = adaptAddon(addon);
  } catch {
    cachedModule = null;
  }
  return cachedModule;
}
var WINDOWS_PROCESS_QUERY_TIMEOUT_MS = 3000;
var unreturnedReads = new Set;
var readSequence = 0;
var nativeReaderEpoch = 0;
var nativeReadGate = Promise.resolve();
var IDENTITY_PROJECTION = {
  flags: (native) => native.ProcessDataFlag.None | (native.ProcessDataFlag.CreationTime ?? 0),
  fromNative: toIdentityRow
};
var DETAILED_PROJECTION = {
  flags: (native) => IDENTITY_PROJECTION.flags(native) | native.ProcessDataFlag.CommandLine,
  fromNative: (row) => ({ ...toIdentityRow(row), command: row.commandLine ?? "" }),
  cimFallback: readCimRows
};
function ignoreSettlement() {}
function readNativeRows(projection) {
  const attempt = nativeReadGate.then(() => readOneSnapshot(projection));
  nativeReadGate = attempt.then(ignoreSettlement, ignoreSettlement);
  return attempt;
}
function readOneSnapshot(projection) {
  const native = moduleLoader();
  if (!native) {
    if (process.platform === "win32" && projection.cimFallback) {
      if (!warnedAboutCimFallback) {
        warnedAboutCimFallback = true;
        console.warn("[windows-process-table] no native binding; falling back to a powershell.exe CIM scan at each caller poll. See docs/reference/windows-process-enumeration.md.");
      }
      return projection.cimFallback();
    }
    return Promise.reject(new Error("windows process table unavailable"));
  }
  if (unreturnedReads.size > 0) {
    return Promise.reject(new WindowsProcessTableTimeoutError("windows process table is wedged: an earlier read has not returned"));
  }
  const readId = ++readSequence;
  const readerEpoch = nativeReaderEpoch;
  const flags = projection.flags(native);
  return new Promise((resolve, reject) => {
    let deadline;
    try {
      deadline = setTimeout(() => {
        if (readerEpoch === nativeReaderEpoch) {
          unreturnedReads.add(readId);
        }
        reject(new WindowsProcessTableTimeoutError("windows process table timed out"));
      }, WINDOWS_PROCESS_QUERY_TIMEOUT_MS);
      deadline.unref?.();
      native.getAllProcesses((processes) => {
        clearTimeout(deadline);
        unreturnedReads.delete(readId);
        if (!Array.isArray(processes)) {
          reject(new Error("windows process table returned no snapshot"));
          return;
        }
        if (!processes.some((row) => row.pid === process.pid)) {
          reject(new Error("windows process table is unreadable"));
          return;
        }
        if ((flags & native.ProcessDataFlag.CommandLine) !== 0) {
          reportWindowsCommandLineRecoveryHealth(processes);
        }
        resolve(processes.map(projection.fromNative));
      }, flags);
    } catch (error) {
      clearTimeout(deadline);
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
}
async function readCimRows() {
  const rows = await cimScan();
  if (!rows.some((row) => row.pid === process.pid)) {
    throw new Error("windows process table is unreadable");
  }
  return rows;
}
var identityReader = createProcessTableSnapshotReader({
  runPs: () => readNativeRows(IDENTITY_PROJECTION),
  now: () => Date.now()
});
var detailedReader = createProcessTableSnapshotReader({
  runPs: () => readNativeRows(DETAILED_PROJECTION),
  now: () => Date.now()
});
var readWindowsProcessTable = detailedReader.getSnapshot;
var readWindowsProcessTableFresh = detailedReader.getFreshSnapshot;

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

var import_process_tree_kill_gate = __toESM(require_process_tree_kill_gate());

var processTableIndexes = new WeakMap;

var projectedRows = new WeakMap;

import { execFile } from "node:child_process";

import { lstat } from "node:fs/promises";
import { posix } from "node:path";

var DIRECTORY_LISTING_MAX_ENTRIES = 1e5;
var DIRECTORY_LISTING_MAX_RETAINED_BYTES = 8 * 1024 * 1024;

class DirectoryListingCapacityError extends Error {
  code = "directory_listing_capacity";
  constructor() {
    super("Directory listing is too large to retain safely. Narrow the folder before retrying.");
    this.name = "DirectoryListingCapacityError";
  }
}

class DirectoryListingBudget {
  entries = 0;
  retainedBytes = 0;
  record(name) {
    const bytes = name.length * 2 + 128;
    if (this.entries >= DIRECTORY_LISTING_MAX_ENTRIES || this.retainedBytes + bytes > DIRECTORY_LISTING_MAX_RETAINED_BYTES) {
      throw new DirectoryListingCapacityError;
    }
    this.entries += 1;
    this.retainedBytes += bytes;
  }
}

function monotonicNow() {
  return performance.now();
}
var DEADLINE_PASSED = /* @__PURE__ */ Symbol("deadline");
function createSettleNotifier(promise) {
  const waiters = new Set;
  let result;
  const settle = (settled) => {
    result = settled;
    for (const waiter of waiters) {
      waiter(settled);
    }
    waiters.clear();
  };
  promise.then((value) => settle({ ok: true, value }), (error) => settle({ ok: false, error }));
  return (deadline) => result ? Promise.resolve(result) : new Promise((resolve) => {
    const waiter = (settled) => {
      clearTimeout(timer);
      resolve(settled);
    };
    waiters.add(waiter);
    const timer = setTimeout(() => {
      waiters.delete(waiter);
      resolve(DEADLINE_PASSED);
    }, Math.max(0, deadline - monotonicNow()));
  });
}
async function beforeDeadline(pending, deadline) {
  const settled = await createSettleNotifier(pending)(deadline);
  if (settled === DEADLINE_PASSED) {
    return DEADLINE_PASSED;
  }
  if (!settled.ok) {
    throw settled.error;
  }
  return settled.value;
}

import { opendir, readdir } from "node:fs/promises";
var DEFAULT_LISTED_BATCH_SIZE = 32;
var MAX_LISTED_BATCH_SIZE = 4096;
function listedBatchSize(bufferSize) {
  return bufferSize !== undefined && bufferSize >= 1 ? Math.min(MAX_LISTED_BATCH_SIZE, Math.trunc(bufferSize)) : DEFAULT_LISTED_BATCH_SIZE;
}
async function openDirectory(path, options) {
  if (process.platform === "win32") {
    return new ListedDirectory(path, await readdir(path, { withFileTypes: true }), listedBatchSize(options?.bufferSize));
  }
  return opendir(path, options);
}
class ListedDirectory {
  path;
  entries;
  batchSize;
  next = 0;
  constructor(path, entries, batchSize) {
    this.path = path;
    this.entries = entries;
    this.batchSize = batchSize;
  }
  readSync() {
    return this.next < this.entries.length ? this.entries[this.next++] : null;
  }
  async read() {
    if (this.next > 0 && this.next % this.batchSize === 0) {
      await new Promise((resolve) => setImmediate(resolve));
    }
    return this.readSync();
  }
  closeSync() {
    this.entries = [];
  }
  async close() {
    this.closeSync();
  }
  async* [Symbol.asyncIterator]() {
    try {
      for (let entry = await this.read();entry; entry = await this.read()) {
        yield entry;
      }
    } finally {
      this.closeSync();
    }
  }
}

var deviceFilesystem = {
  openDirectory: (path) => openDirectory(path),
  readDevice: (path) => lstat(path, { bigint: true })
};
var VERIFIED_PTY_NAME_TTL_MS = 5 * 60000;
var verifiedPtyNamesByDeps = new WeakMap;
function verifiedPtyNames(deps, now) {
  let verified = verifiedPtyNamesByDeps.get(deps);
  if (!verified) {
    verified = new Map;
    verifiedPtyNamesByDeps.set(deps, verified);
  }
  for (const [device, verifiedAt] of verified) {
    if (now - verifiedAt >= VERIFIED_PTY_NAME_TTL_MS) {
      verified.delete(device);
    }
  }
  return verified;
}
var TDEV_COLUMN = /^([^\S\r\n]*\d+[^\S\r\n]+\d+[^\S\r\n]+-?\d+[^\S\r\n]+-?\d+[^\S\r\n]+\S+[^\S\r\n]+)(\S+)(?=[^\S\r\n]+\S)/;
var TDEV_COLUMNS = new RegExp(TDEV_COLUMN.source, "gm");
function deviceKey(rdev) {
  const device = BigInt.asUintN(32, rdev);
  const signedDevice = BigInt.asIntN(32, rdev);
  if (rdev !== device && rdev !== signedDevice && rdev !== BigInt.asUintN(64, signedDevice)) {
    return null;
  }
  return `${device >> 24n}/${device & 0xffffffn}`;
}
async function readDeviceKey(deps, name) {
  try {
    const stat = await deps.readDevice(posix.join("/dev", name)).catch(() => null);
    return stat?.isCharacterDevice() ? deviceKey(stat.rdev) : null;
  } catch {
    return null;
  }
}
async function readPtyNames(devices, deps, signal) {
  const names = new Map;
  const verified = verifiedPtyNames(deps, monotonicNow());
  for (const device of devices) {
    signal?.throwIfAborted();
    const name = `ttys${device.slice(device.indexOf("/") + 1).padStart(3, "0")}`;
    if (verified.has(device)) {
      names.set(device, name);
    } else if (await readDeviceKey(deps, name) === device) {
      verified.set(device, monotonicNow());
      names.set(device, name);
    }
  }
  signal?.throwIfAborted();
  return names;
}
async function readTerminalNames(devices, names, deps, signal) {
  const entries = [];
  const budget = new DirectoryListingBudget;
  signal?.throwIfAborted();
  for await (const entry of await deps.openDirectory("/dev")) {
    signal?.throwIfAborted();
    if (entry.name.includes("�")) {
      throw new ProcessTableCaptureError("undecodable_device_name");
    }
    budget.record(entry.name);
    entries.push(entry.name);
  }
  let unresolved = [...devices].filter((device) => !names.has(device)).length;
  for (const name of entries) {
    if (unresolved === 0) {
      break;
    }
    signal?.throwIfAborted();
    const device = await readDeviceKey(deps, name);
    if (device !== null && devices.has(device) && !names.has(device)) {
      names.set(device, Buffer.byteLength(name, "utf8") < 255 ? name : "??");
      unresolved -= 1;
    }
  }
  signal?.throwIfAborted();
}
async function nameDarwinTerminalDevices(devices, deps = deviceFilesystem, signal) {
  const names = await readPtyNames(devices, deps, signal);
  if (names.size < devices.size) {
    await readTerminalNames(devices, names, deps, signal);
  }
  return names;
}

var namingInFlight = null;
var DARWIN_TERMINAL_NAMING_STALL_MS = 500;
function claimDarwinTerminalNaming(name) {
  if (namingInFlight) {
    return null;
  }
  const pending = name();
  const pass = { claimedAtMs: monotonicNow(), drained: createSettleNotifier(pending) };
  namingInFlight = pass;
  const release = () => {
    if (namingInFlight === pass) {
      namingInFlight = null;
    }
  };
  pending.then(release, release);
  return pending;
}
async function waitForDarwinTerminalNaming(deadline) {
  const pass = namingInFlight;
  if (!pass) {
    return "drained";
  }
  const stallAt = pass.claimedAtMs + DARWIN_TERMINAL_NAMING_STALL_MS;
  if (monotonicNow() >= stallAt) {
    return "stalled";
  }
  if (await pass.drained(Math.min(deadline, stallAt)) !== DEADLINE_PASSED) {
    return "drained";
  }
  return monotonicNow() >= deadline ? DEADLINE_PASSED : "stalled";
}

import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { access, readFile } from "node:fs/promises";
import { dirname as dirname2, isAbsolute as isAbsolute2, join as join2, resolve } from "node:path";

var PROTO_VERSION = 1;
var HEADER_BYTES = 6;
var MAX_REQ_PAYLOAD = 64 * 1024;
var MAX_RESP_PAYLOAD = 32 * 1024 * 1024;
var OP_READ_TABLE = 1;
var OP_READ_CWD = 2;
var OP_READ_PATH = 3;
var OP_PING = 4;
var STATUS_OK = 0;
var STATUS_NOT_FOUND = 1;
var QFLAG_INCLUDE_COMMAND = 1;
var QFLAG_SELECT_PIDS = 2;
var QFLAG_SELECT_TTY = 4;
var RFLAG_SESSION_LEADER = 1;
var RFLAG_HAS_COMMAND = 2;
var RFLAG_COMMAND_INCOMPLETE = 4;
var ROW_FIXED_BYTES = 44;

class ProcessQueryError extends Error {
  kind;
  atOrphanCap;
  constructor(kind, message, options) {
    super(message, options);
    this.name = "ProcessQueryError";
    this.kind = kind;
    this.atOrphanCap = options?.atOrphanCap === true;
  }
}
function isProcessQueryStalledError(error) {
  return error instanceof ProcessQueryError && error.kind === "stalled";
}
function isProcessQueryUnavailableError(error) {
  return error instanceof ProcessQueryError && error.kind === "unavailable";
}
function buildFrame(op, reqId, body) {
  const payloadLen = HEADER_BYTES + body.length;
  if (payloadLen > MAX_REQ_PAYLOAD) {
    throw new ProcessQueryError("error", `process-query request payload (${payloadLen} bytes) exceeds ${MAX_REQ_PAYLOAD}-byte limit`);
  }
  const frame = Buffer.allocUnsafe(4 + payloadLen);
  frame.writeUInt32BE(payloadLen, 0);
  frame[4] = PROTO_VERSION;
  frame[5] = op;
  frame.writeUInt32BE(reqId >>> 0, 6);
  body.copy(frame, 10);
  return frame;
}
function encodePingRequest(reqId) {
  return buildFrame(OP_PING, reqId, Buffer.alloc(0));
}
function encodeReadPathRequest(reqId, op, pid) {
  if (!Number.isInteger(pid) || pid <= 0 || pid > 2147483647) {
    throw new TypeError(`process-query: invalid pid ${pid}`);
  }
  const body = Buffer.allocUnsafe(4);
  body.writeInt32BE(pid, 0);
  return buildFrame(op, reqId, body);
}
function encodeReadTableRequest(reqId, query) {
  const selectPids = query.pids !== undefined;
  const selectTty = query.tty !== undefined;
  if (selectPids && selectTty) {
    throw new TypeError("readProcessTable: pids and tty are exclusive");
  }
  let flags = query.command ? QFLAG_INCLUDE_COMMAND : 0;
  if (selectPids) {
    flags |= QFLAG_SELECT_PIDS;
  } else if (selectTty) {
    flags |= QFLAG_SELECT_TTY;
  }
  const ctypeBuf = Buffer.from(query.ctype ?? "C", "utf8");
  if (ctypeBuf.length > 256) {
    throw new TypeError("readProcessTable: ctype exceeds 256 bytes");
  }
  let selectorBuf;
  if (selectPids && query.pids) {
    const uniquePids = [];
    const seen = new Set;
    for (const pid of query.pids) {
      if (!Number.isInteger(pid) || pid < 1 || pid > 2147483647) {
        throw new TypeError("readProcessTable: pids must be positive integers");
      }
      if (!seen.has(pid)) {
        seen.add(pid);
        uniquePids.push(pid);
      }
    }
    selectorBuf = Buffer.allocUnsafe(4 + uniquePids.length * 4);
    selectorBuf.writeUInt32BE(uniquePids.length, 0);
    for (let i = 0;i < uniquePids.length; i += 1) {
      selectorBuf.writeInt32BE(uniquePids[i], 4 + i * 4);
    }
  } else if (selectTty && query.tty !== undefined) {
    const ttyBuf = Buffer.from(query.tty, "utf8");
    if (ttyBuf.length > 256) {
      throw new TypeError("readProcessTable: tty exceeds 256 bytes");
    }
    selectorBuf = Buffer.allocUnsafe(2 + ttyBuf.length);
    selectorBuf.writeUInt16BE(ttyBuf.length, 0);
    ttyBuf.copy(selectorBuf, 2);
  } else {
    selectorBuf = Buffer.alloc(0);
  }
  const body = Buffer.allocUnsafe(1 + 2 + ctypeBuf.length + selectorBuf.length);
  body[0] = flags;
  body.writeUInt16BE(ctypeBuf.length, 1);
  ctypeBuf.copy(body, 3);
  selectorBuf.copy(body, 3 + ctypeBuf.length);
  return buildFrame(OP_READ_TABLE, reqId, body);
}
function decodeResponseFrame(payload) {
  if (payload.length < HEADER_BYTES) {
    throw new ProcessQueryError("error", "Truncated process-query response header");
  }
  const version = payload[0];
  if (version !== PROTO_VERSION) {
    throw new ProcessQueryError("error", `Unsupported process-query protocol version ${version}`);
  }
  return {
    version,
    status: payload[1],
    reqId: payload.readUInt32BE(2),
    body: payload.subarray(HEADER_BYTES)
  };
}
function decodePingBody(body) {
  if (body.length !== 4) {
    throw new ProcessQueryError("error", "Invalid process-query ping response");
  }
  return body.readUInt32BE(0);
}
function decodePathBody(body) {
  if (body.length < 4) {
    throw new ProcessQueryError("error", "Truncated process-query path response");
  }
  const len = body.readUInt32BE(0);
  if (4 + len !== body.length) {
    throw new ProcessQueryError("error", "Malformed process-query path response length");
  }
  return body.subarray(4, 4 + len).toString("utf8");
}
function decodeTableBody(body) {
  if (body.length < 4) {
    throw new ProcessQueryError("error", "Truncated process-query table response");
  }
  const rowCount = body.readUInt32BE(0);
  let pos = 4;
  const rows = [];
  for (let i = 0;i < rowCount; i += 1) {
    if (pos + ROW_FIXED_BYTES + 2 > body.length) {
      throw new ProcessQueryError("error", "Truncated process-query row header");
    }
    const pid = body.readInt32BE(pos);
    const ppid = body.readInt32BE(pos + 4);
    const pgid = body.readInt32BE(pos + 8);
    const tpgid = body.readInt32BE(pos + 12);
    const tdev = body.readInt32BE(pos + 16);
    const status = body[pos + 20];
    const nice = body.readInt8(pos + 21);
    const rowFlags = body[pos + 22];
    const flags = body.readUInt32BE(pos + 24);
    const uid = body.readUInt32BE(pos + 28);
    const startSec = Number(body.readBigInt64BE(pos + 32));
    const startUsec = body.readInt32BE(pos + 40);
    pos += ROW_FIXED_BYTES;
    const commLen = body.readUInt16BE(pos);
    pos += 2;
    if (pos + commLen > body.length) {
      throw new ProcessQueryError("error", "Truncated process-query comm field");
    }
    const comm = body.subarray(pos, pos + commLen).toString("utf8");
    pos += commLen;
    const row = {
      pid,
      ppid,
      pgid,
      tpgid,
      tdev,
      status,
      flags,
      nice,
      uid,
      sessionLeader: (rowFlags & RFLAG_SESSION_LEADER) !== 0,
      startSec,
      startUsec,
      comm
    };
    if ((rowFlags & RFLAG_HAS_COMMAND) !== 0) {
      if (pos + 4 > body.length) {
        throw new ProcessQueryError("error", "Truncated process-query command length");
      }
      const cmdLen = body.readUInt32BE(pos);
      pos += 4;
      if (pos + cmdLen > body.length) {
        throw new ProcessQueryError("error", "Truncated process-query command field");
      }
      row.command = body.subarray(pos, pos + cmdLen).toString("utf8");
      row.commandIncomplete = (rowFlags & RFLAG_COMMAND_INCOMPLETE) !== 0;
      pos += cmdLen;
    }
    rows.push(row);
  }
  if (pos !== body.length) {
    throw new ProcessQueryError("error", "Trailing bytes in process-query table response");
  }
  return rows;
}
function createFrameReader() {
  let chunks = [];
  let buffered = 0;
  let expectedLen = null;
  return {
    push: (chunk) => {
      chunks.push(chunk);
      buffered += chunk.length;
      const frames = [];
      for (;; ) {
        if (expectedLen === null) {
          if (buffered < 4) {
            return frames;
          }
          const combined = chunks.length === 1 ? chunks[0] : Buffer.concat(chunks);
          const payloadLen = combined.readUInt32BE(0);
          if (payloadLen < HEADER_BYTES || payloadLen > MAX_RESP_PAYLOAD) {
            throw new ProcessQueryError("error", `Invalid process-query frame length ${payloadLen}`);
          }
          expectedLen = payloadLen;
          const rest = combined.subarray(4);
          chunks = rest.length > 0 ? [rest] : [];
          buffered = rest.length;
        }
        if (buffered < expectedLen) {
          return frames;
        }
        const combined = chunks.length === 1 ? chunks[0] : Buffer.concat(chunks);
        const payload = combined.subarray(0, expectedLen);
        const rest = combined.subarray(expectedLen);
        chunks = rest.length > 0 ? [rest] : [];
        buffered = rest.length;
        expectedLen = null;
        frames.push(decodeResponseFrame(payload));
      }
    }
  };
}

var __dirname = "/home/neil/projects/orca/.claude/worktrees/review-trim-chatfix/src/shared/process-observation/darwin";
var PROCESS_QUERY_BINARY_NAME = "orca-process-query";
function addUnique(list, candidate) {
  if (!candidate || !isAbsolute2(candidate) || list.includes(candidate)) {
    return;
  }
  list.push(candidate);
}
function repoRootFromModuleDir(moduleDir) {
  let current = resolve(moduleDir);
  for (let depth = 0;depth < 10; depth += 1) {
    if (current.endsWith("/out/main") || current.endsWith("/out/cli") || current.endsWith("/src/shared/process-observation/darwin")) {
      if (current.endsWith("/src/shared/process-observation/darwin")) {
        return resolve(current, "../../../..");
      }
      return resolve(current, "../..");
    }
    const parent = dirname2(current);
    if (parent === current) {
      break;
    }
    current = parent;
  }
  return null;
}
function processQueryBinaryCandidates(options = {}) {
  const platform = options.platform ?? process.platform;
  if (platform !== "darwin") {
    return [];
  }
  const arch = options.arch ?? process.arch;
  const execPath = options.execPath ?? process.execPath;
  const argv1 = options.argv1 ?? process.argv[1];
  const env = options.env ?? process.env;
  const resourcesPath = options.resourcesPath ?? ("resourcesPath" in process && typeof process.resourcesPath === "string" ? process.resourcesPath : undefined) ?? env.ORCA_APP_RESOURCES_PATH;
  const moduleDir = options.moduleDir ?? __dirname;
  const candidates = [];
  const override = env.ORCA_DARWIN_PROCESS_QUERY_BIN?.trim();
  if (override && isAbsolute2(override)) {
    addUnique(candidates, override);
  }
  const execDir = dirname2(execPath);
  if (execDir.endsWith("/Contents/MacOS")) {
    addUnique(candidates, join2(execDir, PROCESS_QUERY_BINARY_NAME));
  }
  if (resourcesPath && isAbsolute2(resourcesPath)) {
    addUnique(candidates, resolve(resourcesPath, "..", "MacOS", PROCESS_QUERY_BINARY_NAME));
  }
  addUnique(candidates, join2(execDir, "bin", PROCESS_QUERY_BINARY_NAME));
  const isElectron = typeof process.versions.electron === "string";
  if (!isElectron && argv1 && isAbsolute2(argv1) && !argv1.startsWith("/$bunfs/")) {
    addUnique(candidates, join2(dirname2(argv1), "bin", PROCESS_QUERY_BINARY_NAME));
  }
  const repoRoot = repoRootFromModuleDir(moduleDir);
  if (repoRoot) {
    addUnique(candidates, join2(repoRoot, "native", "process-query-macos", ".build", `darwin-${arch}`, PROCESS_QUERY_BINARY_NAME));
  }
  return candidates;
}
async function matchesRecordedChecksum(path) {
  const recorded = await readFile(`${path}.sha256`, "utf8").catch((error) => {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return null;
    }
    throw error;
  });
  return recorded === null || createHash("sha256").update(await readFile(path)).digest("hex") === recorded.trim();
}
async function resolveProcessQueryBinaryPath(options = {}) {
  const candidates = processQueryBinaryCandidates(options);
  for (const candidate of candidates) {
    try {
      await access(candidate, constants.X_OK);
    } catch {
      continue;
    }
    if (!await matchesRecordedChecksum(candidate).catch(() => false)) {
      throw new ProcessQueryError("unavailable", "orca-process-query does not match its checksum");
    }
    return candidate;
  }
  return null;
}

var import_process_host2 = __toESM(require_run_process());
var MINIMAL_HELPER_ENV = { PATH: "/usr/bin:/bin", LC_ALL: "C" };
var SPAWN_SHORTAGE = "the host could not start another process";
var TRANSIENT_SPAWN_CODES = new Set(["EMFILE", "ENFILE", "EAGAIN", "ENOMEM"]);
function isUnavailableSpawnError(error) {
  return !(error instanceof Error && ("code" in error) && typeof error.code === "string" && TRANSIENT_SPAWN_CODES.has(error.code));
}
function setStreamRef(stream, ref) {
  if (typeof stream !== "object" || stream === null) {
    return;
  }
  if (ref && "ref" in stream && typeof stream.ref === "function") {
    stream.ref();
  } else if (!ref && "unref" in stream && typeof stream.unref === "function") {
    stream.unref();
  }
}
function setHelperChildRef(child, ref) {
  if (ref) {
    child.ref();
  } else {
    child.unref();
  }
  setStreamRef(child.stdin, ref);
  setStreamRef(child.stdout, ref);
}
function verifyHandshakeResponse(response) {
  if (response.status !== STATUS_OK) {
    throw new ProcessQueryError("unavailable", "process-query handshake failed");
  }
  try {
    decodePingBody(response.body);
  } catch {
    throw new ProcessQueryError("unavailable", "Invalid process-query handshake body");
  }
}
function buildHandshakeFrame(reqId) {
  return encodePingRequest(reqId);
}
function runWorkerHandshake(worker, reqId, timeoutMs, dispatch, onInvalid) {
  return new Promise((resolve, reject) => {
    dispatch(worker, {
      reqId,
      frame: buildHandshakeFrame(reqId),
      timeoutMs,
      resolve: (response) => {
        try {
          verifyHandshakeResponse(response);
          worker.ready = true;
          resolve();
        } catch (error) {
          const pqErr = error instanceof ProcessQueryError ? error : new ProcessQueryError("unavailable", "Invalid process-query handshake");
          onInvalid(pqErr);
          reject(pqErr);
        }
      },
      reject: (error) => reject(error instanceof ProcessQueryError ? error : new ProcessQueryError("unavailable", "handshake error", { cause: error }))
    });
  });
}
function destroyHelperChild(child, kill) {
  try {
    child.stdin?.destroy();
    child.stdout?.destroy();
    if (kill && typeof child.pid === "number" && child.pid > 0) {
      child.kill("SIGKILL");
    }
  } catch {}
  if (typeof child.pid === "number" && child.pid > 0) {
    child.unref();
  }
}
function spawnHelperChild(binaryPath) {
  let child;
  try {
    child = import_process_host2.spawnProcess({
      program: binaryPath,
      args: [],
      cwd: "/",
      env: MINIMAL_HELPER_ENV,
      detached: true,
      stdio: ["pipe", "pipe", "ignore"]
    });
  } catch (error) {
    throw new ProcessQueryError(isUnavailableSpawnError(error) ? "unavailable" : "error", "Failed to spawn orca-process-query", { cause: error });
  }
  if (!child.stdin || !child.stdout) {
    child.once("error", () => {});
    destroyHelperChild(child, true);
    throw new ProcessQueryError("error", "orca-process-query missing stdio pipes");
  }
  return child;
}
function attachHelperListeners(child, _isReady, onStdout, onFailure) {
  child.stdout?.on("data", onStdout);
  child.stdout?.on("error", () => onFailure(new ProcessQueryError("error", "helper stdout error")));
  child.stdin?.on("error", () => onFailure(new ProcessQueryError("error", "helper stdin error")));
  child.once("error", (error) => onFailure(new ProcessQueryError(isUnavailableSpawnError(error) ? "unavailable" : "error", isUnavailableSpawnError(error) ? "helper spawn error" : SPAWN_SHORTAGE, { cause: error })));
  child.once("exit", (code, signal) => onFailure(new ProcessQueryError("error", `helper exited (${code}/${signal})`)));
}

var HELLO_TIMEOUT_MS = 5000;
var IDLE_EXIT_MS = 60000;
function createProcessQueryWorkerLane(options) {
  const idleExitMs = options.idleExitMs ?? IDLE_EXIT_MS;
  const helloTimeoutMs = options.helloTimeoutMs ?? HELLO_TIMEOUT_MS;
  let generation = 0;
  let nextReqId = 1;
  let starting = false;
  let startingSince = null;
  let everReady = false;
  let disposed = false;
  let active = null;
  let inflight = null;
  let startingReq = null;
  let inflightTimer;
  let idleTimer;
  const queue = [];
  const abandonedWorkers = new Set;
  const clearTimers = () => {
    clearTimeout(inflightTimer);
    clearTimeout(idleTimer);
    inflightTimer = undefined;
    idleTimer = undefined;
  };
  const stopActiveGracefully = () => {
    clearTimeout(idleTimer);
    idleTimer = undefined;
    const worker = active;
    if (!worker) {
      return;
    }
    active = null;
    generation += 1;
    try {
      worker.child.stdin?.end();
    } catch {}
    setHelperChildRef(worker.child, false);
  };
  const scheduleIdleExit = () => {
    clearTimeout(idleTimer);
    idleTimer = undefined;
    if (!active || inflight || starting || queue.length > 0) {
      return;
    }
    setHelperChildRef(active.child, false);
    idleTimer = setTimeout(() => {
      idleTimer = undefined;
      if (active && !inflight && !starting && queue.length === 0) {
        stopActiveGracefully();
      }
    }, idleExitMs);
    idleTimer.unref();
  };
  const teardownActive = (workerGen, error, trackOrphan) => {
    if (active?.generation !== workerGen) {
      return;
    }
    clearTimers();
    const worker = active;
    active = null;
    generation += 1;
    if (trackOrphan) {
      abandonedWorkers.add(worker.child);
      worker.child.once("exit", () => {
        abandonedWorkers.delete(worker.child);
      });
    }
    destroyHelperChild(worker.child, true);
    const current = inflight;
    inflight = null;
    if (trackOrphan) {
      current?.onStall?.();
    }
    current?.reject(error);
    if (!starting && !disposed) {
      pump();
    }
  };
  const dispatchOnWorker = (worker, req) => {
    clearTimeout(idleTimer);
    idleTimer = undefined;
    setHelperChildRef(worker.child, true);
    inflight = req;
    inflightTimer = setTimeout(() => {
      inflightTimer = undefined;
      if (inflight === req && active === worker) {
        teardownActive(worker.generation, new ProcessQueryError("stalled", `process-query ${options.name} timed out after ${req.timeoutMs}ms`), worker.ready);
      }
    }, req.timeoutMs);
    inflightTimer.unref();
    try {
      worker.child.stdin?.write(req.frame);
    } catch (error) {
      teardownActive(worker.generation, new ProcessQueryError("error", "Failed to write request", { cause: error }), false);
    }
  };
  const consumeStdout = (worker, chunk) => {
    if (active !== worker) {
      return;
    }
    let frames;
    try {
      frames = worker.reader.push(chunk);
    } catch (error) {
      const pqErr = error instanceof ProcessQueryError ? error : new ProcessQueryError("error", "Malformed frame");
      teardownActive(worker.generation, pqErr, false);
      return;
    }
    for (const frame of frames) {
      const current = inflight;
      if (!current || frame.reqId !== current.reqId) {
        teardownActive(worker.generation, new ProcessQueryError("error", "Unexpected response reqId"), false);
        return;
      }
      clearTimeout(inflightTimer);
      inflightTimer = undefined;
      inflight = null;
      current.resolve(frame);
      if (!starting && !disposed && active === worker) {
        pump();
      }
    }
  };
  const startWorker = async () => {
    if (abandonedWorkers.size >= options.maxAbandoned) {
      throw new ProcessQueryError("stalled", `process-query ${options.name} lane at orphan cap (${abandonedWorkers.size})`, { atOrphanCap: true });
    }
    const binaryPath = await options.resolveBinaryPath();
    if (disposed) {
      throw new ProcessQueryError("error", "process-query lane disposed");
    }
    if (!binaryPath) {
      throw new ProcessQueryError("unavailable", "orca-process-query is missing or not executable");
    }
    const myGen = ++generation;
    const child = spawnHelperChild(binaryPath);
    const worker = {
      generation: myGen,
      child,
      ready: false,
      reader: createFrameReader()
    };
    active = worker;
    attachHelperListeners(child, () => worker.ready, (chunk) => consumeStdout(worker, chunk), (error) => teardownActive(myGen, error, false));
    try {
      await runWorkerHandshake(worker, nextReqId++, helloTimeoutMs, dispatchOnWorker, (pqErr) => teardownActive(myGen, pqErr, false));
    } catch (error) {
      if (disposed || error instanceof ProcessQueryError && error.message === SPAWN_SHORTAGE) {
        throw error;
      }
      throw new ProcessQueryError("unavailable", `orca-process-query did not start: ${errorMessage(error)}`, { cause: error });
    }
    everReady = true;
    return worker;
  };
  const pump = async () => {
    if (inflight || starting || disposed) {
      return;
    }
    const next = queue.shift();
    if (!next) {
      scheduleIdleExit();
      return;
    }
    try {
      next.beforeDispatch?.();
    } catch (error) {
      next.reject(error instanceof Error ? error : new Error(String(error)));
      pump();
      return;
    }
    let worker = active;
    if (!worker?.ready) {
      starting = true;
      startingSince = monotonicNow();
      startingReq = next;
      try {
        worker = await startWorker();
      } catch (error) {
        starting = false;
        startingSince = null;
        startingReq = null;
        const failure = error instanceof ProcessQueryError ? error : new ProcessQueryError("error", "start failed", { cause: error });
        next.reject(failure);
        if (failure.kind === "unavailable") {
          for (const queued of queue.splice(0)) {
            queued.reject(failure);
          }
        }
        if (!disposed) {
          pump();
        }
        return;
      }
      starting = false;
      startingSince = null;
      startingReq = null;
    }
    if (disposed || active !== worker) {
      next.reject(new ProcessQueryError("error", "worker replaced before dispatch"));
      if (!disposed) {
        pump();
      }
      return;
    }
    dispatchOnWorker(worker, next);
  };
  const onParentExit = () => stopActiveGracefully();
  process.once("exit", onParentExit);
  return {
    request: (buildFrame, timeoutMs, reqOptions) => new Promise((resolve, reject) => {
      if (disposed) {
        reject(new ProcessQueryError("error", "process-query lane disposed"));
        return;
      }
      const reqId = nextReqId++;
      try {
        queue.push({
          reqId,
          frame: buildFrame(reqId),
          timeoutMs,
          beforeDispatch: reqOptions?.beforeDispatch,
          onStall: reqOptions?.onStall,
          resolve,
          reject
        });
      } catch (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
        return;
      }
      pump();
    }),
    abandonedCount: () => abandonedWorkers.size,
    isWarmingUp: () => starting && !everReady,
    startingSince: () => startingSince,
    dispose: () => {
      disposed = true;
      process.off("exit", onParentExit);
      clearTimers();
      const worker = active;
      active = null;
      generation += 1;
      if (worker) {
        destroyHelperChild(worker.child, inflight !== null);
      }
      const err = new ProcessQueryError("error", "process-query lane disposed");
      const current = inflight;
      inflight = null;
      current?.reject(err);
      const pendingStart = startingReq;
      startingReq = null;
      pendingStart?.reject(err);
      while (queue.length > 0) {
        queue.shift()?.reject(err);
      }
    }
  };
}

var TABLE_WATCHDOG_MS = 2000;
var PATH_WATCHDOG_MS = 1000;
var SCAN_QUARANTINE_MS = 30000;
var PATH_PID_QUARANTINE_MS = 60000;
var MAX_ABANDONED_TABLE_WORKERS = 2;
var MAX_ABANDONED_PATH_WORKERS = 2;
function createProcessQueryClient(options = {}) {
  const tableWatchdogMs = options.tableWatchdogMs ?? TABLE_WATCHDOG_MS;
  const pathWatchdogMs = options.pathWatchdogMs ?? PATH_WATCHDOG_MS;
  const maxAbandonedTable = options.maxAbandonedTable ?? MAX_ABANDONED_TABLE_WORKERS;
  const resolveBinaryPath = options.resolveBinaryPath ?? resolveProcessQueryBinaryPath;
  const tableLane = createProcessQueryWorkerLane({
    name: "table",
    resolveBinaryPath,
    maxAbandoned: maxAbandonedTable,
    helloTimeoutMs: options.helloTimeoutMs,
    idleExitMs: options.idleExitMs
  });
  const pathLane = createProcessQueryWorkerLane({
    name: "path",
    resolveBinaryPath,
    maxAbandoned: options.maxAbandonedPath ?? MAX_ABANDONED_PATH_WORKERS,
    helloTimeoutMs: options.helloTimeoutMs,
    idleExitMs: options.idleExitMs
  });
  let scanQuarantinedUntil = Number.NEGATIVE_INFINITY;
  const quarantinedPathPids = new Map;
  const isScanQuery = (query) => query.pids === undefined;
  const assertScanAllowed = () => {
    if (monotonicNow() < scanQuarantinedUntil) {
      throw new ProcessQueryError("stalled", "process-query table scan quarantined after stall");
    }
    if (maxAbandonedTable > 1 && tableLane.abandonedCount() >= maxAbandonedTable - 1) {
      throw new ProcessQueryError("stalled", "process-query table scan paused to reserve remaining slot for per-PID reads", { atOrphanCap: true });
    }
  };
  const assertPathAllowed = (pid) => {
    const until = quarantinedPathPids.get(pid);
    if (until !== undefined) {
      if (monotonicNow() < until) {
        throw new ProcessQueryError("stalled", `process-query path read quarantined for pid ${pid}`);
      }
      quarantinedPathPids.delete(pid);
    }
  };
  const quarantinePathPid = (pid) => {
    quarantinedPathPids.set(pid, monotonicNow() + PATH_PID_QUARANTINE_MS);
    if (quarantinedPathPids.size > 256) {
      const oldest = quarantinedPathPids.keys().next().value;
      if (oldest !== undefined) {
        quarantinedPathPids.delete(oldest);
      }
    }
  };
  const hasQuarantinedPathPid = () => {
    const now = monotonicNow();
    for (const [pid, until] of quarantinedPathPids) {
      if (now < until) {
        return true;
      }
      quarantinedPathPids.delete(pid);
    }
    return false;
  };
  const readProcessTable = async (query) => {
    const scan = isScanQuery(query);
    if (scan) {
      assertScanAllowed();
    }
    const response = await tableLane.request((reqId) => encodeReadTableRequest(reqId, query), tableWatchdogMs, scan ? {
      beforeDispatch: assertScanAllowed,
      onStall: () => {
        scanQuarantinedUntil = monotonicNow() + SCAN_QUARANTINE_MS;
      }
    } : undefined);
    if (response.status === STATUS_NOT_FOUND) {
      return null;
    }
    if (response.status !== STATUS_OK) {
      throw new ProcessQueryError("error", "orca: process table sysctl failed");
    }
    return decodeTableBody(response.body);
  };
  const readPath = async (op, pid) => {
    assertPathAllowed(pid);
    const response = await pathLane.request((reqId) => encodeReadPathRequest(reqId, op, pid), pathWatchdogMs, {
      beforeDispatch: () => assertPathAllowed(pid),
      onStall: () => quarantinePathPid(pid)
    });
    if (response.status === STATUS_NOT_FOUND) {
      return null;
    }
    if (response.status !== STATUS_OK) {
      throw new ProcessQueryError("error", "orca: process path lookup failed");
    }
    return decodePathBody(response.body);
  };
  const isTableStalled = () => monotonicNow() < scanQuarantinedUntil || tableLane.abandonedCount() > 0;
  const isPathStalled = () => pathLane.abandonedCount() > 0 || hasQuarantinedPathPid();
  return {
    isOutOfProcessHelper: true,
    isTableStalled,
    isPathStalled,
    tableStartingSince: tableLane.startingSince,
    pathStartingSince: pathLane.startingSince,
    isTableWarmingUp: () => tableLane.isWarmingUp() && !isTableStalled(),
    isPathWarmingUp: () => pathLane.isWarmingUp() && !isPathStalled(),
    readProcessTable,
    readProcessCwd: (pid) => readPath(OP_READ_CWD, pid),
    readProcessPath: (pid) => readPath(OP_READ_PATH, pid),
    abandonedCounts: () => ({
      table: tableLane.abandonedCount(),
      path: pathLane.abandonedCount()
    }),
    dispose: () => {
      tableLane.dispose();
      pathLane.dispose();
      quarantinedPathPids.clear();
    }
  };
}

var START_PATIENCE_MS = 1000;
var RETRY_BROKEN_HELPER_MS = 5 * 60000;
var FAILURES_BEFORE_GIVING_UP = 3;
function createHelperBackedReader(client, loadBuiltIn) {
  let broken = false;
  let retryAt = 0;
  let lastReported = "";
  const failures = { table: 0, path: 0 };
  const report = (line) => {
    if (line !== lastReported) {
      lastReported = line;
      console.warn(`[process-table] ${line}`);
    }
  };
  const mountStalled = () => client.isTableStalled?.() || client.isPathStalled?.() || false;
  const giveUp = (error) => {
    broken = true;
    retryAt = monotonicNow() + RETRY_BROKEN_HELPER_MS;
    report(`using ${loadBuiltIn() ? "the built-in reader" : "ps"}: ${error.message}`);
  };
  const observed = async (lane, pending) => {
    try {
      const value = await pending;
      failures[lane] = 0;
      if (!broken) {
        report("using orca-process-query");
      }
      return value;
    } catch (error) {
      if (error instanceof ProcessQueryError && !isProcessQueryStalledError(error) && !broken) {
        failures[lane] += 1;
        if (isProcessQueryUnavailableError(error) || failures[lane] >= FAILURES_BEFORE_GIVING_UP) {
          giveUp(error);
        }
      }
      throw error;
    }
  };
  const retryWhenDue = () => {
    if (monotonicNow() < retryAt) {
      return;
    }
    retryAt = monotonicNow() + RETRY_BROKEN_HELPER_MS;
    client.readProcessTable({ command: false, pids: [process.pid] }).then(() => {
      broken = false;
      failures.table = 0;
      failures.path = 0;
      report("using orca-process-query");
    }, () => {});
  };
  const read = async (lane, startingSince, viaHelper, viaBuiltIn) => {
    const builtIn = () => {
      const reader = loadBuiltIn();
      return reader ? viaBuiltIn(reader) : undefined;
    };
    if (broken) {
      retryWhenDue();
      const instead = builtIn();
      if (instead) {
        return instead;
      }
      throw new Error("orca-process-query unavailable");
    }
    const pending = observed(lane, viaHelper());
    try {
      const since = startingSince();
      if (since !== null) {
        const early = await beforeDeadline(pending, since + START_PATIENCE_MS);
        if (early !== DEADLINE_PASSED) {
          return early;
        }
        const instead = startingSince() !== null && !mountStalled() ? builtIn() : undefined;
        if (instead) {
          return await instead;
        }
      }
      return await pending;
    } catch (error) {
      const instead = error instanceof ProcessQueryError && !isProcessQueryStalledError(error) && !mountStalled() ? builtIn() : undefined;
      if (instead) {
        return instead;
      }
      throw error;
    }
  };
  return {
    get isOutOfProcessHelper() {
      return !broken;
    },
    isTableStalled: () => !broken && (client.isTableStalled?.() ?? false),
    isPathStalled: () => !broken && (client.isPathStalled?.() ?? false),
    isTableWarmingUp: () => !broken && (client.isTableWarmingUp?.() ?? false),
    isPathWarmingUp: () => !broken && (client.isPathWarmingUp?.() ?? false),
    readProcessTable: (query) => read("table", client.tableStartingSince, () => client.readProcessTable(query), (reader) => reader.readProcessTable(query)),
    readProcessCwd: (pid) => read("path", client.pathStartingSince, () => client.readProcessCwd(pid), (reader) => reader.readProcessCwd?.(pid)),
    readProcessPath: (pid) => read("path", client.pathStartingSince, () => client.readProcessPath(pid), (reader) => reader.readProcessPath?.(pid))
  };
}

var __filename = "/home/neil/projects/orca/.claude/worktrees/review-trim-chatfix/src/shared/process-observation/darwin/libproc-addon.ts";
var cachedAddon;
var cachedLegacyAddon;
function parseReaderMode() {
  const raw = process.env.ORCA_LIBPROC_READER?.trim().toLowerCase();
  if (raw === "off") {
    return "off";
  }
  if (raw === "addon") {
    return "addon";
  }
  return "helper";
}
function hasAsyncPathReads(addon) {
  return typeof addon.readProcessCwd === "function" && typeof addon.readProcessPath === "function";
}
function isLibprocAddon(native) {
  return typeof native === "object" && native !== null && "readProcessTable" in native && typeof native.readProcessTable === "function";
}
function loadLegacyPtyAddon() {
  if (typeof __ORCA_BUN_AOT__ === "boolean" && __ORCA_BUN_AOT__ || isBunStandaloneRuntime()) {
    return null;
  }
  if (cachedLegacyAddon !== undefined) {
    return cachedLegacyAddon;
  }
  try {
    const requireFromHere = installSiblingRequire(__filename);
    const utils = requireFromHere("node-pty/lib/utils");
    const native = typeof utils === "object" && utils !== null && "loadNativeModule" in utils && typeof utils.loadNativeModule === "function" ? utils.loadNativeModule("pty")?.module : null;
    cachedLegacyAddon = isLibprocAddon(native) ? native : null;
    if (cachedLegacyAddon && !hasAsyncPathReads(cachedLegacyAddon)) {
      console.warn("[process-table] node-pty lacks the async cwd/path reader; using lsof for those");
    }
  } catch {
    cachedLegacyAddon = null;
  }
  return cachedLegacyAddon;
}
function loadLibprocAddon() {
  if (process.platform !== "darwin" || process.env.VITEST === "true") {
    return null;
  }
  const mode = parseReaderMode();
  if (mode === "off") {
    return null;
  }
  if (cachedAddon !== undefined) {
    return cachedAddon;
  }
  if (mode === "addon") {
    cachedAddon = loadLegacyPtyAddon();
    if (cachedAddon === null) {
      console.warn("[process-table] node-pty lacks the libproc reader; falling back to ps and lsof");
    }
    return cachedAddon;
  }
  cachedAddon = createHelperBackedReader(createProcessQueryClient(), loadLegacyPtyAddon);
  return cachedAddon;
}

var sharedReads = new Map;
var nextSequence = 0;
var outstandingReads = 0;
var MAX_OUTSTANDING_READS = 8;
var slotWaiters = new Set;
var STALLED_POOL_COOL_DOWN_MS = 30000;
var unhealthyUntil = Number.NEGATIVE_INFINITY;
var poolStalled = false;
var REJECTION_BACKOFF_MS = 1000;
var consecutiveRejections = 0;
function noteSettled(ok, helperStalled = false) {
  if (ok) {
    consecutiveRejections = 0;
    return;
  }
  if (helperStalled) {
    return;
  }
  const backoff = Math.min(STALLED_POOL_COOL_DOWN_MS, REJECTION_BACKOFF_MS * 2 ** Math.min(consecutiveRejections, 15));
  consecutiveRejections += 1;
  unhealthyUntil = Math.max(unhealthyUntil, monotonicNow() + backoff);
}
function hasNativeReadSlot() {
  return outstandingReads < MAX_OUTSTANDING_READS;
}
function isNativeReaderHealthy() {
  return monotonicNow() >= unhealthyUntil;
}
function registerNativeRequest() {
  return nextSequence;
}
function submitRead(addon, query, key) {
  const submission = { submitted: false };
  const pending = new Promise((resolve, reject) => {
    queueMicrotask(() => {
      submission.submitted = true;
      try {
        addon.readProcessTable(query).then(resolve, reject);
      } catch (error) {
        reject(error);
      }
    });
  });
  const read = {
    sequence: nextSequence++,
    get submitted() {
      return submission.submitted;
    },
    wait: createSettleNotifier(pending)
  };
  outstandingReads += 1;
  sharedReads.set(key, read);
  const release = () => {
    outstandingReads -= 1;
    poolStalled = false;
    if (sharedReads.get(key) === read) {
      sharedReads.delete(key);
    }
    for (const waiter of slotWaiters) {
      waiter();
    }
    slotWaiters.clear();
  };
  pending.then(() => {
    noteSettled(true);
    release();
  }, (error) => {
    noteSettled(false, isProcessQueryStalledError(error));
    release();
  });
  return read;
}
function waitForSlot(deadline) {
  return new Promise((resolve) => {
    const waiter = () => {
      clearTimeout(timer);
      resolve(true);
    };
    slotWaiters.add(waiter);
    const timer = setTimeout(() => {
      slotWaiters.delete(waiter);
      resolve(false);
    }, Math.max(0, deadline - monotonicNow()));
  });
}
async function readFreshNativeTable(addon, query, registeredSequence, deadline) {
  const key = JSON.stringify(query);
  for (;; ) {
    const shared = sharedReads.get(key);
    let read;
    if (shared && (!shared.submitted || shared.sequence >= registeredSequence)) {
      read = shared;
    } else if (hasNativeReadSlot()) {
      read = submitRead(addon, query, key);
    } else if (poolStalled) {
      if (addon.isOutOfProcessHelper) {
        return "helper-stalled";
      }
      unhealthyUntil = monotonicNow() + STALLED_POOL_COOL_DOWN_MS;
      return "stalled";
    } else {
      if (!await waitForSlot(deadline)) {
        if (outstandingReads >= MAX_OUTSTANDING_READS) {
          if (addon.isOutOfProcessHelper) {
            return "helper-stalled";
          }
          poolStalled = true;
          unhealthyUntil = monotonicNow() + STALLED_POOL_COOL_DOWN_MS;
          console.warn("[process-table] libuv pool stalled; using ps for 30s");
          return "stalled";
        }
        return DEADLINE_PASSED;
      }
      continue;
    }
    const settled = await read.wait(deadline);
    if (settled === DEADLINE_PASSED) {
      return DEADLINE_PASSED;
    }
    if (!settled.ok) {
      if (isProcessQueryStalledError(settled.error)) {
        return "helper-stalled";
      }
      throw settled.error;
    }
    return settled.value;
  }
}

var SIDL = 1;
var SSTOP = 4;
var SZOMB = 5;
var P_CONTROLT = 2;
var P_PPWAIT = 16;
var P_SYSTEM = 512;
var P_TRACED = 2048;
var P_WEXIT = 8192;
var NODEV = -1;
function formatLibprocStat(row) {
  const state = row.status === SZOMB ? "Z" : row.status === SSTOP ? "T" : row.status === SIDL ? "R" : "S";
  const nice = row.nice ?? 0;
  return state + (nice < 0 ? "<" : nice > 0 ? "N" : "") + (row.flags & P_TRACED ? "X" : "") + (row.flags & P_WEXIT && row.status !== SZOMB ? "E" : "") + (row.flags & P_PPWAIT ? "V" : "") + (row.flags & P_SYSTEM ? "L" : "") + (row.sessionLeader ? "s" : "") + (row.flags & P_CONTROLT && row.pgid === row.tpgid ? "+" : "");
}
function formatDarwinDevice(tdev) {
  return tdev === NODEV ? null : `${tdev >>> 24 & 255}/${tdev & 16777215}`;
}
var WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function formatLstart(startSec, utc) {
  const date = new Date(startSec * 1000);
  const [weekday, month, day, hours, minutes, seconds, year] = utc ? [
    date.getUTCDay(),
    date.getUTCMonth(),
    date.getUTCDate(),
    date.getUTCHours(),
    date.getUTCMinutes(),
    date.getUTCSeconds(),
    date.getUTCFullYear()
  ] : [
    date.getDay(),
    date.getMonth(),
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
    date.getFullYear()
  ];
  const two = (value) => String(value).padStart(2, "0");
  return `${WEEKDAYS[weekday]} ${MONTHS[month]} ${String(day).padStart(2, " ")} ${two(hours)}:${two(minutes)}:${two(seconds)} ${year}`;
}
var COLUMN_ALIASES = {
  pid: "pid",
  ppid: "ppid",
  pgid: "pgid",
  tpgid: "tpgid",
  stat: "stat",
  state: "stat",
  tdev: "tdev",
  tty: "tty",
  lstart: "lstart",
  command: "command",
  args: "command"
};
function parsePsQuery(args) {
  const columns = [];
  let all = false;
  let pids = null;
  let tty = null;
  for (let index = 0;index < args.length; index += 1) {
    const arg = args[index];
    const value = () => args[++index];
    if (arg === "-axo" || arg === "-o") {
      all ||= arg === "-axo";
      const spec = value();
      if (spec === undefined) {
        return null;
      }
      for (const field of spec.split(",")) {
        const match = /^([a-z]+)=$/.exec(field);
        const column = match ? COLUMN_ALIASES[match[1]] : undefined;
        if (!column) {
          return null;
        }
        columns.push(column);
      }
    } else if (arg === "-ax" || arg === "-A") {
      all = true;
    } else if (arg === "-ww") {
      continue;
    } else if (arg === "-p") {
      const list = value()?.split(",").map(Number);
      if (!list || list.some((pid) => !Number.isSafeInteger(pid) || pid <= 0 || pid > 2147483647)) {
        return null;
      }
      pids = [...new Set([...pids ?? [], ...list])];
    } else if (arg === "-t") {
      const name = value();
      if (!name || tty !== null || /[\s,]/.test(name)) {
        return null;
      }
      tty = name;
    } else {
      return null;
    }
  }
  const selections = Number(all) + Number(pids !== null) + Number(tty !== null);
  return columns.length > 0 && selections === 1 ? { columns, pids, tty } : null;
}
function compareLikePs(a, b) {
  return a.tdev - b.tdev | 0 || a.pid - b.pid;
}

var import_process_host3 = __toESM(require_run_process());
var TIMED_OUT = {
  code: null,
  signal: "SIGTERM",
  stdout: "",
  stderr: "",
  timedOut: true,
  outputTruncated: false
};
var FLIGHT_LIMIT = 64;
var MAX_LIVE_FALLBACK_PS = 4;
var nextSequence2 = 0;
var liveFallbackPs = 0;
function registerPsFallbackRequest() {
  return nextSequence2;
}
function flightKey(spec) {
  const shape = ["LC_ALL", "LC_CTYPE", "LC_TIME", "LANG", "TZ", "COLUMNS"].map((name) => spec.env[name] ?? null);
  return JSON.stringify([spec.args, shape, spec.maxOutputBytes ?? null]);
}
function createPsForkBudget(burst, refillMs) {
  const flights = new Map;
  const queues = [new Map, new Map];
  const queued = () => queues[0].size + queues[1].size;
  let tokens = burst;
  let refilledAtMs = Number.NEGATIVE_INFINITY;
  let grantTimer;
  const refill = (now) => {
    tokens = Math.min(burst, tokens + Math.max(0, now - refilledAtMs) / refillMs);
    refilledAtMs = now;
  };
  const submit = (key, spec, timeoutMs) => {
    const submission = { submitted: false };
    const pending = new Promise((resolve, reject) => {
      queueMicrotask(() => {
        submission.submitted = true;
        if (liveFallbackPs >= MAX_LIVE_FALLBACK_PS) {
          resolve(TIMED_OUT);
          return;
        }
        liveFallbackPs += 1;
        let released = false;
        const releaseSlot = () => {
          if (!released) {
            released = true;
            liveFallbackPs -= 1;
          }
        };
        const spawnedAtMs = monotonicNow();
        import_process_host3.runProcess({
          program: "/bin/ps",
          args: [...spec.args],
          env: spec.env,
          timeoutMs,
          onChildTerminated: releaseSlot,
          ...spec.maxOutputBytes === undefined ? {} : { maxOutputBytes: spec.maxOutputBytes }
        }).then((result) => {
          if (!result.timedOut) {
            releaseSlot();
          }
          resolve({ ...result, spawnedAtMs });
        }, (error) => {
          releaseSlot();
          reject(error);
        });
      });
    });
    flights.delete(key);
    for (const oldest of flights.keys()) {
      if (flights.size < FLIGHT_LIMIT) {
        break;
      }
      flights.delete(oldest);
    }
    flights.set(key, {
      sequence: nextSequence2++,
      get submitted() {
        return submission.submitted;
      },
      wait: createSettleNotifier(pending)
    });
  };
  const grant = () => {
    grantTimer = undefined;
    const now = monotonicNow();
    refill(now);
    for (const queue of queues) {
      for (const [key, entry] of queue) {
        if (tokens < 1) {
          break;
        }
        queue.delete(key);
        const latest = Math.max(...entry.waiters.values());
        if (entry.waiters.size === 0 || latest <= now) {
          continue;
        }
        tokens -= 1;
        submit(key, entry.spec, Math.floor(latest - now));
        for (const wake of entry.waiters.keys()) {
          wake();
        }
      }
    }
    if (queued() > 0) {
      grantTimer = setTimeout(grant, Math.ceil((1 - tokens) * refillMs));
    }
  };
  const run = async (spec, registeredSequence, deadline, background) => {
    const key = flightKey(spec);
    const ahead = () => background ? queued() : queues[0].size;
    for (;; ) {
      const flight = flights.get(key);
      if (flight && (!flight.submitted || flight.sequence >= registeredSequence)) {
        const settled = await flight.wait(deadline);
        if (settled === DEADLINE_PASSED) {
          return TIMED_OUT;
        }
        if (!settled.ok) {
          throw settled.error;
        }
        return settled.value;
      }
      const now = monotonicNow();
      if (deadline <= now) {
        return TIMED_OUT;
      }
      refill(now);
      if (ahead() === 0 && tokens >= 1) {
        tokens -= 1;
        submit(key, spec, Math.floor(deadline - now));
        continue;
      }
      const served = await new Promise((resolve) => {
        const [interactive, polls] = queues;
        const entry = interactive.get(key) ?? polls.get(key) ?? { spec, waiters: new Map };
        if (!background) {
          polls.delete(key);
          interactive.set(key, entry);
        } else if (!interactive.has(key)) {
          polls.set(key, entry);
        }
        const timer = setTimeout(() => {
          entry.waiters.delete(wake);
          resolve(false);
        }, Math.max(0, deadline - now));
        const wake = () => {
          clearTimeout(timer);
          resolve(true);
        };
        entry.waiters.set(wake, deadline);
        grantTimer ??= setTimeout(grant, Math.ceil((1 - tokens) * refillMs));
      });
      if (!served) {
        return TIMED_OUT;
      }
    }
  };
  return {
    run,
    reset: () => {
      clearTimeout(grantTimer);
      grantTimer = undefined;
      flights.clear();
      queues.forEach((queue) => queue.clear());
      tokens = burst;
      refilledAtMs = Number.NEGATIVE_INFINITY;
    }
  };
}
var fallbackBudget = createPsForkBudget(4, 1000);
var argvRecoveryBudget = createPsForkBudget(2, 2000);
function runPsFallback(args, options, registeredSequence, deadline, background = false) {
  return fallbackBudget.run({ args, ...options }, registeredSequence, deadline, background).then(({ spawnedAtMs: _spawnedAtMs, ...result }) => result);
}
function runArgvRecoveryPs(args, options, deadline, background) {
  return argvRecoveryBudget.run({ args, ...options }, registerPsFallbackRequest(), deadline, background);
}

var MAX_ANCESTOR_DEPTH = 64;
function isOwnProcess(row) {
  const ownUid = process.geteuid?.();
  return row.uid !== undefined && ownUid !== undefined ? row.uid === ownUid : !row.commandIncomplete;
}
function descendsFromUsersTerminal(row, byPid) {
  let top = row;
  for (let depth = 0;depth < MAX_ANCESTOR_DEPTH; depth += 1) {
    const parent = top.pid === top.ppid ? undefined : byPid.get(top.ppid);
    if (!parent) {
      return false;
    }
    if (isOwnProcess(parent)) {
      return parent.tdev !== NODEV && parent.tdev === top.tdev;
    }
    top = parent;
  }
  return false;
}
function needsRecovery(row, selection, byPid) {
  return row.commandIncomplete === true && row.status !== SZOMB && row.status !== SIDL && (row.flags & P_WEXIT) === 0 && !isOwnProcess(row) && (selection === "pids" || selection === "tty" && row.pgid === row.tpgid || descendsFromUsersTerminal(row, byPid));
}
var recovered = new Map;
var recovering = new Map;
var RECOVERED_LIMIT = 512;
var RECOVERED_TTL_MS = 1500;
var UNRECOVERED_TTL_MS = 5000;
function commandKey(ctype, row) {
  return [ctype, row.pid, row.startSec, row.startUsec ?? "", row.comm].join("\x00");
}
function remember(key, entry) {
  if ((recovered.get(key)?.readAtMs ?? Number.NEGATIVE_INFINITY) > entry.readAtMs) {
    return;
  }
  recovered.delete(key);
  for (const oldest of recovered.keys()) {
    if (recovered.size < RECOVERED_LIMIT) {
      break;
    }
    recovered.delete(oldest);
  }
  recovered.set(key, entry);
}
async function readCommands(pids, env, deadline, background) {
  const requestedAtMs = monotonicNow();
  try {
    const result = await runArgvRecoveryPs(["-ww", "-o", "pid=,command=", "-p", pids.join(",")], { env, maxOutputBytes: 1024 * 1024 }, deadline, background);
    if (result.timedOut || result.outputTruncated || result.code !== 0 && result.code !== 1) {
      return null;
    }
    const commands = new Map;
    for (const line of result.stdout.split(`
`)) {
      const match = /^\s*(\d+) (.*)$/.exec(line);
      if (match) {
        commands.set(Number(match[1]), match[2]);
      }
    }
    return { commands, readAtMs: result.spawnedAtMs ?? requestedAtMs };
  } catch {
    return null;
  }
}
async function completeCommands(rows, selection, ctype, env, deadline, background, notBeforeMs = Number.NEGATIVE_INFINITY) {
  const byPid = new Map(rows.map((row) => [row.pid, row]));
  const now = monotonicNow();
  const pending = [];
  const missing = [];
  for (const row of rows) {
    if (!needsRecovery(row, selection, byPid)) {
      continue;
    }
    const key = commandKey(ctype, row);
    const known = recovered.get(key);
    if (known && known.command === undefined && now - known.settledAtMs < UNRECOVERED_TTL_MS) {
      continue;
    }
    if (known?.command !== undefined && known.readAtMs >= notBeforeMs && now - known.readAtMs < RECOVERED_TTL_MS) {
      row.command = known.command;
      row.commandReadAtMs = known.readAtMs;
      continue;
    }
    const inFlight = recovering.get(key);
    if (inFlight && inFlight.startedAtMs >= notBeforeMs && now - inFlight.startedAtMs < RECOVERED_TTL_MS) {
      pending.push({ row, answer: inFlight.answer });
    } else {
      missing.push({ row, key });
    }
  }
  if (deadline <= monotonicNow()) {
    return;
  }
  if (missing.length > 0) {
    const startedAtMs = monotonicNow();
    const read = readCommands(missing.map(({ row }) => row.pid), env, deadline, background);
    for (const { row, key } of missing) {
      const recovery = {
        startedAtMs,
        answer: read.then((result) => result ? { command: result.commands.get(row.pid), readAtMs: result.readAtMs } : null)
      };
      recovering.set(key, recovery);
      recovery.answer.then((answer) => {
        if (answer) {
          remember(key, { ...answer, settledAtMs: monotonicNow() });
        }
        if (recovering.get(key) === recovery) {
          recovering.delete(key);
        }
      });
      pending.push({ row, answer: recovery.answer });
    }
  }
  if (pending.length === 0) {
    return;
  }
  const answers = await beforeDeadline(Promise.all(pending.map(({ answer }) => answer)), deadline);
  if (answers === DEADLINE_PASSED) {
    return;
  }
  pending.forEach(({ row }, index) => {
    const answer = answers[index];
    if (answer?.command !== undefined) {
      row.command = answer.command;
      row.commandReadAtMs = answer.readAtMs;
    }
  });
}

var TIMED_OUT2 = {
  code: null,
  signal: "SIGTERM",
  stdout: "",
  stderr: "",
  timedOut: true,
  outputTruncated: false
};
function localeCategory(env, category) {
  return env.LC_ALL || env[category] || env.LANG || "C";
}
function lstartZoneIsUtc(env) {
  const zone = env.TZ;
  if (zone === undefined || zone === process.env.TZ) {
    return false;
  }
  return /^(?:UTC|GMT)0?$/.test(zone) ? true : null;
}
async function nameTerminals(devices, deadline) {
  for (;; ) {
    const controller = new AbortController;
    const naming = claimDarwinTerminalNaming(() => nameDarwinTerminalDevices(devices, undefined, controller.signal));
    if (naming) {
      const named = await beforeDeadline(naming, deadline);
      if (named === DEADLINE_PASSED) {
        controller.abort();
      }
      return named;
    }
    const waited = await waitForDarwinTerminalNaming(deadline);
    if (waited !== "drained") {
      return waited;
    }
  }
}
function inProcessSliceMs(timeoutMs) {
  return Math.min(150, Math.floor(timeoutMs / 4));
}
function inProcessDeadlineAllowanceMs(timeoutMs) {
  return loadLibprocAddon() && isNativeReaderHealthy() ? inProcessSliceMs(timeoutMs) : 0;
}
async function runPsInProcess(args, options) {
  const addon = loadLibprocAddon();
  const query = addon ? parsePsQuery(args) : null;
  if (!addon || !query) {
    return null;
  }
  const registeredSequence = registerNativeRequest();
  const fallbackSequence = registerPsFallbackRequest();
  const requestedAtMs = monotonicNow();
  const deadline = requestedAtMs + options.timeoutMs;
  const env = options.env ?? process.env;
  const fallback = async () => options.callerRunsPs ? null : runPsFallback(args, { env, maxOutputBytes: options.maxOutputBytes }, fallbackSequence, monotonicNow() + options.timeoutMs, options.background);
  const utc = lstartZoneIsUtc(env);
  const needsLstart = query.columns.includes("lstart");
  if (needsLstart && (utc === null || !/^(?:C|POSIX|en_US(?:\..*)?)$/.test(localeCategory(env, "LC_TIME")))) {
    return null;
  }
  if (!isNativeReaderHealthy()) {
    return addon.isTableStalled?.() ? { ...TIMED_OUT2, stalled: true } : fallback();
  }
  const includeCommand = query.columns.includes("command");
  const ctype = localeCategory(env, "LC_CTYPE");
  const nativeQuery = {
    command: includeCommand,
    ...query.pids ? { pids: query.pids } : {},
    ...query.tty !== null ? { tty: query.tty } : {},
    ...includeCommand ? { ctype } : {}
  };
  let rows;
  let ttyNames = new Map;
  try {
    const read = await readFreshNativeTable(addon, nativeQuery, registeredSequence, deadline);
    if (read === "helper-stalled" || read === DEADLINE_PASSED && addon.isOutOfProcessHelper && !addon.isTableWarmingUp?.()) {
      return { ...TIMED_OUT2, stalled: true };
    }
    if (read === DEADLINE_PASSED) {
      return TIMED_OUT2;
    }
    if (read === "stalled") {
      return fallback();
    }
    rows = read?.map((row) => ({ ...row })) ?? null;
    if (rows && query.columns.includes("tty")) {
      const devices = new Set(rows.map((row) => formatDarwinDevice(row.tdev)).filter((device) => device !== null));
      if (devices.size > 0) {
        const named = await nameTerminals(devices, deadline);
        if (named === "stalled") {
          return fallback();
        }
        if (named === DEADLINE_PASSED) {
          return TIMED_OUT2;
        }
        ttyNames = named;
      }
    }
    if (rows && includeCommand) {
      await completeCommands(rows, query.pids !== null ? "pids" : query.tty !== null ? "tty" : "all", ctype, env, deadline, options.background === true, options.freshArgv === true ? requestedAtMs : Number.NEGATIVE_INFINITY);
    }
  } catch {
    return addon.isTableStalled?.() ? { ...TIMED_OUT2, stalled: true } : fallback();
  }
  if (monotonicNow() > deadline) {
    return TIMED_OUT2;
  }
  const argvReadAt = Math.min(...(rows ?? []).map((row) => row.commandReadAtMs ?? Infinity));
  if (argvReadAt < requestedAtMs) {
    options.onArgvReadAt?.(argvReadAt);
  }
  if (rows === null) {
    return { ...TIMED_OUT2, code: 1, signal: null, timedOut: false };
  }
  const ttyOf = (row) => ttyNames.get(formatDarwinDevice(row.tdev) ?? "") ?? "??";
  const selected = rows.sort(compareLikePs);
  options.onNativeRows?.(selected);
  const lines = selected.map((row) => query.columns.map((column) => {
    switch (column) {
      case "stat":
        return formatLibprocStat(row);
      case "tdev":
        return formatDarwinDevice(row.tdev) ?? "??";
      case "tty":
        return ttyOf(row);
      case "lstart":
        return formatLstart(row.startSec, utc === true);
      case "command":
        return row.command ?? `(${row.comm})`;
      case "pid":
      case "ppid":
      case "pgid":
      case "tpgid":
        return String(row[column]);
    }
  }).join(" "));
  let stdout = lines.length > 0 ? `${lines.join(`
`)}
` : "";
  const maxBytes = options.maxOutputBytes;
  const outputTruncated = maxBytes !== undefined && Buffer.byteLength(stdout, "utf8") > maxBytes;
  if (outputTruncated) {
    stdout = Buffer.from(stdout, "utf8").subarray(0, maxBytes).toString("utf8");
  }
  return {
    code: query.pids === null && query.tty === null ? 0 : selected.length > 0 ? 0 : 1,
    signal: null,
    stdout,
    stderr: "",
    timedOut: false,
    outputTruncated
  };
}

function parseProcessTable(psOutput, options = {}) {
  const rows = [];
  for (const line of psOutput.split(`
`)) {
    if (!line.trim()) {
      continue;
    }
    const match = line.match(options.stat ? /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(-?\d+)\s+(\S+)\s+(\D.*?)\s*$/ : /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(?:(-?\d+)\s+)?(\D.*?)\s*$/);
    if (!match || options.stat && (!/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\s/.test(match[6]) || !Number.isFinite(Date.parse(match[6])))) {
      if (options.stat) {
        throw new Error("Descendant process table is unreadable");
      }
      continue;
    }
    rows.push({
      pid: Number(match[1]),
      ppid: Number(match[2]),
      pgid: Number(match[3]),
      ...match[4] === undefined ? {} : { tpgid: Number(match[4]) },
      ...options.stat && match[5].startsWith("Z") ? { zombie: true } : {},
      startedAt: match[options.stat ? 6 : 5]
    });
  }
  return rows;
}

var DESCENDANT_SNAPSHOT_TIMEOUT_MS = 1000;
var PS_MAX_BUFFER_BYTES2 = 32 * 1024 * 1024;
var DESCENDANT_PS_ARGS = ["-axo", "pid=,ppid=,pgid=,tpgid=,stat=,lstart="];
var readFreshProcessTable = Object.assign(readFreshProcessTableOnce, {
  deadlineAllowanceMs: inProcessDeadlineAllowanceMs
});
async function readFreshProcessTableOnce(timeoutMs = DESCENDANT_SNAPSHOT_TIMEOUT_MS) {
  const capturedAtMs = Date.now();
  const env = { ...process.env, LANG: "C", LC_ALL: "C" };
  const inProcess = await runPsInProcess(DESCENDANT_PS_ARGS, {
    env,
    timeoutMs: inProcessSliceMs(timeoutMs),
    callerRunsPs: true
  });
  if (inProcess?.stalled) {
    throw new Error("Process table helper stalled");
  }
  if (inProcess && !inProcess.timedOut) {
    return { rows: parseProcessTable(inProcess.stdout, { stat: true }), capturedAtMs };
  }
  const options = { maxBuffer: PS_MAX_BUFFER_BYTES2, timeout: timeoutMs, env };
  return new Promise((resolve, reject) => {
    execFile("ps", DESCENDANT_PS_ARGS, { ...options, killSignal: "SIGKILL" }, (error, stdout) => {
      try {
        if (error) {
          throw error;
        }
        resolve({ rows: parseProcessTable(stdout, { stat: true }), capturedAtMs });
      } catch (failure) {
        reject(failure);
      }
    });
  });
}

function createProcessTableSnapshotReader2(readFresh) {
  let queued = null;
  const read = (timeoutMs) => {
    if (queued && !queued.started) {
      return queued.promise;
    }
    const entry = {
      promise: Promise.resolve(undefined),
      started: false
    };
    entry.promise = Promise.resolve().then(() => {
      entry.started = true;
      return readFresh(timeoutMs);
    });
    queued = entry;
    const clearQueued = () => {
      if (queued === entry) {
        queued = null;
      }
    };
    entry.promise.then(clearQueued, clearQueued);
    return entry.promise;
  };
  read.deadlineAllowanceMs = readFresh.deadlineAllowanceMs;
  return read;
}
var readProcessTable = createProcessTableSnapshotReader2(readFreshProcessTable);

var import_process_host5 = __toESM(require_run_process());

var import_process_host4 = __toESM(require_run_process());

function providerGroupAbsent(pgid) {
  try {
    process.kill(-pgid, 0);
    return false;
  } catch (error) {
    return isNoProcess(error);
  }
}
function isNoProcess(error) {
  return error instanceof Error && "code" in error && error.code === "ESRCH";
}

function supervisedPosixGroupAbsent(managed) {
  if (process.platform === "win32" || !managed.supervised) {
    return false;
  }
  const pgid = managed.child.writerPid;
  return typeof pgid === "number" && Number.isSafeInteger(pgid) && pgid >= 2 && providerGroupAbsent(pgid);
}
class ProviderRelayCloseState {
  closingCount = 0;
  liveClosingCount = 0;
  treeUnproven = false;
  groupClosed = false;
  treeUnobservable = false;
  closeWaiters = null;
  endOwnedTree = () => false;
  get closing() {
    return this.closingCount > 0;
  }
  get treeCloseUnproven() {
    return this.treeUnproven || this.closingCount > 0;
  }
  get listed() {
    const retryable = this.closingCount > 0 || this.treeUnproven && !this.treeUnobservable;
    return {
      ...this.treeCloseUnproven ? { treeCloseUnproven: true } : {},
      ...retryable ? { treeCloseRetryable: true } : {}
    };
  }
  get settled() {
    return !this.treeUnproven && this.closingCount === 0;
  }
  waitForClose() {
    if (this.closingCount === 0) {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      (this.closeWaiters ??= []).push(resolve);
    });
  }
  canRemove(wasLive, result) {
    return result.root === "exited" && (this.treeProven(result) || !wasLive && !this.treeCloseUnproven);
  }
  proveTreeExited(result) {
    const proven = this.treeProven(result);
    this.treeUnproven ||= !proven;
    return proven;
  }
  treeProven({ root, tree, selfExit }) {
    return root === "exited" && (tree === "exited" || selfExit === true || this.groupClosed);
  }
  async close(wasLive, managed, tree, grace) {
    this.closingCount += 1;
    if (wasLive) {
      this.liveClosingCount += 1;
    }
    try {
      const result = await managed.close(tree, grace === "brief" ? { grace } : undefined);
      this.treeUnobservable = tree?.treeUnobservable === true;
      this.groupClosed ||= result.root === "exited" && this.treeUnobservable && (managed.child.groupVerdict === "exited" || supervisedPosixGroupAbsent(managed) || this.endOwnedTree());
      if (this.treeProven(result)) {
        this.treeUnproven = false;
      } else if (wasLive || this.treeUnproven || this.liveClosingCount > 0) {
        this.treeUnproven = true;
      }
      return result;
    } finally {
      this.closingCount -= 1;
      if (wasLive) {
        this.liveClosingCount -= 1;
      }
      if (this.closingCount === 0 && this.closeWaiters) {
        const waiters = this.closeWaiters;
        this.closeWaiters = null;
        for (const resolve of waiters) {
          resolve();
        }
      }
    }
  }
}

function isPlainRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

class ProviderRelayAnsweredRequests {
  ackedSeq;
  seqs = new Set;
  prunedAt = 0;
  constructor(ackedSeq) {
    this.ackedSeq = ackedSeq;
  }
  add = (seq) => {
    const acked = this.ackedSeq();
    for (const answered of acked > this.prunedAt ? this.seqs : []) {
      if (answered <= acked) {
        this.seqs.delete(answered);
      }
    }
    this.prunedAt = acked;
    if (seq > acked) {
      this.seqs.add(seq);
    }
  };
  replayed(record) {
    return this.seqs.size > 0 && this.seqs.has(record.seq) ? { seq: record.seq, line: "" } : record;
  }
}

var MAX_KEEP_NAMES = 8;
var MAX_KEEP_NAME_CHARS = 128;
var keepNames = (value) => Array.isArray(value) && value.length <= MAX_KEEP_NAMES && value.every((name) => typeof name === "string" && name.length > 0 && name.length <= MAX_KEEP_NAME_CHARS);
var MAX_REPLY_CHARS = 4096;
var ASKS_THE_PERSON = /permission|approv|elicit|question|confirm|plan_mode|(?:^|[/_.])ask(?:[/_.]|$)|ask_?user/i;
function readReplies(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return;
  }
  const entries = Object.entries(value);
  return keepNames(entries.map(([method]) => method)) && !entries.some(([method]) => ASKS_THE_PERSON.test(method)) && entries.every(([, reply]) => (JSON.stringify(reply)?.length ?? Infinity) <= MAX_REPLY_CHARS) ? Object.fromEntries(entries) : undefined;
}
function readProviderRelayKeepSpec(value) {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  const answers = "answers" in value ? value.answers : undefined;
  const lines = "lines" in value ? value.lines : undefined;
  const outstanding = "outstanding" in value ? value.outstanding : undefined;
  const requests = "requests" in value ? value.requests : [];
  const replies = "replies" in value ? readReplies(value.replies) : undefined;
  const note = "note" in value && typeof value.note === "string" && value.note.length <= MAX_KEEP_NAME_CHARS ? value.note : undefined;
  const perSession = "perSession" in value && value.perSession === true;
  if (!keepNames(answers) || !keepNames(lines) || !keepNames(outstanding) || !keepNames(requests)) {
    return null;
  }
  const named = [answers, lines, outstanding, requests, Object.keys(replies ?? {})];
  return named.some((names) => names.length > 0) || note !== undefined && note.length > 0 ? {
    answers,
    lines,
    outstanding,
    requests,
    ...replies ? { replies } : {},
    ...note === undefined ? {} : { note },
    ...perSession ? { perSession: true } : {}
  } : null;
}

var MAX_KEPT_LINE_CHARS = 1024 * 1024;
var MAX_KEPT_CHARS = 2 * 1024 * 1024;
var PER_SESSION_KEPT_BUDGET_CHARS = 1024 * 1024;
var MAX_SHARED_SERVER_KEPT_CHARS = 16 * 1024 * 1024;
var MARKER_SCAN_CHARS = 64 * 1024;
var MAX_AWAITED_REQUESTS = 64;
var MAX_PER_SESSION_AWAITED = 256;
function commonPrefix(values) {
  let prefix = values[0] ?? "";
  for (const value of values) {
    while (!value.startsWith(prefix)) {
      prefix = prefix.slice(0, -1);
    }
  }
  return prefix;
}

class ProviderRelayKeptState {
  spec = null;
  markerPrefix = "";
  awaited = new Map;
  answered = new Map;
  kept = new Map;
  sessionKeys = new Map;
  chars = 0;
  lastAgentSeq = 0;
  sendOnAttach = false;
  configure(spec) {
    this.spec = readProviderRelayKeepSpec(spec);
    this.markerPrefix = commonPrefix(this.spec?.lines ?? []);
  }
  get replyMethods() {
    return Object.keys(this.spec?.replies ?? {}).map((method) => JSON.stringify(method));
  }
  reply(method) {
    const replies = this.spec?.replies;
    return replies && Object.hasOwn(replies, method) ? replies[method] : undefined;
  }
  get awaiting() {
    return this.awaited.size > 0;
  }
  records() {
    return this.sendOnAttach ? [...this.kept.values()].sort((a, b) => a.seq - b.seq) : [];
  }
  snapshot() {
    return { records: this.records(), lines: this.lines() };
  }
  lines() {
    return this.sendOnAttach ? [...this.kept].map(([name, record]) => ({ seq: record.seq, name })) : [];
  }
  attachDetails(afterSeq, kept = this.lines()) {
    const outstanding = [
      ...[...this.answered.values()].filter((request) => request.seq > afterSeq).map(({ id, method, sessionId, since }) => ({
        id,
        method,
        ...sessionId ? { sessionId } : {},
        answered: true,
        ...since >= afterSeq ? { replayedWhole: true } : {}
      })),
      ...[...this.awaited.values()].filter((request) => request.outstanding).map(({ id, method, sessionId, since }) => ({
        id,
        method,
        ...sessionId ? { sessionId } : {},
        ...since >= afterSeq ? { replayedWhole: true } : {}
      }))
    ];
    return {
      ...kept.length > 0 ? { kept } : {},
      ...outstanding.length > 0 ? { outstanding } : {},
      ...this.spec?.note === undefined ? {} : { launchNote: this.spec.note }
    };
  }
  observeAgentLine(record) {
    this.lastAgentSeq = record.seq;
    if (!this.spec || this.spec.lines.length === 0) {
      return;
    }
    const { line } = record;
    const head = line.length > MARKER_SCAN_CHARS ? line.slice(0, MARKER_SCAN_CHARS) : line;
    const { lines } = this.spec;
    const prefix = this.markerPrefix;
    if (!prefix) {
      lines.filter((marker) => head.includes(marker)).forEach((marker) => this.keep(marker, record));
      return;
    }
    const at = head.indexOf(prefix);
    if (at !== -1) {
      lines.filter((marker) => head.startsWith(marker, at)).forEach((m) => this.keep(m, record));
    }
  }
  observeRequest(key, id, method, line, sessionId) {
    const keep = this.spec?.answers.includes(method) === true;
    const outstanding = this.spec?.outstanding.includes(method) === true;
    const request = this.spec?.requests?.includes(method) === true;
    const evict = this.spec?.perSession === true && method === "session/close" && Boolean(sessionId);
    if (!key || !(keep || outstanding || request || evict) || typeof id !== "number" && typeof id !== "string") {
      return;
    }
    const cap = this.spec?.perSession ? MAX_PER_SESSION_AWAITED : MAX_AWAITED_REQUESTS;
    if (this.awaited.size >= cap) {
      const oldest = this.awaited.keys().next().value;
      if (oldest !== undefined) {
        this.awaited.delete(oldest);
      }
    }
    this.awaited.set(key, {
      id,
      method,
      ...sessionId ? { sessionId } : {},
      keep,
      outstanding,
      ...evict ? { evict: true } : {},
      since: this.lastAgentSeq,
      ...request && line.length <= MAX_KEPT_LINE_CHARS ? { request: line } : {}
    });
  }
  observeAnswer(key, succeeded, record, answerSid) {
    const awaited = this.awaited.get(key);
    if (!awaited) {
      return;
    }
    this.awaited.delete(key);
    const sid = awaited.sessionId ?? answerSid;
    if (awaited.evict) {
      if (succeeded && sid) {
        this.evictSession(sid);
      }
      return;
    }
    if (awaited.outstanding) {
      const { id, method, since } = awaited;
      const answerKey = this.spec?.perSession ? key : method;
      if (this.spec?.perSession && this.answered.size >= MAX_PER_SESSION_AWAITED) {
        const oldest = this.answered.keys().next().value;
        if (oldest !== undefined) {
          this.answered.delete(oldest);
        }
      }
      this.answered.set(answerKey, {
        id,
        method,
        ...sid ? { sessionId: sid } : {},
        seq: record.seq,
        since
      });
    }
    const scoped = this.spec?.perSession ? sid : undefined;
    const suffix = scoped ? `:${scoped}` : "";
    if (awaited.keep && succeeded) {
      this.keepLine(`a:${awaited.method}${suffix}`, record, scoped);
    }
    if (awaited.request !== undefined && succeeded) {
      this.keepLine(`q:${awaited.method}${suffix}`, { seq: awaited.keep ? -record.seq : record.seq, line: awaited.request }, scoped);
    }
  }
  keep(marker, record) {
    let sid;
    if (this.spec?.perSession) {
      try {
        const p = JSON.parse(record.line)?.params;
        if (typeof p?.sessionId === "string" && p.sessionId.length > 0) {
          sid = p.sessionId;
        }
      } catch {}
    }
    this.keepLine(`l:${marker}${sid ? `:${sid}` : ""}`, record, sid);
  }
  evictSession(sid) {
    for (const name of this.sessionKeys.get(sid) ?? []) {
      const prev = this.kept.get(name);
      if (prev) {
        this.kept.delete(name);
        this.chars -= prev.line.length;
      }
    }
    this.sessionKeys.delete(sid);
    for (const [k, entry] of this.awaited) {
      if (entry.sessionId === sid) {
        this.awaited.delete(k);
      }
    }
    for (const [k, entry] of this.answered) {
      if (entry.sessionId === sid) {
        this.answered.delete(k);
      }
    }
  }
  maxKeptChars(sid) {
    if (!this.spec?.perSession) {
      return MAX_KEPT_CHARS;
    }
    const sessions = this.sessionKeys.size + (sid && !this.sessionKeys.has(sid) ? 1 : 0);
    return Math.min(MAX_SHARED_SERVER_KEPT_CHARS, Math.max(MAX_KEPT_CHARS, sessions * PER_SESSION_KEPT_BUDGET_CHARS));
  }
  evictReplaceableLinesFor(neededChars, budget) {
    for (const [keptName, keptRecord] of this.kept) {
      if (this.chars + neededChars <= budget) {
        return;
      }
      if (!keptName.startsWith("l:")) {
        continue;
      }
      this.kept.delete(keptName);
      this.chars -= keptRecord.line.length;
      for (const [sessionId, keys] of this.sessionKeys) {
        if (keys.delete(keptName) && keys.size === 0) {
          this.sessionKeys.delete(sessionId);
        }
      }
    }
  }
  keepLine(name, record, sid) {
    const previous = this.kept.get(name);
    if (previous) {
      this.kept.delete(name);
      this.chars -= previous.line.length;
      if (sid) {
        this.sessionKeys.get(sid)?.delete(name);
      }
    }
    const budget = this.maxKeptChars(sid);
    if (record.line.length <= MAX_KEPT_LINE_CHARS && this.chars + record.line.length > budget && !name.startsWith("l:")) {
      this.evictReplaceableLinesFor(record.line.length, budget);
    }
    if (record.line.length > MAX_KEPT_LINE_CHARS || this.chars + record.line.length > budget) {
      if (sid && this.sessionKeys.get(sid)?.size === 0) {
        this.sessionKeys.delete(sid);
      }
      return;
    }
    this.kept.set(name, record);
    this.chars += record.line.length;
    if (sid) {
      const set = this.sessionKeys.get(sid) ?? new Set;
      set.add(name);
      this.sessionKeys.set(sid, set);
    }
  }
}

function isJsonWhitespace(code) {
  return code === 32 || code === 9 || code === 10 || code === 13;
}
function skipWhitespaceAt(prefix, cursor) {
  const len = prefix.length;
  while (cursor < len) {
    const code = prefix.charCodeAt(cursor);
    if (isJsonWhitespace(code)) {
      cursor += 1;
    } else if (code > 127 && /\s/.test(prefix[cursor])) {
      cursor += 1;
    } else {
      break;
    }
  }
  return cursor;
}
function readJsonString(value, start) {
  if (value.charCodeAt(start) !== 34) {
    return null;
  }
  let escaped = false;
  let needsParse = false;
  const len = value.length;
  for (let index = start + 1;index < len; index += 1) {
    const code = value.charCodeAt(index);
    if (escaped) {
      escaped = false;
    } else if (code === 92) {
      escaped = true;
      needsParse = true;
    } else if (code === 34) {
      if (!needsParse) {
        return { end: index + 1, text: value.slice(start + 1, index) };
      }
      try {
        const parsed = JSON.parse(value.slice(start, index + 1));
        return typeof parsed === "string" ? { end: index + 1, text: parsed } : null;
      } catch {
        return null;
      }
    } else if (code < 32) {
      return null;
    }
  }
  return null;
}
function skipJsonContainer(value, start) {
  const opening = value.charCodeAt(start);
  const closing = opening === 123 ? 125 : opening === 91 ? 93 : 0;
  if (closing === 0) {
    return null;
  }
  const stack = [closing];
  let escaped = false;
  let inString = false;
  const len = value.length;
  for (let index = start + 1;index < len; index += 1) {
    const code = value.charCodeAt(index);
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (code === 92) {
        escaped = true;
      } else if (code === 34) {
        inString = false;
      }
      continue;
    }
    if (code === 34) {
      inString = true;
      continue;
    }
    if (code === 123) {
      stack.push(125);
    } else if (code === 91) {
      stack.push(93);
    } else if (code === stack.at(-1)) {
      stack.pop();
      if (stack.length === 0) {
        return index + 1;
      }
    }
  }
  return null;
}
function skipJsonLiteral(value, start) {
  const first = value.charCodeAt(start);
  if (first === 116 && value.startsWith("true", start)) {
    return start + 4;
  }
  if (first === 102 && value.startsWith("false", start)) {
    return start + 5;
  }
  if (first === 110 && value.startsWith("null", start)) {
    return start + 4;
  }
  return null;
}
function isNumberDelimiter(prefix, index) {
  if (index >= prefix.length) {
    return false;
  }
  const code = prefix.charCodeAt(index);
  return code === 44 || code === 125 || isJsonWhitespace(code) || code > 127 && /\s/.test(prefix[index]);
}
function readJsonNumber(prefix, cursor, ch) {
  const len = prefix.length;
  if (ch === 45 || ch >= 48 && ch <= 57) {
    const digitsStart = ch === 45 ? cursor + 1 : cursor;
    let numEnd = digitsStart;
    if (numEnd < len) {
      const firstDigit = prefix.charCodeAt(numEnd);
      if (firstDigit === 48) {
        numEnd += 1;
      } else if (firstDigit >= 49 && firstDigit <= 57) {
        numEnd += 1;
        while (numEnd < len) {
          const d = prefix.charCodeAt(numEnd);
          if (d < 48 || d > 57) {
            break;
          }
          numEnd += 1;
        }
      }
      const nextCode = numEnd < len ? prefix.charCodeAt(numEnd) : 0;
      if (numEnd > digitsStart && nextCode !== 46 && nextCode !== 101 && nextCode !== 69 && isNumberDelimiter(prefix, numEnd)) {
        return { end: numEnd, value: Number(prefix.slice(cursor, numEnd)) };
      }
    }
  }
  const rest = prefix.slice(cursor);
  const match = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(rest);
  const numberEnd = cursor + (match?.[0].length ?? 0);
  if (!match || !isNumberDelimiter(prefix, numberEnd)) {
    return match || /^-?$/.test(rest) ? "unreadable" : null;
  }
  return { end: numberEnd, value: Number(match[0]) };
}
function leadingJsonProperties(prefix, options = {}) {
  return leadingJsonEnvelope(prefix, options).properties;
}
function leadingJsonEnvelope(prefix, options = {}) {
  const properties = [];
  let complete = false;
  const len = prefix.length;
  let cursor = skipWhitespaceAt(prefix, 0);
  if (cursor >= len || prefix.charCodeAt(cursor) !== 123) {
    return { properties, complete };
  }
  cursor += 1;
  const maxFields = options.maxFields ?? 8;
  const stopAtContainer = options.stopAtContainer === true;
  const stepSeparator = (afterValue) => {
    cursor = skipWhitespaceAt(prefix, afterValue);
    const sep = cursor < len ? prefix.charCodeAt(cursor) : 0;
    complete = sep === 125;
    cursor += 1;
    return sep === 44;
  };
  while (properties.length < maxFields) {
    cursor = skipWhitespaceAt(prefix, cursor);
    const parsedKey = readJsonString(prefix, cursor);
    if (parsedKey === null) {
      break;
    }
    const key = parsedKey.text;
    cursor = skipWhitespaceAt(prefix, parsedKey.end);
    if (cursor >= len || prefix.charCodeAt(cursor) !== 58) {
      break;
    }
    cursor = skipWhitespaceAt(prefix, cursor + 1);
    const ch = cursor < len ? prefix.charCodeAt(cursor) : 0;
    if (ch === 123 || ch === 91) {
      properties.push({ key, value: undefined, unreadableNumber: undefined });
      if (stopAtContainer) {
        return { properties, complete: true, containerKey: key };
      }
      const valueEnd = skipJsonContainer(prefix, cursor);
      if (valueEnd === null || !stepSeparator(valueEnd)) {
        break;
      }
      continue;
    }
    const literalEnd = skipJsonLiteral(prefix, cursor);
    if (literalEnd !== null) {
      properties.push({ key, value: undefined, unreadableNumber: undefined });
      if (!stepSeparator(literalEnd)) {
        break;
      }
      continue;
    }
    if (ch === 34) {
      const parsedValue = readJsonString(prefix, cursor);
      if (parsedValue === null) {
        break;
      }
      properties.push({ key, value: parsedValue.text, unreadableNumber: undefined });
      if (!stepSeparator(parsedValue.end)) {
        break;
      }
      continue;
    }
    const parsedNumber = readJsonNumber(prefix, cursor, ch);
    if (parsedNumber === null || parsedNumber === "unreadable") {
      if (parsedNumber === "unreadable") {
        properties.push({ key, value: undefined, unreadableNumber: true });
      }
      break;
    }
    properties.push({ key, value: parsedNumber.value, unreadableNumber: undefined });
    if (!stepSeparator(parsedNumber.end)) {
      break;
    }
  }
  return { properties, complete };
}
function classifyJsonRpcPrefix(prefix) {
  const properties = leadingJsonProperties(prefix);
  const method = properties.find((property) => property.key === "method")?.value;
  const idProperty = properties.find((property) => property.key === "id");
  const id = idProperty?.value;
  if (typeof method === "string" && (typeof id === "number" || typeof id === "string")) {
    return { kind: "server-request", id, method };
  }
  if (typeof id === "number" && properties.some((property) => property.key === "result" || property.key === "error")) {
    return { kind: "response", id };
  }
  if (typeof id === "number" || idProperty?.unreadableNumber) {
    return { kind: "response-unknown" };
  }
  if (typeof method === "string" && properties.some((property) => property.key === "params")) {
    return { kind: "notification", method };
  }
  return { kind: "unknown" };
}

var ENVELOPE_SCAN_CHARS = 4096;
var NON_SPACE = /\S/;
var ENVELOPE_MAX_FIELDS = 32;
var RESOLVED_METHOD = "serverRequest/resolved";
var RESOLVED_METHOD_ESCAPED = "serverRequest\\/resolved";
var ROUTING_KEYS = new Set(["id", "method", "type", "request_id", "result", "error"]);
var ESCAPED_LETTER = /\\u00[2-7][0-9a-fA-F]/;
var EXTENSION_UI_DECORATIONS = new Set([
  "notify",
  "setStatus",
  "setWidget",
  "setTitle",
  "setEditorText",
  "set_editor_text"
]);
function mayHideKey(line) {
  return line.includes("\\u00") && ESCAPED_LETTER.test(line);
}
function mayCarryKey(line) {
  return line.includes('"id"') || line.includes("control_") || mayHideKey(line);
}
function rpcId(value) {
  return typeof value === "number" || typeof value === "string" ? `j:${JSON.stringify(value)}` : null;
}
var controlId = (value) => typeof value === "string" ? `c:${value}` : null;
var extensionUiId = (value) => typeof value === "number" || typeof value === "string" ? `e:${JSON.stringify(value)}` : null;
var MAX_EXTENSION_UI_DIALOGS = 64;
var MAX_EXTENSION_UI_CHARS = 4 * 1024 * 1024;
var isExtensionUiKey = (key) => key.startsWith("e:");
function pruneExtensionUiDialogs(dialogKeys, overBudget, evict) {
  if (!overBudget()) {
    return;
  }
  for (const key of dialogKeys) {
    evict(key);
    if (!overBudget()) {
      return;
    }
  }
}
function mayClassifyBySubstring(line, state) {
  const maybeRequest = line.includes('"method"') && (line.includes('"id"') || line.includes(RESOLVED_METHOD) || line.includes(RESOLVED_METHOD_ESCAPED));
  const maybeAnswer = state.awaitingAnswer && (line.includes('"result"') || line.includes('"error"'));
  const maybeAgentEnd = state.hasExtensionUiDialogs && line.includes('"agent_end"');
  return maybeRequest || maybeAnswer || maybeAgentEnd || line.includes("control_") || mayHideKey(line);
}
function mayClassifyAgentLine(line, state) {
  const start = line.search(NON_SPACE);
  if (start === -1 || line[start] !== "{") {
    return false;
  }
  const head = line.slice(start, start + ENVELOPE_SCAN_CHARS);
  const { properties, complete } = leadingJsonEnvelope(head, {
    stopAtContainer: true,
    maxFields: ENVELOPE_MAX_FIELDS
  });
  const routing = properties.filter((property) => ROUTING_KEYS.has(property.key));
  if (new Set(routing.map((property) => property.key)).size !== routing.length) {
    return mayClassifyBySubstring(line, state);
  }
  if (!complete) {
    return mayClassifyBySubstring(line, state);
  }
  const field = (key) => properties.find((property) => property.key === key);
  const method = field("method")?.value;
  const type = field("type")?.value;
  if (type === "extension_ui_request") {
    return typeof method === "string" && !EXTENSION_UI_DECORATIONS.has(method) && field("id") !== undefined;
  }
  if (type === "agent_end") {
    return state.hasExtensionUiDialogs;
  }
  if (typeof method === "string") {
    return method === RESOLVED_METHOD || field("id") !== undefined;
  }
  if (state.awaitingAnswer && (field("result") || field("error"))) {
    return true;
  }
  return type === "control_request" || type === "control_cancel_request" || type === "control_response" && state.awaitingInitialize;
}

function parseObject(line) {
  try {
    const value = JSON.parse(line);
    return isPlainRecord(value) ? value : null;
  } catch {
    return null;
  }
}

class ProviderRelayStartApprovals {
  starting = new Map;
  counts = new Map;
  methods = new Set;
  setMethods(methods, held) {
    const next = new Set(methods);
    if (next.size === this.methods.size && methods.every((m) => this.methods.has(m))) {
      return;
    }
    this.methods = next;
    this.clear();
    for (const [key, { line }] of held) {
      const message = parseObject(line);
      if (message && typeof message.method === "string") {
        this.hold(key, message.method, message.params);
      }
    }
  }
  hold(key, method, params) {
    if (!this.methods.has(method) || !isPlainRecord(params) || params.approvalId !== undefined) {
      return;
    }
    if (typeof params.itemId === "string") {
      this.starting.set(key, params.itemId);
      this.counts.set(params.itemId, (this.counts.get(params.itemId) ?? 0) + 1);
    }
  }
  release(key) {
    const item = this.starting.get(key);
    if (item === undefined) {
      return;
    }
    this.starting.delete(key);
    const count = (this.counts.get(item) ?? 1) - 1;
    if (count > 0) {
      this.counts.set(item, count);
    } else {
      this.counts.delete(item);
    }
  }
  awaits(itemId) {
    return this.counts.has(itemId);
  }
  clear() {
    this.starting.clear();
    this.counts.clear();
  }
}

var MAX_PENDING_REQUESTS = 256;
var MAX_PENDING_CHARS = 8 * 1024 * 1024;
var MAX_CLIENT_LINE_CHARS = 256 * 1024 * 1024;

class ProviderRelayPendingRequests {
  pending = new Map;
  pendingChars = 0;
  extensionUiKeys = new Set;
  extensionUiChars = 0;
  initializeKey = null;
  clientLinePartial = "";
  skippingClientLine = false;
  maxClientRequestId = null;
  initializeResult = null;
  workMethods = new Set;
  working = new Set;
  kept = new ProviderRelayKeptState;
  writing = new Map;
  toAgent = null;
  answered;
  constructor(ackedSeq = () => 0) {
    this.answered = new ProviderRelayAnsweredRequests(ackedSeq);
  }
  get size() {
    return this.pending.size;
  }
  starts = new ProviderRelayStartApprovals;
  setStartMethods(methods) {
    this.starts.setMethods(methods, this.pending);
  }
  awaitingStart(itemId) {
    return this.starts.awaits(itemId);
  }
  records() {
    return [...this.pending.values()];
  }
  clear() {
    this.working.clear();
    this.pending.clear();
    this.writing.clear();
    this.starts.clear();
    this.pendingChars = 0;
    this.extensionUiKeys.clear();
    this.extensionUiChars = 0;
  }
  answerItself(method, id) {
    const result = this.kept.reply(method);
    const line = `${JSON.stringify({ jsonrpc: "2.0", id, result })}
`;
    return result !== undefined && this.toAgent?.(line) === true;
  }
  hold(key, record, method, params) {
    this.writing.delete(key);
    this.release(key);
    this.pending.set(key, record);
    this.pendingChars += record.line.length;
    if (isExtensionUiKey(key)) {
      this.extensionUiKeys.add(key);
      this.extensionUiChars += record.line.length;
    }
    if (method !== undefined) {
      this.starts.hold(key, method, params);
    }
  }
  get full() {
    return this.pending.size >= MAX_PENDING_REQUESTS || this.pendingChars >= MAX_PENDING_CHARS;
  }
  release(key) {
    const held = this.pending.get(key);
    if (held) {
      this.pending.delete(key);
      this.pendingChars -= held.line.length;
      if (isExtensionUiKey(key)) {
        this.extensionUiKeys.delete(key);
        this.extensionUiChars -= held.line.length;
      }
      this.answered.add(held.seq);
    }
    this.starts.release(key);
  }
  holdExtensionUiDialog(key, record) {
    this.writing.delete(key);
    this.release(key);
    if (record.line.length > MAX_EXTENSION_UI_CHARS) {
      return;
    }
    pruneExtensionUiDialogs(this.extensionUiKeys, () => this.extensionUiKeys.size >= MAX_EXTENSION_UI_DIALOGS || this.extensionUiChars + record.line.length > MAX_EXTENSION_UI_CHARS, (oldest) => {
      const writing = this.writing.delete(oldest);
      this.release(oldest);
      if (!writing) {
        this.toAgent?.(`{"type":"extension_ui_response","id":${oldest.slice(2)},"cancelled":true}
`);
      }
    });
    this.hold(key, record);
  }
  releaseExtensionUiDialogs() {
    for (const key of this.extensionUiKeys) {
      this.writing.delete(key);
      this.release(key);
    }
  }
  observeAgentLine(record) {
    this.kept.observeAgentLine(record);
    if (!this.mayClassify(record.line)) {
      return;
    }
    const message = parseObject(record.line);
    if (!message) {
      return;
    }
    const { method, type } = message;
    if (type === "extension_ui_request") {
      if (typeof method === "string" && !EXTENSION_UI_DECORATIONS.has(method)) {
        const key = extensionUiId(message.id);
        if (key) {
          this.holdExtensionUiDialog(key, record);
        }
      }
      return;
    }
    if (type === "agent_end") {
      this.releaseExtensionUiDialogs();
      return;
    }
    if (method === RESOLVED_METHOD) {
      const key = isPlainRecord(message.params) ? rpcId(message.params.requestId) : null;
      if (key) {
        this.release(key);
      }
    } else if (typeof method === "string") {
      const key = rpcId(message.id);
      if (key && this.answerItself(method, message.id)) {
        this.answered.add(record.seq);
      } else if (key) {
        this.hold(key, record, method, message.params);
      }
    } else if (type === "control_request" || type === "control_cancel_request") {
      const key = controlId(message.request_id);
      if (key && type === "control_request") {
        this.hold(key, record);
      } else if (key) {
        this.release(key);
      }
    } else {
      const key = this.responseKey(message);
      if (this.awaitingInitialize && key === this.initializeKey) {
        this.initializeResult = record.line;
      }
      if (key) {
        this.working.delete(key);
        const sid = isPlainRecord(message.result) && typeof message.result.sessionId === "string" ? message.result.sessionId || undefined : undefined;
        this.kept.observeAnswer(key, "result" in message, record, sid);
      }
    }
  }
  get awaitingAnswer() {
    return this.awaitingInitialize || this.working.size > 0 || this.kept.awaiting;
  }
  get awaitingInitialize() {
    return this.initializeKey !== null && this.initializeResult === null;
  }
  mayClassify(line) {
    return mayClassifyAgentLine(line, {
      awaitingAnswer: this.awaitingAnswer,
      awaitingInitialize: this.awaitingInitialize,
      hasExtensionUiDialogs: this.extensionUiKeys.size > 0
    });
  }
  observeClientData(data) {
    const answered = [];
    let start = 0;
    let newline = data.indexOf(`
`);
    while (newline !== -1) {
      if (!this.skippingClientLine) {
        const key = this.observeClientLine(this.clientLinePartial + data.slice(start, newline));
        const record = key ? this.pending.get(key) : undefined;
        if (key && record) {
          answered.push({ key, record });
          this.writing.set(key, record);
        }
      }
      this.clientLinePartial = "";
      this.skippingClientLine = false;
      start = newline + 1;
      newline = data.indexOf(`
`, start);
    }
    if (start < data.length && !this.skippingClientLine) {
      this.clientLinePartial += data.slice(start);
      if (this.clientLinePartial.length > MAX_CLIENT_LINE_CHARS) {
        this.clientLinePartial = "";
        this.skippingClientLine = true;
      }
    }
    return answered;
  }
  answerHeld() {
    this.clientLinePartial = "";
    this.skippingClientLine = false;
    this.toAgent?.("");
    const methods = this.kept.replyMethods;
    for (const [key, record] of methods.length > 0 ? this.pending : []) {
      if (isExtensionUiKey(key)) {
        continue;
      }
      const named = methods.some((method) => record.line.includes(method) || record.line.includes(method.replaceAll("/", "\\/")));
      const message = named && !this.writing.has(key) ? parseObject(record.line) : null;
      if (message && typeof message.method === "string" && this.answerItself(message.method, message.id)) {
        this.release(key);
      }
    }
  }
  releaseAnswered(answered) {
    for (const { key, record } of answered) {
      if (this.writing.get(key) === record) {
        this.writing.delete(key);
      }
      if (this.pending.get(key) === record) {
        this.release(key);
      }
    }
  }
  observeClientLine(line) {
    if (!mayCarryKey(line)) {
      return null;
    }
    const message = parseObject(line);
    if (!message) {
      return null;
    }
    if (message.type === "extension_ui_response") {
      return extensionUiId(message.id);
    }
    if (typeof message.method === "string") {
      if (typeof message.id === "number" && Number.isSafeInteger(message.id)) {
        this.maxClientRequestId = Math.max(this.maxClientRequestId ?? message.id, message.id);
      }
      const id = rpcId(message.id);
      if (id && this.workMethods.has(message.method) && this.working.size < MAX_PENDING_REQUESTS) {
        this.working.add(id);
      }
      if (message.method === "initialize" && this.initializeKey === null) {
        this.initializeKey = rpcId(message.id);
      }
      const sid = isPlainRecord(message.params) && typeof message.params.sessionId === "string" ? message.params.sessionId || undefined : undefined;
      this.kept.observeRequest(id, message.id, message.method, line, sid);
      return null;
    }
    if (message.type === "control_request") {
      const { request } = message;
      if (isPlainRecord(request) && request.subtype === "initialize" && this.initializeKey === null) {
        this.initializeKey = controlId(message.request_id);
      }
      return null;
    }
    return this.responseKey(message);
  }
  responseKey(message) {
    if (message.type === "control_response") {
      const { response } = message;
      return isPlainRecord(response) ? controlId(response.request_id) : null;
    }
    return "result" in message || "error" in message ? rpcId(message.id) : null;
  }
}

class ProviderRelayCut {
  through = 0;
  keys = null;
  saved = 0;
  record(seq, keepFrom, { cut, cutKeys, savedThrough }) {
    this.saved = Math.max(this.saved, Math.min(seq, savedThrough ?? 0));
    if (cut) {
      this.through = Math.max(this.through, keepFrom === undefined ? seq : keepFrom - 1);
    }
    if (cut || cutKeys) {
      this.keys = cutKeys ?? null;
    }
  }
  report(spoolTruncated) {
    const truncatedThrough = Math.max(spoolTruncated, this.through);
    const keys = this.through >= spoolTruncated ? this.keys : null;
    return {
      ...truncatedThrough > 0 ? { truncatedThrough } : {},
      ...keys ? { cutKeys: keys, savedThrough: this.saved } : {}
    };
  }
}

function providerRelayStopFlags(stop) {
  return {
    ...stop === "idle" || stop === "cap-finished" ? { idleStopped: true } : {},
    ...stop === "cap" || stop === "cap-finished" ? { capStopped: true } : {}
  };
}
function providerRelayExit(exit, failure, stop, closeRequested = false) {
  return {
    code: exit.code,
    signal: exit.signal,
    ...exit.ownerLost ? { ownerLost: true } : {},
    ...exit.inputAtExit ? { inputAtExit: exit.inputAtExit } : {},
    ...failure ? { error: failure } : {},
    ...providerRelayStopFlags(stop),
    ...closeRequested ? { closed: true } : {}
  };
}
var RELAY_DETACHED_CAP_MS = 24 * 60 * 60 * 1000;
var RELAY_JOB_RECHECK_MS = 60 * 60 * 1000;

import { open as open2, unlink as unlink2 } from "node:fs/promises";

var COMPACT_MIN_ENTRIES = 1024;

class SpoolFileIndex {
  entries = [];
  head = 0;
  total = 0;
  ackedTotal = 0;
  lastSeq = 0;
  ackedThrough = 0;
  get unackedBytes() {
    return this.total - this.ackedTotal;
  }
  add(seq, bytes) {
    this.total += bytes;
    this.entries.push(seq, this.total);
    this.lastSeq = seq;
  }
  ackThrough(seq) {
    this.ackedThrough = Math.max(this.ackedThrough, seq);
    while (this.head < this.entries.length && this.entries[this.head] <= seq) {
      this.ackedTotal = this.entries[this.head + 1];
      this.head += 2;
    }
    if (this.head >= 2 * COMPACT_MIN_ENTRIES && this.head * 2 >= this.entries.length) {
      this.entries = this.entries.slice(this.head);
      this.head = 0;
    }
  }
  drop(seqs) {
    const kept = [];
    let previous = this.ackedTotal;
    let total = this.ackedTotal;
    for (let at = this.head;at < this.entries.length; at += 2) {
      const bytes = this.entries[at + 1] - previous;
      previous = this.entries[at + 1];
      if (!seqs.has(this.entries[at])) {
        total += bytes;
        kept.push(this.entries[at], total);
      }
    }
    this.entries = kept;
    this.head = 0;
    this.total = total;
    this.lastSeq = kept.at(-2) ?? 0;
  }
  has(seq) {
    let low = this.head / 2;
    let high = this.entries.length / 2 - 1;
    while (low <= high) {
      const mid = low + high >> 1;
      const at = this.entries[mid * 2];
      if (at === seq) {
        return true;
      }
      if (at < seq) {
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    return false;
  }
  bytesThrough(seq) {
    let low = this.head / 2;
    let high = this.entries.length / 2 - 1;
    let through = this.ackedTotal;
    while (low <= high) {
      const mid = low + high >> 1;
      if (this.entries[mid * 2] <= seq) {
        through = this.entries[mid * 2 + 1];
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    return through - this.ackedTotal;
  }
  countAfter(seq) {
    let count = 0;
    for (let at = this.head;at < this.entries.length; at += 2) {
      if (this.entries[at] > seq) {
        count++;
      }
    }
    return count;
  }
  clear() {
    this.entries = [];
    this.head = 0;
    this.total = 0;
    this.ackedTotal = 0;
    this.lastSeq = 0;
  }
}

var RECORD_OVERHEAD_BYTES = 64;
var MEMORY_COMPACT_MIN = 1024;
var RELEASED_RECORD = { seq: 0, line: "", bytes: 0 };

class SpoolMemory {
  capBytes;
  records = [];
  head = 0;
  totals = [];
  constructor(capBytes) {
    this.capBytes = capBytes;
  }
  get bytes() {
    return (this.totals.at(-1) ?? 0) - this.released();
  }
  push(record) {
    this.records.push(record);
    this.totals.push((this.totals.at(-1) ?? 0) + record.bytes);
  }
  releaseThrough(seq, clearRecords) {
    while (this.head < this.records.length && this.records[this.head].seq <= seq) {
      if (clearRecords) {
        this.records[this.head] = RELEASED_RECORD;
      }
      this.head++;
    }
    const released = this.released();
    if (this.head === this.records.length || released >= this.capBytes / 2 || this.head >= MEMORY_COMPACT_MIN && this.head * 2 >= this.records.length) {
      this.records = this.records.slice(this.head);
      this.totals = this.totals.slice(this.head).map((total) => total - released);
      this.head = 0;
    }
  }
  bytesThrough(seq) {
    let low = this.head;
    let high = this.records.length - 1;
    let through = this.released();
    while (low <= high) {
      const mid = low + high >> 1;
      if (this.records[mid].seq <= seq) {
        through = this.totals[mid];
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    return through - this.released();
  }
  after(seq, fileThrough) {
    return fileThrough > seq ? null : this.records.slice(this.head).filter((r) => r.seq > seq);
  }
  takeAll() {
    const held = this.records.slice(this.head);
    this.records = [];
    this.totals = [];
    this.head = 0;
    return held;
  }
  merge(records) {
    this.records = [...records, ...this.records.slice(this.head)].sort((left, right) => left.seq - right.seq);
    let total = 0;
    this.totals = this.records.map((record) => total += record.bytes);
    this.head = 0;
  }
  released() {
    return this.head > 0 ? this.totals[this.head - 1] : 0;
  }
}

import { createReadStream } from "node:fs";
import { open, rename, unlink } from "node:fs/promises";

function encodeSpoolRow(seq, line) {
  return `${seq} ${line}
`;
}
var SPOOL_ROW_SEQ = /^(\d{1,16}) /;
var SPOOL_ROW_PREFIX_CHARS = 32;
function parseSpoolRow(row) {
  const seq = SPOOL_ROW_SEQ.exec(row.slice(0, SPOOL_ROW_PREFIX_CHARS));
  if (!seq) {
    return null;
  }
  const value = Number(seq[1]);
  return Number.isSafeInteger(value) ? { seq: value, line: row.slice(seq[0].length) } : null;
}

var READ_CHUNK_BYTES = 64 * 1024;

class RowFilter {
  out;
  acked;
  bytes = 0;
  dropped = 0;
  undecided = "";
  keep = null;
  rowStart = 0;
  buffered = [];
  bufferedChars = 0;
  constructor(out, acked) {
    this.out = out;
    this.acked = acked;
  }
  async piece(piece, endsRow) {
    let text = piece;
    if (this.keep === null) {
      text = this.undecided + piece;
      if (text.length < SPOOL_ROW_PREFIX_CHARS && !endsRow) {
        this.undecided = text;
        return;
      }
      this.undecided = "";
      const seq = SPOOL_ROW_SEQ.exec(text.slice(0, SPOOL_ROW_PREFIX_CHARS));
      this.keep = seq !== null && Number(seq[1]) > this.acked;
      this.dropped += this.keep ? 0 : 1;
    }
    if (this.keep && text.length > 0) {
      await this.write(text);
    }
    if (endsRow) {
      if (this.keep) {
        await this.write(`
`);
      }
      this.keep = null;
      this.rowStart = this.bytes;
    }
  }
  async end() {
    await this.flush();
    if (this.bytes > this.rowStart) {
      await this.out.truncate(this.rowStart);
      this.bytes = this.rowStart;
    }
  }
  async write(text) {
    this.buffered.push(text);
    this.bufferedChars += text.length;
    this.bytes += Buffer.byteLength(text);
    if (this.bufferedChars >= READ_CHUNK_BYTES) {
      await this.flush();
    }
  }
  async flush() {
    if (this.buffered.length > 0) {
      const text = this.buffered.join("");
      this.buffered = [];
      this.bufferedChars = 0;
      await this.out.appendFile(text);
    }
  }
}
async function compactSpoolFile(path, acked) {
  const next = `${path}.compact`;
  const out = await open(next, "w", 384);
  const rows = new RowFilter(out, acked);
  let before = 0;
  try {
    for await (const chunk of createReadStream(path, {
      encoding: "utf8",
      highWaterMark: READ_CHUNK_BYTES
    })) {
      before += Buffer.byteLength(chunk);
      let start = 0;
      let newline = chunk.indexOf(`
`);
      while (newline !== -1) {
        await rows.piece(chunk.slice(start, newline), true);
        start = newline + 1;
        newline = chunk.indexOf(`
`, start);
      }
      await rows.piece(chunk.slice(start), false);
    }
    await rows.end();
    await out.close();
    await rename(next, path);
  } catch (error) {
    await out.close().catch(() => {});
    await unlink(next).catch(() => {});
    throw error;
  }
  return { before, after: rows.bytes, dropped: rows.dropped };
}

var MAX_COALESCED_WRITE_CHARS = 8 * 1024 * 1024;
var WAITING_WRITE_OVERHEAD_BYTES = 512;

class SpoolFile {
  path;
  hooks;
  index = new SpoolFileIndex;
  failed = false;
  pendingBytes = 0;
  io = Promise.resolve();
  handle = null;
  queued = null;
  waiting = new Set;
  epoch = 0;
  writtenBytes = 0;
  compacting = false;
  removalQueued = false;
  truncateOnOpen = true;
  writesQueued = 0;
  writesFinished = 0;
  writeWaiters = new Set;
  disposed = false;
  constructor(path, hooks) {
    this.path = path;
    this.hooks = hooks;
  }
  write(record) {
    if (this.disposed) {
      return true;
    }
    let encoded;
    try {
      encoded = encodeSpoolRow(record.seq, record.line);
    } catch {
      this.failed = true;
      return false;
    }
    const bytes = Buffer.byteLength(encoded) + RECORD_OVERHEAD_BYTES;
    this.index.add(record.seq, bytes);
    this.pendingBytes += bytes;
    this.writtenBytes += bytes;
    const queued = this.queued;
    if (queued && queued.chunk.length + encoded.length <= MAX_COALESCED_WRITE_CHARS) {
      queued.chunk += encoded;
      queued.records.push(record);
      queued.bytes += bytes;
      return true;
    }
    const write = { chunk: encoded, records: [record], bytes };
    const epoch = this.epoch;
    const ordinal = ++this.writesQueued;
    this.queued = write;
    this.waiting.add(write);
    this.pendingBytes += WAITING_WRITE_OVERHEAD_BYTES;
    this.io = this.io.then(async () => {
      try {
        await this.runWrite(write, epoch);
      } finally {
        this.writeFinished(ordinal);
      }
    }).catch(() => {});
    return true;
  }
  async runWrite(write, epoch) {
    this.waiting.delete(write);
    if (this.queued === write) {
      this.queued = null;
    }
    this.pendingBytes -= write.bytes + WAITING_WRITE_OVERHEAD_BYTES;
    this.hooks.pendingChanged();
    if (epoch !== this.epoch) {
      return;
    }
    if (write.chunk.length === 0 || this.failed) {
      this.restore(write);
      return;
    }
    try {
      if (!this.handle) {
        this.handle = await open2(this.path, this.truncateOnOpen ? "w" : "a", 384);
        if (epoch === this.epoch) {
          this.truncateOnOpen = false;
        }
      }
      await this.handle.appendFile(write.chunk);
    } catch {
      if (epoch === this.epoch) {
        this.failed = true;
        this.restore(write);
      }
    }
  }
  compactIfWasteful(capBytes) {
    if (this.compacting || this.failed || this.writtenBytes - this.index.unackedBytes < capBytes) {
      return;
    }
    this.compacting = true;
    const epoch = this.epoch;
    this.queued = null;
    this.io = this.io.then(async () => {
      if (epoch !== this.epoch || this.disposed || this.failed) {
        return;
      }
      await this.closeOpenHandle();
      try {
        const { before, after, dropped } = await compactSpoolFile(this.path, this.hooks.acked());
        if (epoch === this.epoch) {
          this.writtenBytes -= before - after + dropped * RECORD_OVERHEAD_BYTES;
        }
      } catch {
        if (epoch === this.epoch) {
          this.failed = true;
        }
      }
    }).catch(() => {}).finally(() => {
      this.compacting = false;
    });
  }
  closeWhenIdle(stillIdle) {
    this.io = this.io.then(async () => {
      if (stillIdle() && !this.queued) {
        await this.closeOpenHandle();
      }
    }).catch(() => {});
  }
  remove() {
    for (const write of this.waiting) {
      this.pendingBytes -= write.bytes;
      write.chunk = "";
      write.records = [];
      write.bytes = 0;
    }
    this.waiting.clear();
    this.queued = null;
    this.epoch++;
    this.index.clear();
    this.writtenBytes = 0;
    this.truncateOnOpen = true;
    for (const waiter of this.writeWaiters) {
      waiter.resolve();
    }
    this.writeWaiters.clear();
    if (this.removalQueued) {
      return;
    }
    this.removalQueued = true;
    this.io = this.io.then(async () => {
      this.removalQueued = false;
      await this.closeOpenHandle();
      await unlink2(this.path).catch(() => {});
    }).catch(() => {});
  }
  waitForWrites() {
    const target = this.writesQueued;
    if (this.writesFinished >= target) {
      return { done: Promise.resolve(), cancel: () => {} };
    }
    let waiter;
    const done = new Promise((resolve) => {
      waiter = { target, resolve };
      this.writeWaiters.add(waiter);
    });
    const cancel = () => {
      this.writeWaiters.delete(waiter);
      waiter.resolve();
    };
    return { done, cancel };
  }
  dispose() {
    this.disposed = true;
    this.remove();
    return this.io;
  }
  writeFinished(ordinal) {
    this.writesFinished = ordinal;
    for (const waiter of this.writeWaiters) {
      if (waiter.target <= ordinal) {
        this.writeWaiters.delete(waiter);
        waiter.resolve();
      }
    }
  }
  async closeOpenHandle() {
    const handle = this.handle;
    this.handle = null;
    await handle?.close();
  }
  restore(write) {
    if (write.chunk.length === 0 || this.disposed) {
      return;
    }
    this.index.drop(new Set(write.records.map((record) => record.seq)));
    this.hooks.restore(write.records.filter((record) => record.seq > this.hooks.acked()));
  }
}

class SpoolReaderSlot {
  busy = false;
  waiters = new Set;
  get reading() {
    return this.busy;
  }
  waitForReader() {
    let cancel;
    const done = new Promise((resolve) => {
      this.waiters.add(resolve);
      cancel = () => {
        this.waiters.delete(resolve);
        resolve();
      };
    });
    return { done, cancel };
  }
  track(replay, superseded, stale) {
    this.busy = true;
    const tracked = replay.finally(() => {
      this.busy = false;
      this.wake();
    });
    return Promise.race([tracked, superseded.then(() => stale)]);
  }
  wake() {
    for (const resolve of this.waiters) {
      resolve();
    }
    this.waiters.clear();
  }
}

var KEPT_TAIL_CAP_BYTES = 1024 * 1024;

class SpoolKeptTail {
  capBytes;
  records = [];
  bytes = 0;
  untailedThrough = 0;
  constructor(capBytes = KEPT_TAIL_CAP_BYTES) {
    this.capBytes = capBytes;
  }
  wrote(record, kept) {
    if (!kept) {
      this.untailedThrough = Math.max(this.untailedThrough, record.seq);
      return;
    }
    this.records.push(record);
    this.bytes += record.bytes;
    let drop = 0;
    while (this.bytes > this.capBytes && drop < this.records.length) {
      this.bytes -= this.records[drop].bytes;
      this.untailedThrough = Math.max(this.untailedThrough, this.records[drop].seq);
      drop++;
    }
    if (drop > 0) {
      this.records.splice(0, drop);
    }
  }
  ackThrough(seq) {
    const keep = this.records.findIndex((record) => record.seq > seq);
    const drop = keep === -1 ? this.records.length : keep;
    for (const record of this.records.slice(0, drop)) {
      this.bytes -= record.bytes;
    }
    this.records.splice(0, drop);
  }
  after(seq, inMemory) {
    if (this.untailedThrough > seq) {
      return null;
    }
    const kept = this.records.filter((record) => record.seq > seq);
    return kept.length === 0 ? [...inMemory] : [...kept, ...inMemory].sort((a, b) => a.seq - b.seq);
  }
}

var RELAY_SPOOL_MEMORY_CAP_BYTES = 1024 * 1024;
var RELAY_SPOOL_FILE_CAP_BYTES = 16 * 1024 * 1024;

class SpoolPressureTracker {
  paused = false;
  memoryPaused = false;
  filePaused = false;
  ackAsked = false;
  ackAskedSeq = 0;
  resetForAttach(flowControlled, memoryHeld, memoryCap, fileHeld, fileCap) {
    this.filePaused = flowControlled && this.paused && fileHeld >= fileCap / 2;
    this.memoryPaused = flowControlled && this.paused && memoryHeld >= memoryCap / 2;
    this.ackAsked = false;
    this.ackAskedSeq = 0;
  }
  resetForDetach() {
    this.memoryPaused = false;
    this.filePaused = false;
  }
  onAck(clientAcked) {
    this.ackAsked = this.ackAsked && clientAcked < this.ackAskedSeq;
  }
  holdsPause([held, cap]) {
    return this.holdsWatermark(this.paused, held, cap);
  }
  pressure(input, releasedThrough) {
    const queued = input.file.pendingBytes;
    const memory = input.memory.bytes - input.memory.bytesThrough(releasedThrough);
    if (input.mode !== "detached" && !input.keepingLive) {
      return [memory + (input.mode === "attached" ? queued : 0), input.memoryCap];
    }
    const unacked = input.file.index.unackedBytes - input.file.index.bytesThrough(releasedThrough);
    return [Math.max(unacked, queued) + memory, input.fileCap * (input.keepingLive ? 4 : 1)];
  }
  evaluate(input) {
    let paused;
    let ackWanted;
    if (input.flowControlled) {
      const memHeld = input.memory.bytes;
      const fileHeld = Math.max(input.file.index.unackedBytes, input.file.pendingBytes);
      this.memoryPaused = !input.disposed && this.holdsWatermark(this.memoryPaused, memHeld, input.memoryCap);
      this.filePaused = !input.disposed && this.holdsWatermark(this.filePaused, fileHeld, input.fileCap);
      paused = this.memoryPaused || this.filePaused;
      ackWanted = input.mode === "attached" && (memHeld >= input.memoryCap / 2 || fileHeld >= input.fileCap / 2);
    } else {
      const [held, cap] = this.pressure(input, 0);
      paused = !input.disposed && this.holdsWatermark(this.paused, held, cap);
      ackWanted = input.mode === "attached" && held >= cap / 2;
    }
    let ackWantedSeq = null;
    const target = Math.min(input.nextSeq - 1, input.ackTargetSeq);
    if (!ackWanted) {
      this.ackAsked = false;
    } else if (!this.ackAsked && target > this.ackAskedSeq && (!input.flowControlled || target > input.acked)) {
      this.ackAsked = true;
      this.ackAskedSeq = target;
      ackWantedSeq = target;
    }
    const pausedChanged = paused !== this.paused;
    this.paused = paused;
    return { pausedChanged, paused, ackWantedSeq };
  }
  shouldCutKept(input, keeping, clientAcked, acked) {
    if (!keeping || input.mode !== "attached" || clientAcked <= acked) {
      return false;
    }
    if (input.flowControlled) {
      const memBefore = input.memory.bytes;
      const memAfter = memBefore - input.memory.bytesThrough(clientAcked);
      const memCut = this.holdsWatermark(this.memoryPaused, memBefore, input.memoryCap) && !this.holdsWatermark(this.memoryPaused, memAfter, input.memoryCap);
      const fileBefore = Math.max(input.file.index.unackedBytes, input.file.pendingBytes);
      const fileAfter = Math.max(input.file.index.unackedBytes - input.file.index.bytesThrough(clientAcked), input.file.pendingBytes);
      const fileCut = this.holdsWatermark(this.filePaused, fileBefore, input.fileCap) && !this.holdsWatermark(this.filePaused, fileAfter, input.fileCap);
      return (this.memoryPaused ? memCut : true) && (this.filePaused ? fileCut : true) && (this.memoryPaused || this.filePaused);
    }
    return this.holdsPause(this.pressure(input, 0)) && !this.holdsPause(this.pressure(input, clientAcked));
  }
  holdsWatermark(paused, held, cap) {
    return paused ? held >= cap / 2 : held >= cap;
  }
}

class ProviderRelaySpoolState {
  nextSeqValue = 1;
  acked = 0;
  lostThrough = 0;
  memory;
  file;
  mode = "detached";
  flowControlled = false;
  attachGeneration = 0;
  pressureState = new SpoolPressureTracker;
  clientAcked = 0;
  keeping = false;
  heldSpill = "off";
  closeDrainHeld = null;
  truncatedThrough = 0;
  disposed = false;
  cancelWait = null;
  deliveryWake = null;
  reader;
  keptTail;
  memoryCap;
  fileCap;
  get nextSeq() {
    return this.nextSeqValue;
  }
  get ackedSeq() {
    return this.acked;
  }
  get drained() {
    return Math.max(this.acked, this.lostThrough) >= this.nextSeqValue - 1;
  }
  get streaming() {
    return this.mode === "attached";
  }
}

import { createReadStream as createReadStream2 } from "node:fs";
var REPLAY_READ_CHUNK_BYTES = 64 * 1024;
async function replaySpoolFileFlow(replay) {
  const replayLine = (line) => {
    if (line.length === 0 || !replay.current()) {
      return replay.current();
    }
    const record = parseSpoolRow(line);
    if (!record || record.seq <= replay.after) {
      return true;
    }
    return replay.deliver(record);
  };
  const stream = createReadStream2(replay.path, {
    encoding: "utf8",
    highWaterMark: REPLAY_READ_CHUNK_BYTES
  });
  let isClosed = false;
  stream.once("close", () => {
    isClosed = true;
  });
  replay.onCancel?.(() => {
    if (!stream.destroyed) {
      stream.destroy();
    }
  });
  let parts = [];
  let partial = "";
  try {
    for await (const chunk of stream) {
      if (!replay.current()) {
        return "stale";
      }
      if (!chunk.includes(`
`)) {
        parts.push(chunk);
        continue;
      }
      const newline = chunk.indexOf(`
`);
      const first = replayLine(partial + parts.join("") + chunk.slice(0, newline));
      if (typeof first === "boolean" ? !first : !await first) {
        return "stale";
      }
      parts = [];
      const lines = chunk.slice(newline + 1).split(`
`);
      partial = lines.pop() ?? "";
      for (const line of lines) {
        const next = replayLine(line);
        if (typeof next === "boolean" ? !next : !await next) {
          return "stale";
        }
      }
      if (!replay.current()) {
        return "stale";
      }
    }
    return replay.current() ? "done" : "stale";
  } catch {
    return replay.current() ? "failed" : "stale";
  } finally {
    if (!isClosed && !stream.closed) {
      const closed = new Promise((resolve) => stream.once("close", () => resolve()));
      stream.destroy();
      await closed;
    }
  }
}
async function replaySpoolFileRecordsFlow(replay) {
  let highest = replay.after;
  const sent = [];
  const outcome = await replaySpoolFileFlow({
    path: replay.path,
    after: replay.after,
    current: replay.current,
    onCancel: replay.onCancel,
    deliver: (record) => {
      if (record.seq <= highest || !replay.index.has(record.seq)) {
        return true;
      }
      const res = replay.deliver(record);
      if (typeof res === "boolean") {
        if (!res) {
          return false;
        }
        highest = record.seq;
        sent.push(record.seq);
        return true;
      }
      return res.then((ok) => {
        if (!ok) {
          return false;
        }
        highest = record.seq;
        sent.push(record.seq);
        return true;
      });
    }
  });
  if (outcome === "stale") {
    return { outcome, highest };
  }
  const owedAfter = Math.max(replay.after, replay.index.ackedThrough);
  const sentOwed = sent.filter((seq) => seq > owedAfter).length;
  return { outcome: sentOwed < replay.index.countAfter(owedAfter) ? "lost" : "done", highest };
}
async function waitAndReplaySpoolFileFlow(driver) {
  let cancelStep = () => {};
  const superseded = new Promise((resolve) => {
    driver.setCancel(() => {
      cancelStep();
      resolve();
    });
  });
  if (driver.file.index.lastSeq > Math.max(driver.fromSeq, driver.acked())) {
    const wait = driver.file.waitForWrites();
    cancelStep = wait.cancel;
    await wait.done;
    while (driver.reader.reading && driver.current() && driver.file.index.lastSeq > Math.max(driver.fromSeq, driver.acked())) {
      const waiting = driver.reader.waitForReader();
      cancelStep = waiting.cancel;
      await waiting.done;
    }
    if (!driver.current()) {
      return null;
    }
  }
  const after = Math.max(driver.fromSeq, driver.acked());
  const fileLast = driver.file.index.lastSeq;
  const file = fileLast > after ? await driver.reader.track(replaySpoolFileRecordsFlow({
    path: driver.path,
    after,
    index: driver.file.index,
    current: driver.current,
    deliver: driver.deliverFile,
    onCancel: (cancel) => {
      cancelStep = cancel;
    }
  }), superseded, { outcome: "stale", highest: after }) : { outcome: "done", highest: after };
  if (file.outcome === "lost" && driver.current()) {
    driver.onLost(fileLast);
  } else if (file.outcome !== "done" || !driver.current()) {
    return null;
  }
  return file.highest;
}
async function streamMemoryTail(stream) {
  let { after } = stream;
  let memory = stream.memory();
  let index = stream.head();
  let enteredLive = false;
  while (stream.current()) {
    if (memory !== stream.memory()) {
      memory = stream.memory();
      const at = memory.findIndex((record) => record.seq > after);
      index = at === -1 ? memory.length : at;
    }
    const head = stream.head();
    if (index < head) {
      index = head;
    }
    if (index >= memory.length) {
      const wait = stream.waitForMore();
      if (!enteredLive) {
        enteredLive = true;
        stream.onLive();
      }
      stream.onCaughtUp(after);
      if (!stream.current()) {
        return;
      }
      await wait;
      continue;
    }
    const record = memory[index];
    if (record.seq <= after) {
      index++;
      continue;
    }
    if (!await stream.waitForCredit(stream.costFor(record))) {
      return;
    }
    if (!stream.current()) {
      return;
    }
    if (memory !== stream.memory() || index < stream.head()) {
      continue;
    }
    const next = memory[index];
    if (!next || next.seq <= after) {
      index++;
      continue;
    }
    if (!await stream.consumeAndSend(next)) {
      return;
    }
    after = next.seq;
    index++;
  }
}
async function runSpoolFlowDelivery(driver) {
  const fileAfter = await waitAndReplaySpoolFileFlow(driver);
  if (fileAfter === null || !driver.current()) {
    return;
  }
  await streamMemoryTail({
    memory: () => driver.memory.records,
    head: () => driver.memory.head,
    after: fileAfter,
    current: driver.current,
    costFor: driver.costFor,
    waitForCredit: driver.waitForCredit,
    consumeAndSend: driver.consumeAndSend,
    waitForMore: () => driver.current() ? new Promise((resolve) => driver.setWake(resolve)) : Promise.resolve(),
    onLive: driver.onLive,
    onCaughtUp: driver.onCaughtUp
  });
}

import { createReadStream as createReadStream3 } from "node:fs";
var REPLAY_READ_CHUNK_BYTES2 = 64 * 1024;
async function replaySpoolFile(replay) {
  const replayLine = (line) => {
    if (line.length === 0 || !replay.current()) {
      return;
    }
    const record = parseSpoolRow(line);
    if (record && record.seq > replay.after) {
      replay.deliver(record);
    }
  };
  const stream = createReadStream3(replay.path, {
    encoding: "utf8",
    highWaterMark: REPLAY_READ_CHUNK_BYTES2
  });
  let parts = [];
  let partial = "";
  try {
    for await (const chunk of stream) {
      if (!replay.current()) {
        return "stale";
      }
      if (!chunk.includes(`
`)) {
        parts.push(chunk);
        continue;
      }
      const newline = chunk.indexOf(`
`);
      replayLine(partial + parts.join("") + chunk.slice(0, newline));
      parts = [];
      const lines = chunk.slice(newline + 1).split(`
`);
      partial = lines.pop() ?? "";
      for (const line of lines) {
        replayLine(line);
      }
      if (!replay.current()) {
        return "stale";
      }
      await replay.drained?.();
      if (!replay.current()) {
        return "stale";
      }
    }
    return replay.current() ? "done" : "stale";
  } catch {
    return replay.current() ? "failed" : "stale";
  } finally {
    if (!stream.closed) {
      const closed = new Promise((resolve) => stream.once("close", () => resolve()));
      stream.destroy();
      await closed;
    }
  }
}
async function replaySpoolFileRecords(replay) {
  let highest = replay.after;
  const sent = [];
  const outcome = await replaySpoolFile({
    path: replay.path,
    after: replay.after,
    current: replay.current,
    drained: replay.drained,
    deliver: (record) => {
      if (record.seq <= highest || !replay.index.has(record.seq)) {
        return;
      }
      highest = record.seq;
      sent.push(record.seq);
      replay.deliver(record);
    }
  });
  if (outcome === "stale") {
    return { outcome, highest };
  }
  const owedAfter = Math.max(replay.after, replay.index.ackedThrough);
  const sentOwed = sent.filter((seq) => seq > owedAfter).length;
  return { outcome: sentOwed < replay.index.countAfter(owedAfter) ? "lost" : "done", highest };
}
async function replayMemoryTail(replay) {
  let { after } = replay;
  let memory = replay.memory();
  let index = replay.head;
  while (true) {
    if (memory !== replay.memory()) {
      memory = replay.memory();
      const at = memory.findIndex((record) => record.seq > after);
      index = at === -1 ? memory.length : at;
    }
    if (index >= memory.length) {
      replay.caughtUp();
      return after;
    }
    const record = memory[index++];
    if (record.seq <= after) {
      continue;
    }
    replay.deliver(record);
    after = record.seq;
    if (!replay.current()) {
      return null;
    }
    await replay.drained?.();
    if (!replay.current()) {
      return null;
    }
  }
}
async function runSpoolLegacyAttach(replay) {
  let cancelStep = () => {};
  const superseded = new Promise((resolve) => {
    replay.setCancel(() => {
      cancelStep();
      resolve();
    });
  });
  if (replay.file.index.lastSeq > Math.max(replay.fromSeq, replay.acked())) {
    const wait = replay.file.waitForWrites();
    cancelStep = wait.cancel;
    await wait.done;
    while (replay.reader.reading && replay.current() && replay.file.index.lastSeq > Math.max(replay.fromSeq, replay.acked())) {
      const waiting = replay.reader.waitForReader();
      cancelStep = waiting.cancel;
      await waiting.done;
    }
    if (!replay.current()) {
      return replay.nextSeq() - 1;
    }
  }
  let after = Math.max(replay.fromSeq, replay.acked());
  const fileLast = replay.file.index.lastSeq;
  const file = fileLast > after ? await replay.reader.track(replaySpoolFileRecords({
    path: replay.path,
    after,
    index: replay.file.index,
    current: replay.current,
    deliver: replay.deliver,
    drained: replay.drained
  }), superseded, { outcome: "stale", highest: after }) : { outcome: "done", highest: after };
  if (file.outcome === "lost" && replay.current()) {
    replay.onLost(fileLast);
  } else if (file.outcome !== "done" || !replay.current()) {
    return replay.nextSeq() - 1;
  }
  after = file.highest;
  const tail = await replayMemoryTail({
    memory: () => replay.memory.records,
    head: replay.memory.head,
    after,
    current: replay.current,
    deliver: replay.deliver,
    drained: replay.drained,
    caughtUp: replay.onCaughtUp
  });
  return tail === null ? replay.nextSeq() - 1 : Math.min(tail, replay.nextSeq() - 1);
}

class ProviderRelaySpool extends ProviderRelaySpoolState {
  options;
  memory;
  file;
  reader = new SpoolReaderSlot;
  keptTail = new SpoolKeptTail;
  memoryCap;
  fileCap;
  constructor(options) {
    super();
    this.options = options;
    this.memoryCap = options.memoryCapBytes ?? RELAY_SPOOL_MEMORY_CAP_BYTES;
    this.memory = new SpoolMemory(this.memoryCap);
    this.file = new SpoolFile(options.path, {
      acked: () => this.acked,
      restore: (records) => {
        this.memory.merge(records);
        this.updatePressure();
      },
      pendingChanged: () => this.updatePressure()
    });
    this.fileCap = options.fileCapBytes ?? RELAY_SPOOL_FILE_CAP_BYTES;
  }
  beginCloseDrain() {
    const [held] = this.pressureState.pressure(this.pressureInput(), 0);
    this.closeDrainHeld = held;
  }
  exceedsCapBy(extraBytes) {
    const [held, cap] = this.pressureState.pressure(this.pressureInput(), 0);
    return held >= Math.max(cap, this.closeDrainHeld ?? 0) + extraBytes;
  }
  append(line, utf8Bytes = Buffer.byteLength(line, "utf8")) {
    const record = {
      seq: this.nextSeqValue++,
      line,
      bytes: utf8Bytes + RECORD_OVERHEAD_BYTES
    };
    if (this.mode === "detached" && !this.file.failed) {
      this.writeToFile(record);
    } else if (this.flowControlled) {
      this.memory.push(record);
      this.wakeDelivery();
    } else if (this.keepingLive) {
      this.writeToFile(record);
      this.options.deliver(record);
    } else {
      this.memory.push(record);
      if (this.mode === "attached") {
        this.options.deliver(record);
      }
    }
    this.updatePressure();
    return record;
  }
  ack(seq, keepFrom, held = false) {
    if (!Number.isSafeInteger(seq)) {
      return this.acked;
    }
    const through = Math.min(seq, this.nextSeqValue - 1);
    if (through < this.clientAcked) {
      return this.acked;
    }
    const clientAdvanced = through > this.clientAcked;
    const previouslyReleased = this.acked;
    this.clientAcked = through;
    this.keptTail.ackThrough(through);
    const floor = keepFrom !== undefined && Number.isSafeInteger(keepFrom) ? keepFrom : null;
    this.keeping = floor !== null;
    this.heldSpill = held && this.keeping ? this.heldSpill === "file" ? "file" : "memory" : "off";
    this.releaseThrough(floor === null ? through : Math.min(floor, through + 1) - 1);
    this.file.compactIfWasteful(this.fileCap);
    this.pressureState.onAck(this.clientAcked);
    this.updatePressure(previouslyReleased, clientAdvanced);
    return this.acked;
  }
  unacked = () => this.lostThrough > this.clientAcked ? null : this.keptTail.after(this.clientAcked, this.memory.after(this.clientAcked, 0) ?? []);
  get keepingLive() {
    return this.keeping && this.heldSpill === "file" && this.mode === "attached" && !this.file.failed;
  }
  spillMemory() {
    for (const record of this.memory.takeAll()) {
      this.file.failed ? this.memory.push(record) : this.writeToFile(record);
    }
  }
  releaseThrough(seq) {
    if (seq <= this.acked) {
      return;
    }
    this.acked = seq;
    this.memory.releaseThrough(seq, this.mode === "attached" && !this.flowControlled);
    if (this.drained) {
      this.options.onDrained?.();
    }
    this.file.index.ackThrough(this.acked);
    if (this.file.index.lastSeq > 0 && this.acked >= this.file.index.lastSeq) {
      this.retireFile();
    }
  }
  attach(fromSeq) {
    const generation = this.beginAttach(false);
    return runSpoolLegacyAttach({
      path: this.options.path,
      fromSeq,
      acked: () => this.acked,
      nextSeq: () => this.nextSeqValue,
      file: this.file,
      memory: this.memory,
      reader: this.reader,
      current: () => generation === this.attachGeneration && this.mode === "replaying" && !this.disposed,
      setCancel: (cancel) => void (this.cancelWait = cancel),
      deliver: this.options.deliver,
      drained: this.options.drained,
      onLost: (fileLast) => this.handleFileLost(fileLast),
      onCaughtUp: () => {
        this.mode = "attached";
        if (this.keepingLive) {
          this.spillMemory();
        }
        this.updatePressure();
      }
    });
  }
  beginFlowAttach() {
    return this.beginAttach(true);
  }
  runFlowDelivery(generation, fromSeq, hooks) {
    return runSpoolFlowDelivery({
      path: this.options.path,
      fromSeq,
      acked: () => this.acked,
      file: this.file,
      memory: this.memory,
      reader: this.reader,
      current: () => generation === this.attachGeneration && this.flowControlled && !this.disposed && hooks.isCurrent(),
      setCancel: (cancel) => void (this.cancelWait = cancel),
      setWake: (wake) => void (this.deliveryWake = wake),
      onLost: (fileLast) => this.handleFileLost(fileLast),
      onLive: () => {
        this.mode = "attached";
        this.updatePressure();
      },
      ...hooks
    });
  }
  wakeDelivery() {
    const wake = this.deliveryWake;
    this.deliveryWake = null;
    wake?.();
  }
  handleFileLost(fileLast) {
    this.lostThrough = Math.max(this.lostThrough, fileLast);
    this.retireFile();
    this.options.onFileLost?.();
  }
  beginAttach(flowControlled) {
    this.stopWaiting();
    const generation = ++this.attachGeneration;
    this.pressureState.resetForAttach(flowControlled, this.memory.bytes, this.memoryCap, Math.max(this.file.index.unackedBytes, this.file.pendingBytes), this.fileCap);
    this.flowControlled = flowControlled;
    this.mode = "replaying";
    this.heldSpill = "off";
    this.clientAcked = this.acked;
    this.updatePressure();
    return generation;
  }
  suspend() {
    this.clientAcked = this.acked;
    if (this.mode !== "detached") {
      this.mode = "replaying";
      this.flowControlled = false;
      this.attachGeneration++;
      this.stopWaiting();
    }
  }
  retireFile() {
    this.file.remove();
    this.reader.wake();
  }
  stopWaiting() {
    this.cancelWait?.();
    this.cancelWait = null;
    this.wakeDelivery();
  }
  detach() {
    if (this.mode === "detached") {
      return this.file.io;
    }
    this.mode = "detached";
    this.flowControlled = false;
    this.pressureState.resetForDetach();
    this.heldSpill = "off";
    this.attachGeneration++;
    this.stopWaiting();
    if (!this.file.failed) {
      this.spillMemory();
    }
    this.updatePressure();
    return this.file.io;
  }
  async dispose() {
    this.disposed = true;
    this.flowControlled = false;
    this.stopWaiting();
    this.memory.takeAll();
    await this.file.dispose();
  }
  closeHandle() {
    this.file.closeWhenIdle(() => this.mode === "detached");
  }
  updatePressure(previouslyReleased, clientAdvanced = false) {
    if (!this.flowControlled && this.heldSpill === "memory" && this.memory.bytes >= this.memoryCap && !this.file.failed) {
      this.heldSpill = "file";
      this.spillMemory();
    }
    const input = this.pressureInput();
    if (this.pressureState.shouldCutKept(input, this.keeping, this.clientAcked, this.acked)) {
      this.truncatedThrough = this.clientAcked;
      this.releaseThrough(this.clientAcked);
    }
    const wasPaused = this.pressureState.paused;
    const evaluated = this.pressureState.evaluate(input);
    const progressed = clientAdvanced || previouslyReleased !== undefined && this.acked > previouslyReleased;
    if (wasPaused && evaluated.paused && progressed) {
      this.options.onPausedAckProgress?.();
    }
    if (evaluated.ackWantedSeq !== null) {
      this.options.onAckWanted?.(evaluated.ackWantedSeq);
    }
    if (evaluated.pausedChanged) {
      this.options.onPressureChanged(evaluated.paused);
    }
  }
  pressureInput() {
    return {
      disposed: this.disposed,
      flowControlled: this.flowControlled,
      mode: this.mode,
      keepingLive: this.keepingLive,
      memory: this.memory,
      memoryCap: this.memoryCap,
      file: this.file,
      fileCap: this.fileCap,
      nextSeq: this.nextSeqValue,
      acked: this.acked,
      ackTargetSeq: this.options.ackTargetSeq?.() ?? this.nextSeqValue - 1
    };
  }
  writeToFile(record) {
    this.keptTail.wrote(record, this.keepingLive && record.seq > this.clientAcked);
    if (!this.file.write(record)) {
      this.memory.push(record);
    }
  }
}

var RELAY_FLOW_INITIAL_CREDIT_BYTES = 256 * 1024;
var RELAY_FLOW_MAX_IN_FLIGHT_BYTES = 512 * 1024;
var PROVIDER_RELAY_REQUEST_TYPES = new Set([
  "relaySpawn",
  "relayAttach",
  "relayWrite",
  "relayAck",
  "relayAcks",
  "relayClose",
  "relayList",
  "relayDetach"
]);
var TOOL_RELAY_FRONT_REQUIREMENT = "toolRelayFront";
var SUPPORTED_PROVIDER_RELAY_REQUIREMENTS = new Set([
  TOOL_RELAY_FRONT_REQUIREMENT
]);
var RELAY_WRITE_CHUNK_CHARS = 2 * 1024 * 1024;

var CURSOR_SHOW_SEQUENCE = "\x1B[?25h";
var CURSOR_VISIBILITY_PREFIX = CURSOR_SHOW_SEQUENCE.slice(0, -1);
function containsCursorVisibilityToggle(data) {
  let index = data.indexOf(CURSOR_VISIBILITY_PREFIX);
  while (index !== -1) {
    const final = data[index + CURSOR_VISIBILITY_PREFIX.length];
    if (final === "h" || final === "l") {
      return true;
    }
    index = data.indexOf(CURSOR_VISIBILITY_PREFIX, index + CURSOR_VISIBILITY_PREFIX.length);
  }
  return false;
}

var SYNCHRONIZED_OUTPUT_START_SEQUENCE = "\x1B[?2026h";
var SYNCHRONIZED_OUTPUT_END_SEQUENCE = "\x1B[?2026l";
var SYNCHRONIZED_OUTPUT_MARKER_TAIL_CHARS = SYNCHRONIZED_OUTPUT_START_SEQUENCE.length - 1;
function scanSynchronizedOutput(data, markerTail, wasActive, previousFrameTogglesCursor) {
  const scanData = markerTail ? `${markerTail}${data}` : data;
  const currentChunkStartIndex = scanData.length - data.length;
  let active = wasActive;
  let started = false;
  let ended = false;
  let unmatchedEnd = false;
  const trackCursorToggles = previousFrameTogglesCursor !== undefined;
  let frameContentIndex = 0;
  let activeFrameTogglesCursor = wasActive && previousFrameTogglesCursor === true;
  let endedFrameTogglesCursor = false;
  let startIndex = scanData.indexOf(SYNCHRONIZED_OUTPUT_START_SEQUENCE);
  let endIndex = scanData.indexOf(SYNCHRONIZED_OUTPUT_END_SEQUENCE);
  while (startIndex !== -1 || endIndex !== -1) {
    if (endIndex !== -1 && (startIndex === -1 || endIndex < startIndex)) {
      if (endIndex + SYNCHRONIZED_OUTPUT_END_SEQUENCE.length > currentChunkStartIndex) {
        ended = true;
        unmatchedEnd ||= !active;
        if (active && trackCursorToggles) {
          endedFrameTogglesCursor ||= activeFrameTogglesCursor || containsCursorVisibilityToggle(scanData.slice(frameContentIndex, endIndex));
        }
      }
      active = false;
      activeFrameTogglesCursor = false;
      endIndex = scanData.indexOf(SYNCHRONIZED_OUTPUT_END_SEQUENCE, endIndex + SYNCHRONIZED_OUTPUT_END_SEQUENCE.length);
      continue;
    }
    const contentIndex = startIndex + SYNCHRONIZED_OUTPUT_START_SEQUENCE.length;
    if (contentIndex > currentChunkStartIndex) {
      started = true;
    }
    if (!active) {
      frameContentIndex = contentIndex;
    }
    active = true;
    startIndex = scanData.indexOf(SYNCHRONIZED_OUTPUT_START_SEQUENCE, startIndex + SYNCHRONIZED_OUTPUT_START_SEQUENCE.length);
  }
  return {
    started,
    ended,
    unmatchedEnd,
    active,
    endedFrameTogglesCursor,
    activeFrameTogglesCursor: active && trackCursorToggles && (activeFrameTogglesCursor || containsCursorVisibilityToggle(scanData.slice(frameContentIndex))),
    markerTail: scanData.slice(-SYNCHRONIZED_OUTPUT_MARKER_TAIL_CHARS)
  };
}
function resolveSynchronizedOutputSafeSplit(data, limit, markerTail = "", wasActive = false) {
  if (data.length <= limit) {
    return data.length;
  }
  return resolveSynchronizedOutputWindowSplit(data, limit, markerTail, wasActive);
}
function resolveSynchronizedOutputWindowSplit(data, limit = data.length, markerTail = "", wasActive = false) {
  let candidate = limit;
  const guardStart = Math.max(0, limit - SYNCHRONIZED_OUTPUT_MARKER_TAIL_CHARS);
  const guardEnd = Math.max(0, Math.min(Math.trunc(limit), data.length) - 1);
  for (let index = guardEnd;index >= guardStart; index--) {
    if (data.charCodeAt(index) === 27) {
      candidate = index;
      break;
    }
  }
  if (!scanSynchronizedOutput(data.slice(0, candidate), markerTail, wasActive).active) {
    return candidate > 0 ? candidate : limit;
  }
  const lastClose = data.lastIndexOf(SYNCHRONIZED_OUTPUT_END_SEQUENCE, Math.max(0, candidate - SYNCHRONIZED_OUTPUT_END_SEQUENCE.length));
  if (lastClose === -1) {
    return candidate > 0 ? candidate : limit;
  }
  const aligned = lastClose + SYNCHRONIZED_OUTPUT_END_SEQUENCE.length;
  return aligned * 2 >= limit ? aligned : candidate > 0 ? candidate : limit;
}

var COPY_BLOCK_CODE_UNITS = 4 * 1024;

var MAX_UTF8_SCRATCH_BYTES = 1024 * 1024;
var utf8Encoder = new TextEncoder;
var utf8Scratch = new Uint8Array(0);

var MAX_ESCAPE_PREFIX_CHARS = 64 * 1024;

var NDJSON_MAX_LINE_BYTES = 16 * 1024 * 1024;
var REJECTED_LINE_PREFIX_MAX_BYTES = 64 * 1024;
var PAUSED_COMPLETE_RECORD_QUEUE_MAX_BYTES = 64 * 1024 * 1024;

class NdjsonLineTooLongError extends Error {
  lineBytes;
  maxLineBytes;
  constructor(lineBytes, maxLineBytes) {
    super(`NDJSON line exceeds max ${maxLineBytes} bytes (${lineBytes} bytes encoded)`);
    this.lineBytes = lineBytes;
    this.maxLineBytes = maxLineBytes;
    this.name = "NdjsonLineTooLongError";
  }
}
function encodeNdjson(msg, maxLineBytes = NDJSON_MAX_LINE_BYTES) {
  const line = JSON.stringify(msg);
  const lineBytes = Buffer.byteLength(line, "utf8");
  if (lineBytes > maxLineBytes) {
    throw new NdjsonLineTooLongError(lineBytes, maxLineBytes);
  }
  return `${line}
`;
}

var BINARY_STREAM_FRAMING = "binary-v1";
var EVENT_FRAME = 1;
var DATA_FRAME = 2;
var FRAME_HEADER_BYTES = 5;
var DATA_META_LENGTH_BYTES = 2;
var MAX_DATA_META_BYTES = 65535;
var BINARY_STREAM_MAX_FRAME_BYTES = NDJSON_MAX_LINE_BYTES;
function encodeBinaryStreamEventFrame(event) {
  return encodeBinaryStreamJsonFrame(JSON.stringify(event));
}
function encodeBinaryStreamJsonFrame(json) {
  const bodyBytes = Buffer.byteLength(json, "utf8");
  const frame = Buffer.allocUnsafe(FRAME_HEADER_BYTES + bodyBytes);
  frame[0] = EVENT_FRAME;
  frame.writeUInt32BE(bodyBytes, 1);
  frame.write(json, FRAME_HEADER_BYTES, "utf8");
  return frame;
}
function encodeDataMeta(sessionId, payload) {
  return JSON.stringify({ type: "event", event: "data", sessionId, payload });
}
function binaryStreamDataFrameOverheadBytes(sessionId, payload) {
  return FRAME_HEADER_BYTES + DATA_META_LENGTH_BYTES + Buffer.byteLength(encodeDataMeta(sessionId, payload), "utf8");
}
function encodeBinaryStreamDataFrame(sessionId, data, payload = {}, maxFrameBytes = Number.POSITIVE_INFINITY) {
  if (!data.isWellFormed()) {
    const json = JSON.stringify({
      type: "event",
      event: "data",
      sessionId,
      payload: {
        seq: payload.seq,
        rawLength: payload.rawLength,
        sequenceChars: payload.sequenceChars,
        transformed: payload.transformed,
        data
      }
    });
    return FRAME_HEADER_BYTES + Buffer.byteLength(json, "utf8") <= maxFrameBytes ? encodeBinaryStreamJsonFrame(json) : null;
  }
  const meta = encodeDataMeta(sessionId, payload);
  const metaBytes = Buffer.byteLength(meta, "utf8");
  if (metaBytes > MAX_DATA_META_BYTES) {
    throw new RangeError(`Stream data frame metadata exceeds ${MAX_DATA_META_BYTES} bytes`);
  }
  const dataBytes = Buffer.byteLength(data, "utf8");
  const bodyBytes = DATA_META_LENGTH_BYTES + metaBytes + dataBytes;
  if (FRAME_HEADER_BYTES + bodyBytes > maxFrameBytes) {
    return null;
  }
  const frame = Buffer.allocUnsafe(FRAME_HEADER_BYTES + bodyBytes);
  frame[0] = DATA_FRAME;
  frame.writeUInt32BE(bodyBytes, 1);
  frame.writeUInt16BE(metaBytes, FRAME_HEADER_BYTES);
  const metaOffset = FRAME_HEADER_BYTES + DATA_META_LENGTH_BYTES;
  frame.write(meta, metaOffset, "utf8");
  frame.write(data, metaOffset + metaBytes, "utf8");
  return frame;
}
var RELAY_LINE_EVENTS = new Set(["relayData", "relayPending", "relayInitialize", "relayKept"]);
function encodeBinaryRelayLineFrame(relayId, event, payload, line) {
  if (!line.isWellFormed()) {
    return null;
  }
  const meta = JSON.stringify({ type: "event", event, sessionId: relayId, payload });
  const metaBytes = Buffer.byteLength(meta, "utf8");
  const lineBytes = Buffer.byteLength(line, "utf8");
  const bodyBytes = DATA_META_LENGTH_BYTES + metaBytes + lineBytes;
  if (metaBytes > MAX_DATA_META_BYTES || bodyBytes > BINARY_STREAM_MAX_FRAME_BYTES) {
    return null;
  }
  const frame = Buffer.allocUnsafe(FRAME_HEADER_BYTES + bodyBytes);
  frame[0] = DATA_FRAME;
  frame.writeUInt32BE(bodyBytes, 1);
  frame.writeUInt16BE(metaBytes, FRAME_HEADER_BYTES);
  const metaOffset = FRAME_HEADER_BYTES + DATA_META_LENGTH_BYTES;
  frame.write(meta, metaOffset, "utf8");
  frame.write(line, metaOffset + metaBytes, "utf8");
  return frame;
}

function encodeStreamDataEvent(sessionId, data, rawLength, seq, transformed) {
  return encodeNdjson({
    type: "event",
    event: "data",
    sessionId,
    payload: {
      data,
      seq,
      rawLength,
      sequenceChars: rawLength,
      transformed: transformed ? true : undefined
    }
  });
}
function streamDataEventLineBytes(sessionId, data, rawLength) {
  return Buffer.byteLength(encodeStreamDataEvent(sessionId, data, rawLength), "utf8");
}
function isHighSurrogate(value) {
  return value >= 55296 && value <= 56319;
}
function isLowSurrogate(value) {
  return value >= 56320 && value <= 57343;
}
function clampToSafeBulkWriteSplitIndex(value, end) {
  return Math.max(1, clampToSafeSplitIndex(value, 0, resolveSynchronizedOutputSafeSplit(value, end)));
}
function clampToSafeSplitIndex(value, start, end) {
  if (end <= start || end >= value.length) {
    return end;
  }
  const prev = value.charCodeAt(end - 1);
  const next = value.charCodeAt(end);
  return isHighSurrogate(prev) && isLowSurrogate(next) ? end - 1 : end;
}
function nextSafeSplitIndex(value, start) {
  const next = Math.min(value.length, start + 1);
  if (next < value.length && isHighSurrogate(value.charCodeAt(start)) && isLowSurrogate(value.charCodeAt(next))) {
    return next + 1;
  }
  return next;
}
function splitStreamDataForNdjson(sessionId, data, maxLineBytes, sequenceChars) {
  if (streamDataEventLineBytes(sessionId, data, sequenceChars) <= maxLineBytes) {
    return [data];
  }
  return splitOversizedStreamDataForNdjson(sessionId, data, maxLineBytes, sequenceChars);
}
function splitOversizedStreamDataForNdjson(sessionId, data, maxLineBytes, sequenceChars) {
  const chunks = [];
  let start = 0;
  while (start < data.length) {
    let low = start + 1;
    let high = data.length;
    let best = start;
    while (low <= high) {
      const rawMid = Math.floor((low + high) / 2);
      const mid = clampToSafeSplitIndex(data, start, rawMid);
      if (mid <= start) {
        low = rawMid + 1;
        continue;
      }
      if (streamDataEventLineBytes(sessionId, data.slice(start, mid), sequenceChars) <= maxLineBytes) {
        best = mid;
        low = rawMid + 1;
      } else {
        high = rawMid - 1;
      }
    }
    const end = best > start ? best : nextSafeSplitIndex(data, start);
    chunks.push(data.slice(start, end));
    start = end;
  }
  return chunks;
}
function dataPayloadMeta(rawLength, seq, transformed) {
  return {
    seq,
    rawLength,
    sequenceChars: rawLength,
    transformed: transformed ? true : undefined
  };
}
function writeBinaryStreamDataEvents(streamSocket, sessionId, data, maxFrameBytes, rawLength, seq, transformed) {
  const explicitRawLength = rawLength === data.length ? undefined : rawLength;
  if (transformed) {
    streamSocket.write(encodeBinaryStreamDataFrame(sessionId, data, dataPayloadMeta(rawLength, seq, true)));
    return;
  }
  const carriesMetadata = explicitRawLength !== undefined || seq !== undefined;
  const whole = encodeBinaryStreamDataFrame(sessionId, data, dataPayloadMeta(explicitRawLength === 0 ? 0 : carriesMetadata ? data.length : undefined, seq, false), maxFrameBytes);
  if (whole !== null) {
    streamSocket.write(whole);
    return;
  }
  const worstCaseOverhead = binaryStreamDataFrameOverheadBytes(sessionId, carriesMetadata ? dataPayloadMeta(Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER, false) : {});
  const dataBudgetBytes = Math.max(3, maxFrameBytes - worstCaseOverhead);
  const jsonChunks = data.isWellFormed() ? undefined : splitStreamDataForNdjson(sessionId, data, Math.max(1, maxFrameBytes - 96), explicitRawLength);
  const chunkChars = Math.max(1, Math.floor(dataBudgetBytes / 3));
  let chunkIndex = 0;
  let start = 0;
  do {
    const end = jsonChunks ? start + jsonChunks[chunkIndex++].length : Math.max(nextSafeSplitIndex(data, start), clampToSafeSplitIndex(data, start, Math.min(data.length, start + chunkChars)));
    const chunk = data.slice(start, end);
    start = end;
    const chunkEndSeq = seq === undefined ? undefined : seq - (data.length - start);
    const chunkRawLength = explicitRawLength === 0 ? 0 : carriesMetadata ? chunk.length : undefined;
    streamSocket.write(encodeBinaryStreamDataFrame(sessionId, chunk, dataPayloadMeta(chunkRawLength, chunkEndSeq, false)));
  } while (start < data.length);
}
function writeStreamDataEvents(streamSocket, sessionId, data, maxLineBytes, rawLength = data.length, seq, transformed = false) {
  const explicitRawLength = rawLength === data.length ? undefined : rawLength;
  if (transformed) {
    streamSocket.write(encodeStreamDataEvent(sessionId, data, rawLength, seq, true));
    return;
  }
  const carriesMetadata = explicitRawLength !== undefined || seq !== undefined;
  const wholeRawLength = explicitRawLength === 0 ? 0 : carriesMetadata ? data.length : undefined;
  const wholeLine = encodeStreamDataEvent(sessionId, data, wholeRawLength, seq);
  if (wholeLine.length * 3 <= maxLineBytes || Buffer.byteLength(wholeLine, "utf8") <= maxLineBytes) {
    streamSocket.write(wholeLine);
    return;
  }
  const chunks = carriesMetadata ? splitOversizedStreamDataForNdjson(sessionId, data, Math.max(1, maxLineBytes - 96), explicitRawLength) : splitOversizedStreamDataForNdjson(sessionId, data, maxLineBytes);
  let consumed = 0;
  for (const chunk of chunks) {
    consumed += chunk.length;
    const chunkEndSeq = seq === undefined ? undefined : seq - (data.length - consumed);
    const chunkRawLength = explicitRawLength === 0 ? 0 : carriesMetadata ? chunk.length : undefined;
    streamSocket.write(encodeStreamDataEvent(sessionId, chunk, chunkRawLength, chunkEndSeq));
  }
}
var NDJSON_STREAM_FRAMES = {
  control: (event) => encodeNdjson(event),
  noop: (sessionId) => encodeStreamDataEvent(sessionId, ""),
  data: writeStreamDataEvents
};
var BINARY_STREAM_FRAMES = {
  control: (event) => encodeBinaryStreamEventFrame(event),
  noop: (sessionId) => encodeBinaryStreamDataFrame(sessionId, ""),
  data: (streamSocket, sessionId, data, maxLineBytes, rawLength = data.length, seq, transformed) => writeBinaryStreamDataEvents(streamSocket, sessionId, data, maxLineBytes, rawLength, seq, transformed === true)
};
function streamFramesFor(framing = "ndjson") {
  return framing === BINARY_STREAM_FRAMING ? BINARY_STREAM_FRAMES : NDJSON_STREAM_FRAMES;
}

class DaemonProtocolError extends Error {
  constructor(message) {
    super(message);
    this.name = "DaemonProtocolError";
  }
}

var ERROR_MESSAGES = {
  relay_not_found: "Relay not found",
  relay_not_attached: "Relay not attached to this client",
  relay_input_full: "Relay input is full",
  relay_spawn_unproven: "Provider relay started but its exit is unproven"
};

class ProviderRelayError extends DaemonProtocolError {
  relayErrorCode;
  constructor(relayErrorCode, message = ERROR_MESSAGES[relayErrorCode]) {
    super(message);
    this.relayErrorCode = relayErrorCode;
  }
}

var isHighSurrogate2 = (code) => code >= 55296 && code <= 56319;
var MAX_QUEUED_INPUT_BYTES = 16 * 1024 * 1024;

class ProviderRelayInput {
  stdin;
  carry = "";
  lineEnded = true;
  constructor(stdin) {
    this.stdin = stdin;
  }
  take(chunk) {
    const joined = this.carry + chunk;
    const split = isHighSurrogate2(joined.charCodeAt(joined.length - 1));
    const data = split ? joined.slice(0, -1) : joined;
    if (this.stdin.writableLength + Buffer.byteLength(data) > MAX_QUEUED_INPUT_BYTES) {
      throw new ProviderRelayError("relay_input_full");
    }
    this.carry = split ? joined.slice(-1) : "";
    return data;
  }
  write(data, callback) {
    this.lineEnded = data.length > 0 ? data.endsWith(`
`) : this.lineEnded;
    this.stdin.write(data, callback);
  }
  writeLine(line) {
    this.stdin.write(this.lineEnded ? line : `
${line}`, () => {});
    this.carry = "";
    this.lineEnded = true;
    return true;
  }
  flush() {
    if (this.carry) {
      this.stdin.write(this.carry);
      this.carry = "";
    }
  }
}

var EVENT_PIECE_CHARS = 1024 * 1024;
var RELAY_ACK_NUDGE_MS = 2000;
var RELAY_ACK_NUDGE_MAX_MS = 30000;
var RELAY_ACK_UNCHANGED_ASKS = 6;
function pieceEnd(line, offset) {
  const end = Math.min(offset + EVENT_PIECE_CHARS, line.length);
  return end < line.length && isHighSurrogate2(line.charCodeAt(end - 1)) ? end - 1 : end;
}
var RELAY_CHARS_PER_DRAIN = 32 * 1024;
var NO_BYTES = new Uint8Array(0);

class ProviderRelayAttachment {
  clientId;
  stream;
  relayId;
  onClose;
  waits = new Set;
  released = false;
  charsSinceDrain = 0;
  constructor(clientId, stream, relayId, onClose) {
    this.clientId = clientId;
    this.stream = stream;
    this.relayId = relayId;
    this.onClose = onClose;
    stream.socket.once("close", onClose);
  }
  get active() {
    return !this.released;
  }
  nudge = null;
  paused = false;
  asked = null;
  onDrain = null;
  release() {
    if (this.released) {
      return;
    }
    this.released = true;
    this.whilePaused(false, () => null);
    this.stream.socket.off("close", this.onClose);
    for (const settle of this.waits) {
      settle();
    }
  }
  send(event) {
    const { socket, framing, attachmentId } = this.stream;
    if (this.released || socket.destroyed) {
      return false;
    }
    const payload = attachmentId === undefined ? event.payload : { ...event.payload, attachmentId };
    socket.write(streamFramesFor(framing).control({ ...event, payload }));
    return true;
  }
  sendLine(event, { seq, line }) {
    let offset = 0;
    do {
      const end = pieceEnd(line, offset);
      this.sendPiece(event, seq, line.slice(offset, end), end < line.length);
      offset = end;
    } while (offset < line.length);
  }
  async sendPieces(event, seq, line) {
    let offset = 0;
    do {
      const end = pieceEnd(line, offset);
      this.sendPiece(event, seq, line.slice(offset, end), end < line.length);
      offset = end;
      await this.drained();
      if (this.released) {
        return false;
      }
    } while (offset < line.length);
    return true;
  }
  async sendPreamble(initializeResult, kept, pending) {
    return (initializeResult === null || await this.sendPieces("relayInitialize", 0, initializeResult)) && await this.sendRecords("relayKept", kept) && await this.sendRecords("relayPending", pending);
  }
  async sendRecords(event, records) {
    for (const { seq, line } of records) {
      if (!await this.sendPieces(event, seq, line)) {
        return false;
      }
    }
    return true;
  }
  whilePaused(paused, askedSeq, delayMs = RELAY_ACK_NUDGE_MS) {
    if (!paused || this.released) {
      this.paused = false;
      this.asked = null;
      if (this.nudge) {
        clearTimeout(this.nudge);
        this.nudge = null;
      }
      if (this.onDrain) {
        this.stream.socket.off("drain", this.onDrain);
        this.onDrain = null;
      }
      return;
    }
    const pending = askedSeq();
    if (!this.paused) {
      this.paused = true;
      if (this.asked?.seq !== pending) {
        this.asked = null;
      }
    }
    if (this.nudge || this.onDrain || pending === null || this.askedOut(pending)) {
      return;
    }
    this.nudge = setTimeout(() => {
      this.nudge = null;
      const next = Math.min(delayMs * 2, RELAY_ACK_NUDGE_MAX_MS);
      if (this.stream.socket.writableNeedDrain === true) {
        this.onDrain = () => {
          this.onDrain = null;
          const seq = askedSeq();
          if (seq !== null) {
            this.askForAck(seq);
          }
          this.whilePaused(true, askedSeq, RELAY_ACK_NUDGE_MAX_MS);
        };
        this.stream.socket.once("drain", this.onDrain);
        return;
      }
      const seq = askedSeq();
      if (seq !== null) {
        this.askForAck(seq);
      }
      this.whilePaused(true, askedSeq, next);
    }, delayMs);
    this.nudge.unref?.();
  }
  askedOut(seq) {
    return this.asked !== null && (this.paused || this.asked.seq === seq) && this.asked.times >= RELAY_ACK_UNCHANGED_ASKS;
  }
  rearmPausedAsks(askedSeq) {
    this.whilePaused(false, askedSeq);
    this.whilePaused(true, askedSeq);
  }
  askForAck(seq) {
    if (this.askedOut(seq)) {
      return;
    }
    const previous = this.asked;
    const sameWindow = this.paused || previous?.seq === seq;
    this.asked = { seq, times: (sameWindow ? previous?.times ?? 0 : 0) + 1 };
    this.send({ type: "event", event: "relayAckWanted", sessionId: this.relayId, payload: { seq } });
  }
  sendPiece(event, seq, piece, more) {
    const { socket, framing } = this.stream;
    if (this.released || socket.destroyed) {
      return;
    }
    this.charsSinceDrain += piece.length;
    const payload = {
      seq,
      ...more ? { more: true } : {},
      ...this.stream.attachmentId === undefined ? {} : { attachmentId: this.stream.attachmentId }
    };
    const frame = framing === BINARY_STREAM_FRAMING ? encodeBinaryRelayLineFrame(this.relayId, event, payload, piece) : null;
    socket.write(frame ?? streamFramesFor(framing).control({
      type: "event",
      event,
      sessionId: this.relayId,
      payload: { ...payload, line: piece }
    }));
  }
  drained() {
    const { socket } = this.stream;
    if (this.released || !socket.writableNeedDrain || socket.destroyed) {
      this.charsSinceDrain = 0;
      return Promise.resolve();
    }
    if (this.charsSinceDrain < RELAY_CHARS_PER_DRAIN) {
      return Promise.resolve();
    }
    this.charsSinceDrain = 0;
    return new Promise((resolve) => {
      const done = () => {
        socket.off("drain", done);
        socket.off("close", done);
        this.waits.delete(done);
        resolve();
      };
      this.waits.add(done);
      socket.once("drain", done);
      socket.once("close", done);
      socket.write(NO_BYTES, done);
    });
  }
}

function ignoreProviderTransportError() {}
function detachInheritedReadable(stream) {
  stream.off("error", ignoreProviderTransportError);
  stream.on("error", ignoreProviderTransportError);
  if ("unref" in stream && typeof stream.unref === "function") {
    stream.unref();
  }
  if (!stream.destroyed && !stream.readableEnded) {
    stream.resume();
  }
}

function jsonProperty(value, key) {
  return typeof value === "object" && value !== null ? Object.getOwnPropertyDescriptor(value, key)?.value : undefined;
}

var MAX_GROUP_TASKS = 1024;
var MAX_ROSTER_JSON_BYTES = 256 * 1024;
var KEY_SEPARATOR = "\x00";
var UNACCOUNTED_GROUP = "unaccounted-work";
function providerRelayWorkKey(parts) {
  return parts.join(KEY_SEPARATOR);
}
function at(value, path) {
  let current = value;
  for (const part of path) {
    current = jsonProperty(current, part);
  }
  return current;
}
function rosterTasks(value, path) {
  if (path.length === 0) {
    return Array.isArray(value) ? value : null;
  }
  let current = value;
  let parsedString = false;
  for (let i = 0;i < path.length; i += 1) {
    current = jsonProperty(current, path[i]);
    if (i < path.length - 1) {
      if (current === undefined || current === null || current === "") {
        return [];
      }
      if (typeof current === "string") {
        if (parsedString || current.length > MAX_ROSTER_JSON_BYTES || Buffer.byteLength(current, "utf8") > MAX_ROSTER_JSON_BYTES) {
          return null;
        }
        try {
          current = JSON.parse(current);
        } catch {
          return null;
        }
        if (typeof current !== "object" || current === null || Array.isArray(current)) {
          return null;
        }
        parsedString = true;
      }
    }
  }
  if (parsedString && current === undefined) {
    return [];
  }
  return Array.isArray(current) ? current : null;
}
function keyOf(value, key) {
  const parts = [];
  for (const alternatives of key) {
    const found = alternatives.map((path) => at(value, path)).find((part) => typeof part === "string" || typeof part === "number");
    if (found === undefined) {
      return null;
    }
    parts.push(String(found));
  }
  return providerRelayWorkKey(parts);
}
var ENVELOPE_SCAN_CHARS2 = 4096;
var ENVELOPE_MAX_FIELDS2 = 32;
var ENVELOPE_SCAN_OPTIONS = {
  stopAtContainer: true,
  maxFields: ENVELOPE_MAX_FIELDS2
};
function scannedName(line) {
  const prefix = line.length > ENVELOPE_SCAN_CHARS2 ? line.slice(0, ENVELOPE_SCAN_CHARS2) : line;
  const { properties, complete, containerKey } = leadingJsonEnvelope(prefix, ENVELOPE_SCAN_OPTIONS);
  let methodSeen = false;
  let methodValue;
  let typeSeen = false;
  let typeValue;
  for (let i = 0;i < properties.length; i += 1) {
    const property = properties[i];
    if (property.key === "method") {
      if (methodSeen) {
        return;
      }
      methodSeen = true;
      methodValue = property.value;
    } else if (property.key === "type") {
      if (typeSeen) {
        return;
      }
      typeSeen = true;
      typeValue = property.value;
    }
  }
  if (methodSeen && typeof methodValue === "string") {
    return methodValue;
  }
  if (typeSeen && typeof typeValue === "string") {
    return typeValue;
  }
  if (methodSeen || typeSeen || !complete) {
    return;
  }
  const reply = (containerKey === "result" || containerKey === "error") && properties.some(({ key, value }) => key === "id" || key === "jsonrpc" && value === "2.0");
  return containerKey === undefined || reply ? null : undefined;
}
function isProviderRelayKeptLine(line, forgettable) {
  const prefix = line.length > ENVELOPE_SCAN_CHARS2 ? line.slice(0, ENVELOPE_SCAN_CHARS2) : line;
  const { properties } = leadingJsonEnvelope(prefix, ENVELOPE_SCAN_OPTIONS);
  for (const { key, value } of properties) {
    if (key === "method" || key === "type") {
      return typeof value !== "string" || !forgettable.has(value);
    }
    if (key === "result" || key === "error") {
      return false;
    }
  }
  return true;
}
var QUIET_MAX_CHARS = 256;
function isProviderRelayQuietLine(line, names) {
  if (names.size === 0 || line.length > QUIET_MAX_CHARS) {
    return false;
  }
  const name = scannedName(line);
  return typeof name === "string" && names.has(name);
}
function hidingEscape(values) {
  const chars = new Set(values.join(""));
  if (chars.size === 0) {
    return null;
  }
  const codes = [...chars].map((char) => char.charCodeAt(0).toString(16).padStart(2, "0"));
  const solidus = chars.has("/") ? "|\\\\/" : "";
  return new RegExp(`\\\\u00(?:${codes.join("|")})${solidus}`, "i");
}

class ProviderRelayWorkReader {
  markers;
  needles;
  anyHiding;
  endableGroups;
  constructor(markers) {
    this.markers = markers;
    this.endableGroups = new Set(markers.flatMap((marker) => marker.effect === "start" ? [] : [marker.group]));
    this.anyHiding = hidingEscape(markers.flatMap((marker) => (marker.when ?? []).filter((test) => !test.not).map((t) => t.is)));
    this.needles = markers.map((marker) => {
      const values = (marker.when ?? []).filter((test) => !test.not).map((test) => test.is);
      return {
        name: marker.name,
        quoted: JSON.stringify(marker.name),
        values: values.map((value) => JSON.stringify(value)),
        hiding: hidingEscape(values)
      };
    });
  }
  mayMatch(line, carried) {
    const scanned = scannedName(line);
    if (scanned === null) {
      return false;
    }
    let hides;
    const needles = this.needles;
    for (let i = 0;i < needles.length; i += 1) {
      if (carried && this.markers[i].effect === "start") {
        continue;
      }
      const marker = needles[i];
      if (scanned === undefined ? !line.includes(marker.quoted) : marker.name !== scanned) {
        continue;
      }
      const values = marker.values;
      let allValuesPresent = true;
      for (let j = 0;j < values.length; j += 1) {
        if (!line.includes(values[j])) {
          allValuesPresent = false;
          break;
        }
      }
      if (allValuesPresent) {
        return true;
      }
      if (marker.hiding !== null && (hides ??= this.anyHiding?.test(line) === true) && marker.hiding.test(line)) {
        return true;
      }
    }
    return false;
  }
  endable(open, endable = true) {
    return Object.fromEntries(Object.entries(open).filter(([group]) => this.endableGroups.has(group) === endable));
  }
  hasEndable(work) {
    return work.hasOpenIn(this.endableGroups);
  }
  read(line, scope) {
    if (!this.mayMatch(line, scope === "carried")) {
      return [];
    }
    let value;
    try {
      value = JSON.parse(line);
    } catch {
      return [];
    }
    return this.readValue(value, scope);
  }
  readValue(value, scope) {
    if (typeof value !== "object" || value === null) {
      return [];
    }
    const method = jsonProperty(value, "method");
    const type = jsonProperty(value, "type");
    const name = typeof method === "string" ? method : typeof type === "string" ? type : null;
    const changes = [];
    for (let i = 0;i < this.markers.length; i += 1) {
      const marker = this.markers[i];
      if (marker.name !== name || scope === "carried" && marker.effect === "start") {
        continue;
      }
      const when = marker.when;
      if (when !== undefined) {
        let matched = true;
        for (let j = 0;j < when.length; j += 1) {
          if (!holds(value, when[j])) {
            matched = false;
            break;
          }
        }
        if (!matched) {
          continue;
        }
      }
      if (marker.effect === "roster") {
        const tasks = rosterTasks(value, marker.list ?? []);
        if (tasks !== null) {
          const keys = tasks.flatMap((task) => keyOf(task, marker.key) ?? []);
          changes.push({ group: marker.group, effect: "roster", keys });
        }
        continue;
      }
      const key = keyOf(value, marker.key);
      if (key !== null) {
        changes.push({ group: marker.group, effect: marker.effect, key });
      }
    }
    return changes;
  }
}
function holds(value, test) {
  return at(value, test.path) === test.is !== (test.not === true);
}

class ProviderRelayOpenWork {
  groups = new Map;
  ended = new Map;
  overflowed = false;
  constructor(open) {
    for (const [group, keys] of Object.entries(open)) {
      this.groups.set(group, new Set(keys.map(providerRelayWorkKey)));
    }
  }
  get busy() {
    return this.overflowed || this.knownBusy;
  }
  get knownBusy() {
    return this.hasOpenIn();
  }
  hasOpenIn(groups) {
    for (const [group, tasks] of this.groups) {
      if (tasks.size > 0 && (!groups || groups.has(group))) {
        return true;
      }
    }
    return false;
  }
  openOutside(group, awaitingStart) {
    for (const [name, tasks] of this.groups) {
      if (name === group) {
        continue;
      }
      for (const key of tasks) {
        if (!awaitingStart(key.slice(key.lastIndexOf(KEY_SEPARATOR) + 1))) {
          return true;
        }
      }
    }
    return false;
  }
  keys(handed = false) {
    const open = {};
    for (const [group, tasks] of this.groups) {
      open[group] = [...tasks].map((key) => key.split(KEY_SEPARATOR));
    }
    if (this.overflowed && !handed) {
      open[UNACCOUNTED_GROUP] = [["unaccounted"]];
    }
    return open;
  }
  endedKeys() {
    const ended = {};
    for (const [group, tasks] of this.ended) {
      ended[group] = [...tasks].map((key) => key.split(KEY_SEPARATOR));
    }
    return this.ended.size > 0 ? ended : null;
  }
  get unaccounted() {
    return this.overflowed;
  }
  overflow() {
    this.overflowed = true;
  }
  apply(change) {
    const tasks = this.groups.get(change.group) ?? new Set;
    this.groups.set(change.group, tasks);
    const ended = this.ended.get(change.group) ?? new Set;
    const end = (key) => {
      tasks.delete(key);
      if (ended.size < MAX_GROUP_TASKS) {
        ended.add(key);
        this.ended.set(change.group, ended);
      }
    };
    if (change.effect === "roster") {
      const next = new Set(change.keys);
      [...tasks].filter((key) => !next.has(key)).forEach(end);
      next.forEach((key) => tasks.add(key));
    } else if (change.effect === "start") {
      tasks.add(change.key);
      ended.delete(change.key);
    } else {
      const under = change.key + KEY_SEPARATOR;
      [...tasks].filter((key) => key === change.key || key.startsWith(under)).forEach(end);
    }
    if (tasks.size > MAX_GROUP_TASKS) {
      this.overflowed = true;
    }
  }
}

class PrioritySemaphore {
  available;
  buckets = new Map;
  dynamic = new Set;
  sequence = 0;
  queued = 0;
  constructor(concurrency) {
    this.available = concurrency;
  }
  get pendingCount() {
    return this.queued;
  }
  acquire(priority, signal) {
    if (signal?.aborted) {
      return Promise.reject(signal.reason);
    }
    if (this.available > 0) {
      this.available--;
      return Promise.resolve(this.permit());
    }
    return new Promise((resolve, reject) => {
      const waiter = {
        priority,
        sequence: this.sequence++,
        resolve,
        signal,
        onAbort: undefined,
        previous: undefined,
        next: undefined
      };
      if (typeof priority === "number") {
        let bucket = this.buckets.get(priority);
        if (!bucket) {
          bucket = { first: undefined, last: undefined };
          this.buckets.set(priority, bucket);
        }
        waiter.previous = bucket.last;
        if (bucket.last) {
          bucket.last.next = waiter;
        } else {
          bucket.first = waiter;
        }
        bucket.last = waiter;
      } else {
        this.dynamic.add(waiter);
      }
      this.queued++;
      if (signal) {
        waiter.onAbort = () => {
          this.remove(waiter);
          reject(signal.reason);
        };
        signal.addEventListener("abort", waiter.onAbort, { once: true });
      }
    });
  }
  permit() {
    let released = false;
    return () => {
      if (!released) {
        released = true;
        this.release();
      }
    };
  }
  remove(waiter) {
    if (typeof waiter.priority === "number") {
      const bucket = this.buckets.get(waiter.priority);
      if (bucket) {
        if (waiter.previous) {
          waiter.previous.next = waiter.next;
        } else {
          bucket.first = waiter.next;
        }
        if (waiter.next) {
          waiter.next.previous = waiter.previous;
        } else {
          bucket.last = waiter.previous;
        }
        if (!bucket.first) {
          this.buckets.delete(waiter.priority);
        }
      }
    } else {
      this.dynamic.delete(waiter);
    }
    waiter.previous = waiter.next = undefined;
    if (waiter.signal && waiter.onAbort) {
      waiter.signal.removeEventListener("abort", waiter.onAbort);
    }
    this.queued--;
  }
  release() {
    let best;
    let bestRank = Infinity;
    const consider = (waiter, rank) => {
      if (!best || rank < bestRank || rank === bestRank && waiter.sequence < best.sequence) {
        best = waiter;
        bestRank = rank;
      }
    };
    for (const [priority, bucket] of this.buckets) {
      if (bucket.first) {
        consider(bucket.first, priority);
      }
    }
    for (const waiter of this.dynamic) {
      if (typeof waiter.priority === "function") {
        consider(waiter, waiter.priority());
      }
    }
    if (!best) {
      this.available++;
      return;
    }
    this.remove(best);
    best.resolve(this.permit());
  }
}

var PROVIDER_RELAY_TURN_GROUP = "turn";
var jobReadSlots = new PrioritySemaphore(8);

class ProviderRelayIdleStop {
  host;
  policy = null;
  reader = null;
  work = null;
  carried = null;
  carriedTracked = false;
  handed = null;
  ended = null;
  armed = false;
  lastPending = 0;
  waitingForLine = false;
  lastActivityAt = Date.now();
  timer = null;
  quietNames = new Set;
  forgettable = null;
  keptUnread = false;
  constructor(host) {
    this.host = host;
  }
  static forRelay(relay, options, unacked) {
    return new ProviderRelayIdleStop({
      attached: () => relay.attachedClientId !== null,
      live: () => relay.live,
      pendingCount: () => relay.pending.size + relay.pending.working.size,
      askingCount: () => relay.pending.size,
      awaitingStart: (itemId) => relay.pending.awaitingStart(itemId),
      startApprovals: (methods) => relay.pending.setStartMethods(methods),
      workRequests: (methods) => {
        relay.pending.workMethods = new Set(methods);
      },
      unacked,
      unread: () => {
        const lines = unacked();
        return lines === null || lines.length > 0;
      },
      idleUnread: () => options.onIdleUnread?.(),
      detachedJobs: options.managed.detachedJobs,
      stop: () => {
        relay.stoppedBy = "idle";
        relay.close().catch(() => {});
      },
      log: (event, details) => options.log?.(event, { relayId: options.relayId, ...details })
    });
  }
  get tracking() {
    return this.armed;
  }
  workingPendingCount() {
    return Math.max(0, this.host.pendingCount() - (this.host.askingCount?.() ?? 0));
  }
  get unaccounted() {
    if (!this.armed || !this.work || this.workingPendingCount() > 0) {
      return false;
    }
    if (!this.work.unaccounted && !this.work.knownBusy) {
      return false;
    }
    return this.reader ? !this.reader.hasEndable(this.work) : !this.work.knownBusy;
  }
  get onlyWaiting() {
    const asking = this.host.askingCount?.() ?? 0;
    return asking > 0 && this.armed && this.work !== null && !this.work.unaccounted && this.host.pendingCount() === asking && !this.work.openOutside(PROVIDER_RELAY_TURN_GROUP, (itemId) => this.host.awaitingStart?.(itemId) === true);
  }
  get unread() {
    return this.host.unread?.() === true;
  }
  get finished() {
    return this.armed && this.work !== null && !this.work.busy && this.host.pendingCount() === 0;
  }
  async detachedJobs(wanted) {
    const release = await jobReadSlots.acquire(0);
    try {
      return wanted() ? await this.host.detachedJobs?.() ?? "none" : "unknown";
    } finally {
      release();
    }
  }
  configure(policy) {
    if (policy) {
      this.adopt(policy);
    }
  }
  arm(policy) {
    if (policy) {
      this.adopt(policy);
    }
    this.work = policy?.open ? this.openWorkAtDetach(policy.open) : null;
    const forgettable = this.forgettable;
    if (forgettable) {
      const lines = this.host.unacked();
      this.keptUnread = lines === null || lines.some(({ line }) => isProviderRelayKeptLine(line, forgettable));
    }
    this.armed = this.work !== null;
    this.lastPending = this.workingPendingCount();
    this.host.log?.("relay-detached", { armed: this.armed, busy: this.work?.busy ?? null });
    this.waitingForLine = false;
    this.lastActivityAt = Date.now();
    this.schedule(this.armed ? this.policy?.idleStopMs ?? null : null);
  }
  carriedWork() {
    return {
      ...this.carried ? { openWork: this.carried } : {},
      ...this.ended ? { endedWork: this.ended } : {},
      ...this.carried && this.carriedTracked ? { openWorkTracked: true } : {}
    };
  }
  disarm() {
    const prior = this.carried;
    const unread = prior && this.reader ? this.reader.endable(prior, false) : {};
    this.carriedTracked = this.work !== null;
    this.carried = this.work?.keys(true) ?? (prior && { ...unread, ...this.handed?.keys() });
    const readable = this.carried && (this.reader?.endable(this.carried) ?? this.carried);
    const handed = readable && Object.values(readable).some((keys) => keys.length > 0);
    this.handed = handed && readable ? new ProviderRelayOpenWork(readable) : null;
    this.ended = this.work?.endedKeys() ?? null;
    this.armed = false;
    this.lastPending = 0;
    this.waitingForLine = false;
    this.work = null;
    this.clearTimer();
  }
  quiet(line) {
    return isProviderRelayQuietLine(line, this.quietNames);
  }
  observeAgentLine(line) {
    this.lastActivityAt = Date.now();
    if (this.armed && this.forgettable && !this.keptUnread) {
      this.keptUnread = isProviderRelayKeptLine(line, this.forgettable);
    }
    if (this.armed && this.work && this.reader) {
      let changed = false;
      for (const change of this.reader.read(line)) {
        this.work.apply(change);
        changed = true;
      }
      const pending = this.workingPendingCount();
      const pendingDropped = this.lastPending > 0 && pending === 0;
      this.lastPending = pending;
      const waiting = (this.host.askingCount?.() ?? 0) > 0 && this.onlyWaiting;
      if ((changed || pendingDropped) && this.unaccounted || waiting) {
        this.host.idleUnread?.();
      }
    } else if (this.handed && this.reader) {
      for (const change of this.reader.read(line, "carried")) {
        this.handed.apply(change);
      }
      if (!this.handed.busy) {
        this.handed = null;
      }
    }
    if (this.armed && this.waitingForLine) {
      this.waitingForLine = false;
      this.schedule(this.policy?.idleStopMs ?? null);
    }
  }
  adopt(policy) {
    if (JSON.stringify(policy.markers) !== JSON.stringify(this.policy?.markers)) {
      this.reader = new ProviderRelayWorkReader(policy.markers);
    }
    this.policy = policy;
    this.quietNames = new Set(policy.quiet ?? []);
    this.forgettable = policy.forgettable ? new Set(policy.forgettable) : null;
    this.host.workRequests?.(policy.workRequests ?? []);
    this.host.startApprovals?.(policy.startApprovals ?? []);
  }
  unreadKept() {
    return this.forgettable ? this.keptUnread : this.host.unread?.() === true;
  }
  openWorkAtDetach(open) {
    const work = new ProviderRelayOpenWork(open);
    const unacked = this.host.unacked();
    if (unacked === null) {
      work.overflow();
    }
    for (const { line } of unacked ?? []) {
      this.reader?.read(line).forEach((change) => work.apply(change));
    }
    return work;
  }
  schedule(delayMs) {
    this.clearTimer();
    if (delayMs === null) {
      return;
    }
    this.timer = setTimeout(() => this.check(), delayMs);
    this.timer.unref?.();
  }
  clearTimer() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }
  check() {
    this.timer = null;
    const policy = this.policy;
    if (!this.armed || !this.work || !policy || policy.idleStopMs === null) {
      return;
    }
    const quietFor = Date.now() - this.lastActivityAt;
    if (quietFor < policy.idleStopMs) {
      this.schedule(policy.idleStopMs - quietFor);
      return;
    }
    if (!this.host.live() || this.host.attached()) {
      return;
    }
    if (this.work.busy || this.host.pendingCount() > 0) {
      this.waitingForLine = true;
      if (this.unaccounted || this.onlyWaiting) {
        this.host.idleUnread?.();
      }
      return;
    }
    if (this.unreadKept()) {
      this.host.log?.("relay-idle-unread", { quietMs: quietFor });
      this.host.idleUnread?.();
      return;
    }
    this.stopUnlessJobRuns(policy.idleStopMs);
  }
  async stopUnlessJobRuns(idleStopMs) {
    const { work, lastActivityAt } = this;
    const jobs = await this.detachedJobs(() => this.armed && this.work === work && this.lastActivityAt === lastActivityAt);
    if (!this.armed || this.work !== work) {
      return;
    }
    if (jobs !== "none" || this.lastActivityAt !== lastActivityAt) {
      this.schedule(idleStopMs);
      return;
    }
    this.armed = false;
    this.host.log?.("relay-idle-stop", { quietMs: Date.now() - lastActivityAt });
    this.host.stop();
  }
}

async function waitAtMost(work, ms) {
  let timer;
  await Promise.race([
    work.catch(() => {}),
    new Promise((resolve) => {
      timer = setTimeout(resolve, ms);
      timer.unref?.();
    })
  ]);
  clearTimeout(timer);
}

import { truncate, unlink as unlink3, writeFile } from "node:fs/promises";

function oversizedResponseLine(id, observedBytes, maxBytes) {
  return JSON.stringify({
    jsonrpc: "2.0",
    id,
    error: {
      code: -32001,
      message: `response over the ${maxBytes} byte relay limit`,
      data: { orcaOversizedResponse: { observedBytes, maxBytes } }
    }
  });
}

var LINE_HEAD_BYTES = 64 * 1024;

class ProviderRelayLineHead {
  parts = [];
  bytes = 0;
  dropping = false;
  keep(chunk, at) {
    if (chunk && this.bytes < LINE_HEAD_BYTES && this.bytes === at) {
      const piece = chunk.subarray(0, LINE_HEAD_BYTES - this.bytes);
      this.parts.push(piece);
      this.bytes += piece.length;
    }
  }
  drop(bytes, maxBytes) {
    const envelope = classifyJsonRpcPrefix(Buffer.concat(this.parts).toString("utf8"));
    if (envelope.kind !== "response") {
      return null;
    }
    this.parts = [];
    this.dropping = true;
    return Buffer.from(oversizedResponseLine(envelope.id, bytes, maxBytes));
  }
  reset() {
    this.parts = [];
    this.bytes = 0;
    this.dropping = false;
  }
}

import { open as open3, readFile as readFile2 } from "node:fs/promises";
var SPILL_READ_ATTEMPTS = 3;
async function readProviderRelaySpill(path, prefixBytes, tail) {
  for (let attempt = 0;attempt < SPILL_READ_ATTEMPTS; attempt++) {
    try {
      return tail === null ? await readFile2(path) : await readWithTail(path, prefixBytes, tail);
    } catch {}
  }
  return null;
}
async function readWithTail(path, prefixBytes, tail) {
  const file = await open3(path, "r");
  try {
    if ((await file.stat()).size < prefixBytes) {
      return null;
    }
    const line = Buffer.allocUnsafe(prefixBytes + tail.length);
    let offset = 0;
    while (offset < prefixBytes) {
      const length = Math.min(512 * 1024, prefixBytes - offset);
      const { bytesRead } = await file.read(line, offset, length, offset);
      if (bytesRead === 0) {
        return null;
      }
      offset += bytesRead;
    }
    tail.copy(line, prefixBytes);
    return line;
  } finally {
    await file.close();
  }
}

var NEWLINE = 10;
var RELAY_LINE_SPILL_BYTES = 4 * 1024 * 1024;
var LARGE_LINE_WARN_BYTES = 64 * 1024 * 1024;
var RELAY_LINE_MAX_BYTES = 256 * 1024 * 1024;
var DISPOSE_WAIT_MS = 2000;

class ProviderRelayLineReader {
  options;
  partial = [];
  partialBytes = 0;
  spilled = false;
  spillBroken = false;
  queue = [];
  draining = false;
  drainDone = Promise.resolve();
  spilledBytes = 0;
  disposed = false;
  ended = null;
  spillBytes;
  maxLineBytes;
  head = new ProviderRelayLineHead;
  constructor(options) {
    this.options = options;
    this.spillBytes = options.spillBytes ?? RELAY_LINE_SPILL_BYTES;
    this.maxLineBytes = options.maxLineBytes ?? RELAY_LINE_MAX_BYTES;
  }
  push(chunk) {
    if (this.disposed) {
      return;
    }
    if (this.spilled || this.draining) {
      this.queue.push(chunk);
      this.drain();
      return;
    }
    this.split(chunk);
  }
  end() {
    if (this.disposed) {
      return Promise.resolve();
    }
    if (!this.spilled && !this.draining) {
      this.flushMemory();
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this.ended = resolve;
      this.queue.push(null);
      this.drain();
    });
  }
  split(chunk) {
    let start = 0;
    let newline = chunk.indexOf(NEWLINE, start);
    while (newline !== -1) {
      const tail = chunk.subarray(start, newline);
      if (this.tooLarge(tail)) {
        return;
      }
      if (this.head.dropping) {
        this.head.reset();
      } else {
        const line = this.partial.length === 0 ? tail : Buffer.concat([...this.partial, tail]);
        this.partial = [];
        this.partialBytes = 0;
        this.head.reset();
        this.deliver(line);
      }
      start = newline + 1;
      newline = chunk.indexOf(NEWLINE, start);
    }
    if (start < chunk.length) {
      this.hold(chunk.subarray(start));
      if (this.tooLarge()) {
        return;
      }
    }
    if (!this.spillBroken && this.partialBytes >= this.spillBytes) {
      this.spilled = true;
      this.drain();
    }
  }
  flushMemory() {
    if (this.head.dropping) {
      this.head.reset();
    } else if (this.partial.length > 0) {
      const line = Buffer.concat(this.partial);
      this.partial = [];
      this.partialBytes = 0;
      this.head.reset();
      this.deliver(line);
    }
  }
  hold(chunk) {
    if (this.head.dropping) {
      return;
    }
    this.head.keep(chunk, this.spilledBytes + this.partialBytes);
    this.partial.push(chunk);
    this.partialBytes += chunk.length;
  }
  tooLarge(more) {
    const bytes = this.spilledBytes + this.partialBytes + (more?.length ?? 0);
    if (this.head.dropping || bytes <= this.maxLineBytes) {
      return false;
    }
    this.head.keep(more, bytes - (more?.length ?? 0));
    const standIn = this.head.drop(bytes, this.maxLineBytes);
    if (!standIn) {
      this.fail("line-too-large");
      return true;
    }
    this.partial = [];
    this.partialBytes = 0;
    this.options.onLargeLine?.(bytes);
    this.deliver(standIn);
    return this.disposed;
  }
  async dropSpill() {
    this.spilled = false;
    this.spillBroken = false;
    this.spilledBytes = 0;
    await unlink3(this.options.spillPath).catch(() => {});
  }
  deliver(line) {
    if (this.disposed) {
      return;
    }
    try {
      this.options.onLine(line.toString("utf8"), line.length);
    } catch {
      this.fail("line-undeliverable");
    }
  }
  fail(reason) {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.queue = [];
    this.partial = [];
    this.partialBytes = 0;
    this.head.reset();
    if (this.spilledBytes > 0) {
      this.spilledBytes = 0;
      unlink3(this.options.spillPath).catch(() => {});
    }
    this.options.onFailed(reason);
    this.ended?.();
  }
  async dispose() {
    this.disposed = true;
    this.queue = [];
    await waitAtMost(this.drainDone, DISPOSE_WAIT_MS);
    await unlink3(this.options.spillPath).catch(() => {});
    this.ended?.();
  }
  drain() {
    if (!this.draining) {
      this.drainDone = this.runDrain();
    }
    return this.drainDone;
  }
  async runDrain() {
    this.draining = true;
    this.options.onBusy(true);
    try {
      await this.spillMemory();
      while (this.queue.length > 0 && !this.disposed) {
        const chunk = this.queue.shift() ?? null;
        if (chunk === null) {
          await this.finishLine(null);
          this.ended?.();
          continue;
        }
        if (!this.spilled) {
          this.split(chunk);
          await this.spillMemory();
          continue;
        }
        const newline = chunk.indexOf(NEWLINE);
        if (newline === -1) {
          await this.spillChunk(chunk);
          continue;
        }
        await this.finishLine(chunk.subarray(0, newline));
        this.split(chunk.subarray(newline + 1));
        await this.spillMemory();
      }
    } catch {
      this.fail("line-undeliverable");
    } finally {
      this.draining = false;
      this.options.onBusy(false);
    }
  }
  async spillMemory() {
    if (!this.spilled || this.spillBroken || this.partial.length === 0) {
      return;
    }
    const held = Buffer.concat(this.partial);
    this.partial = [];
    this.partialBytes = 0;
    await this.spillChunk(held);
  }
  async spillChunk(chunk) {
    if (this.disposed || this.tooLarge(chunk)) {
      return;
    }
    if (this.head.dropping) {
      await this.dropSpill();
      return;
    }
    this.head.keep(chunk, this.spilledBytes + this.partialBytes);
    if (this.spillBroken) {
      this.hold(chunk);
      return;
    }
    try {
      await writeFile(this.options.spillPath, chunk, {
        mode: 384,
        flag: this.spilledBytes === 0 ? "w" : "a"
      });
      this.spilledBytes += chunk.length;
      if (this.disposed) {
        await unlink3(this.options.spillPath).catch(() => {});
      }
    } catch {
      this.spillBroken = true;
      await truncate(this.options.spillPath, this.spilledBytes).catch(() => {});
      if (this.disposed) {
        await unlink3(this.options.spillPath).catch(() => {});
      }
      this.hold(chunk);
    }
  }
  async finishLine(tail) {
    if (!this.spilled) {
      if (tail) {
        this.split(Buffer.concat([tail, Buffer.from(`
`)]));
      } else {
        this.flushMemory();
      }
      return;
    }
    if (this.tooLarge(tail ?? undefined)) {
      return;
    }
    if (this.head.dropping) {
      await this.dropSpill();
      this.head.reset();
      return;
    }
    const { spillPath } = this.options;
    const spilledBytes = this.spilledBytes;
    const suffix = spilledBytes > 0 && !this.spillBroken && tail && tail.length <= 512 * 1024 ? tail : null;
    const head = spilledBytes === 0 ? Buffer.alloc(0) : await readProviderRelaySpill(spillPath, spilledBytes, suffix);
    await unlink3(spillPath).catch(() => {});
    this.spilledBytes = 0;
    const held = this.partial;
    this.partial = [];
    this.partialBytes = 0;
    this.spilled = false;
    this.spillBroken = false;
    this.head.reset();
    if (head === null || head.length < spilledBytes) {
      this.fail("line-unreadable");
      return;
    }
    let whole;
    try {
      whole = suffix ? head : Buffer.concat([head.subarray(0, spilledBytes), ...held, ...tail ? [tail] : []]);
    } catch {
      this.fail("line-undeliverable");
      return;
    }
    if (whole.length > LARGE_LINE_WARN_BYTES) {
      this.options.onLargeLine?.(whole.length);
    }
    this.deliver(whole);
  }
}

var RELAY_POST_EXIT_FLUSH_MS = 250;
var RELAY_CLOSE_DRAIN_WAIT_MS = 5000;
var RELAY_CLOSE_DRAIN_MAX_BYTES = 2 * 1024 * 1024;

class ProviderRelayStdoutPipe {
  options;
  static forRelay(options, callbacks) {
    return new ProviderRelayStdoutPipe({
      child: options.managed.child,
      spillPath: `${options.spoolPath}.line`,
      lineSpillBytes: options.lineSpillBytes,
      flushMs: options.postExitFlushMs,
      onLargeLine: (bytes) => options.log?.("relay-large-line", { relayId: options.relayId, bytes }),
      ...callbacks
    });
  }
  lines;
  busy = false;
  spoolPaused = false;
  closeDrainWaiters = 0;
  detached = false;
  readingPaused = false;
  timer = null;
  confirm = null;
  flushMs;
  waiters = new Set;
  constructor(options) {
    this.options = options;
    this.flushMs = options.flushMs ?? RELAY_POST_EXIT_FLUSH_MS;
    this.lines = new ProviderRelayLineReader({
      spillPath: options.spillPath,
      onLine: options.onLine,
      onBusy: (busy) => {
        this.busy = busy;
        options.onBusyChanged();
      },
      ...options.lineSpillBytes ? { spillBytes: options.lineSpillBytes } : {},
      onLargeLine: options.onLargeLine,
      onFailed: options.onFailed
    });
    const { stdout } = options.child;
    stdout.on("data", this.onData);
    stdout.once("end", this.onEnd);
    stdout.on("error", this.onError);
  }
  setSpoolPaused(paused) {
    this.spoolPaused = paused;
    this.syncReading();
  }
  syncReading() {
    const paused = this.isPaused();
    if (paused !== this.readingPaused) {
      this.readingPaused = paused;
      if (!this.detached) {
        const { stdout } = this.options.child;
        paused ? stdout.pause() : stdout.resume();
      }
    }
    if (!this.options.isLive()) {
      if (paused) {
        this.cancelFlush();
      } else if (this.timer === null && this.confirm === null) {
        this.scheduleFlush();
      }
    }
  }
  detach() {
    if (this.detached) {
      return;
    }
    this.detached = true;
    this.cancelFlush();
    const { child } = this.options;
    child.stdout.off("data", this.onData);
    child.stdout.off("end", this.onEnd);
    child.stdout.off("error", this.onError);
    detachInheritedReadable(child.stdout);
    child.detachInheritedStream?.("stdout");
  }
  dispose() {
    this.detach();
    return this.lines.dispose();
  }
  notifyState() {
    for (const waiter of this.waiters) {
      waiter();
    }
  }
  async waitUntil(ready, waitMs = RELAY_CLOSE_DRAIN_WAIT_MS) {
    if (ready()) {
      return;
    }
    let check = null;
    try {
      await waitAtMost(new Promise((resolve) => {
        check = () => {
          if (ready()) {
            if (check) {
              this.waiters.delete(check);
            }
            resolve();
          }
        };
        this.waiters.add(check);
        check();
      }), waitMs);
    } finally {
      if (check) {
        this.waiters.delete(check);
      }
    }
  }
  async drainForClose(ready, waitMs = RELAY_CLOSE_DRAIN_WAIT_MS) {
    if (ready()) {
      return true;
    }
    this.closeDrainWaiters += 1;
    this.syncReading();
    try {
      await this.waitUntil(ready, waitMs);
      return ready();
    } finally {
      this.closeDrainWaiters -= 1;
      this.syncReading();
    }
  }
  isPaused() {
    const spoolBackpressured = this.spoolPaused && (this.closeDrainWaiters === 0 || this.options.isCloseDrainFull());
    return this.busy || spoolBackpressured || this.options.isPendingFull();
  }
  onData = (chunk) => {
    if (this.detached) {
      return;
    }
    this.lines.push(chunk);
    if (!this.options.isLive()) {
      this.scheduleFlush();
    }
  };
  onEnd = () => {
    this.finish();
  };
  onError = () => {
    if (this.detached) {
      return;
    }
    this.detach();
    this.options.onFailed("line-unreadable");
    this.lines.dispose().then(() => this.options.onEnded());
  };
  finish() {
    if (this.detached) {
      return;
    }
    this.detach();
    this.lines.end().then(() => this.options.onEnded());
  }
  scheduleFlush() {
    this.cancelFlush();
    if (this.detached || this.options.isLive() || this.isPaused()) {
      return;
    }
    const { stdout } = this.options.child;
    if (stdout.destroyed || stdout.readableEnded) {
      this.finish();
      return;
    }
    this.timer = setTimeout(() => {
      this.timer = null;
      this.confirm = setImmediate(() => {
        this.confirm = null;
        this.settleFlush();
      });
      this.confirm.unref?.();
    }, this.flushMs);
    this.timer.unref?.();
  }
  cancelFlush() {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.confirm !== null) {
      clearImmediate(this.confirm);
      this.confirm = null;
    }
  }
  settleFlush() {
    if (this.detached || this.options.isLive() || this.isPaused()) {
      return;
    }
    const { stdout } = this.options.child;
    if (stdout.destroyed || stdout.readableEnded) {
      this.finish();
      return;
    }
    if (typeof stdout.readableLength === "number" && stdout.readableLength > 0 || stdout.readableFlowing === false) {
      this.scheduleFlush();
      return;
    }
    this.finish();
  }
}

var RELAY_TAKEN_OVER = "Relay attach superseded by a detach or another attach";

class ProviderRelay {
  options;
  relayId;
  chatKey;
  spawnedAtMs = Date.now();
  pending = new ProviderRelayPendingRequests(() => this.spool.ackedSeq);
  spool;
  attachment = null;
  exitStatus = null;
  stoppedBy = null;
  cut = new ProviderRelayCut;
  stdoutEnded = false;
  closeRequested = false;
  waitForLogin = true;
  stoppingClaude = false;
  clientClosed = false;
  disposed = false;
  stdoutPipe;
  exitAnnounced = false;
  spoolPaused = false;
  failure = null;
  input;
  exitDelivered = false;
  exitSentTo = null;
  closeState = new ProviderRelayCloseState;
  idleStopPolicy;
  askedSeq = () => this.spool.streaming ? this.spool.nextSeq - 1 : null;
  constructor(options) {
    this.options = options;
    this.relayId = options.relayId;
    this.chatKey = options.chatKey;
    this.idleStopPolicy = ProviderRelayIdleStop.forRelay(this, options, () => this.spool.unacked());
    this.input = new ProviderRelayInput(options.managed.child.stdin);
    this.pending.toAgent = (line) => !this.stoppingClaude && this.attachment === null && this.input.writeLine(line);
    this.spool = new ProviderRelaySpool({
      path: options.spoolPath,
      deliver: (record) => this.deliver(record),
      onPressureChanged: (paused) => {
        this.spoolPaused = paused;
        this.attachment?.whilePaused(paused, this.askedSeq);
        this.stdoutPipe.setSpoolPaused(paused);
      },
      drained: () => this.attachment?.drained() ?? Promise.resolve(),
      onFileLost: () => this.fail("spool-unreadable"),
      onAckWanted: (seq) => this.attachment?.askForAck(seq),
      onPausedAckProgress: () => this.attachment?.rearmPausedAsks(this.askedSeq),
      onDrained: () => queueMicrotask(() => options.onSettled())
    });
    this.stdoutPipe = ProviderRelayStdoutPipe.forRelay(options, {
      isLive: () => this.live,
      isPendingFull: () => this.live && this.pending.full,
      isCloseDrainFull: () => this.spool.exceedsCapBy(RELAY_CLOSE_DRAIN_MAX_BYTES),
      onLine: (line, bytes) => void (this.idleStopPolicy.quiet(line) || this.appendLine(line, bytes)),
      onFailed: (reason) => this.fail(reason),
      onEnded: () => this.stdoutDone(),
      onBusyChanged: () => this.stdoutPipe.syncReading()
    });
    options.managed.child.stdin.on("error", ignoreProviderTransportError);
    options.managed.onExit((exit) => {
      this.exitStatus = providerRelayExit(exit, this.failure, this.stoppedBy, this.closeRequested);
      this.pending.clear();
      this.idleStopPolicy.disarm();
      if (exit.processless) {
        this.stdoutPipe.detach();
        this.stdoutEnded = true;
      }
      this.stdoutPipe.syncReading();
      if (this.stdoutEnded) {
        this.options.managed.detachStderr?.();
      }
      this.announceExitIfDone();
      if (!this.attachment) {
        this.spool.closeHandle();
      }
      options.onSettled();
    });
  }
  get live() {
    return this.exitStatus === null;
  }
  get attachedClientId() {
    return this.attachment?.clientId ?? null;
  }
  get finished() {
    return this.closeState.settled && this.exitDelivered && this.stdoutEnded && this.spool.drained && this.pending.size === 0 && (this.attachment === null || this.exitSentTo === this.attachment);
  }
  get reclaimable() {
    return this.attachment === null && this.finished && this.spool.ackedSeq === this.spool.nextSeq - 1;
  }
  async attach(clientId, stream, fromSeq) {
    this.closeRequested && await this.closeState.waitForClose();
    if (stream.socket.destroyed || this.stoppingClaude && this.live) {
      throw new Error("Relay attach stream closed");
    }
    const cursor = Math.min(fromSeq, this.spool.nextSeq - 1);
    this.idleStopPolicy.disarm();
    const cut = this.cut.report(this.spool.truncatedThrough);
    this.options.log?.("relay-attached", { relayId: this.relayId, cursor, ...cut });
    this.release();
    this.spool.suspend();
    const gone = () => void this.detach(clientId);
    const attachment = new ProviderRelayAttachment(clientId, stream, this.relayId, gone);
    this.attachment = attachment;
    const { initializeResult } = this.pending;
    const { records: kept, lines: keptLines } = this.pending.kept.snapshot();
    const pending = this.pending.records();
    const sent = await attachment.sendPreamble(initializeResult, kept, pending);
    if (!sent || this.attachment !== attachment) {
      throw new Error(RELAY_TAKEN_OVER);
    }
    let replayThroughSeq;
    try {
      replayThroughSeq = await this.spool.attach(cursor);
    } catch (error) {
      if (this.attachment === attachment) {
        this.detach(clientId);
      }
      throw error;
    }
    if (this.attachment !== attachment) {
      throw new Error(RELAY_TAKEN_OVER);
    }
    attachment.whilePaused(this.spoolPaused, this.askedSeq);
    if (this.exitAnnounced) {
      this.sendExit();
    }
    return {
      ...this.pending.kept.attachDetails(Math.max(cursor, this.spool.ackedSeq), keptLines),
      replayThroughSeq,
      pending: pending.map((record) => record.seq),
      maxClientRequestId: this.pending.maxClientRequestId,
      initializeResultSent: initializeResult !== null,
      stderrTail: this.options.managed.stderrTail(),
      exit: this.exitStatus,
      ...cut,
      ...this.idleStopPolicy.carriedWork()
    };
  }
  detach(clientId, policy) {
    if (clientId !== undefined && this.attachedClientId !== clientId) {
      return Promise.resolve();
    }
    this.release();
    this.stdoutPipe.notifyState();
    if (this.live) {
      this.idleStopPolicy.arm(policy ?? null);
    }
    const detached = this.spool.detach();
    if (!this.live) {
      this.spool.closeHandle();
    }
    this.options.onDetached();
    return detached;
  }
  captureBeforeDelete() {
    return this.options.tree?.capture();
  }
  write(chunk) {
    if (this.stoppingClaude) {
      throw new Error("Claude is closing");
    }
    const data = this.input.take(chunk);
    const answered = this.pending.observeClientData(data);
    this.input.write(data, (error) => {
      if (!error && answered.length > 0) {
        this.pending.releaseAnswered(answered);
        this.stdoutPipe.syncReading();
      }
    });
  }
  ack(seq, keepFrom, options = {}) {
    this.cut.record(seq, keepFrom, options);
    const ackedThrough = this.spool.ack(seq, keepFrom, options.held === true);
    this.stdoutPipe.syncReading();
    return { ackedThrough, truncatedThrough: this.spool.truncatedThrough };
  }
  close(grace) {
    this.closeRequested ||= this.live;
    const child = this.options.managed.child;
    if (this.live && this.waitForLogin && child.waitForClaudeRefresh && !this.stoppingClaude) {
      this.stoppingClaude = true;
      child.waitForClaudeRefresh(() => {
        this.input.writeLine(`{"type":"control_request","request_id":"orca-login-save","request":{"subtype":"interrupt"}}
`);
      });
    }
    this.input.flush();
    return this.closeState.close(this.live, this.options.managed, this.options.tree, grace);
  }
  async drainExitForClose(waitMs) {
    const ready = () => this.live || this.disposed || this.attachment === null || this.exitAnnounced && this.exitSentTo === this.attachment;
    this.spool.beginCloseDrain();
    return this.stdoutPipe.drainForClose(ready, waitMs);
  }
  info() {
    return {
      relayId: this.relayId,
      chatKey: this.chatKey,
      agent: this.options.agent ?? null,
      pid: this.options.managed.child.pid ?? null,
      spawnedAtMs: this.spawnedAtMs,
      attached: this.attachment !== null,
      exit: this.exitStatus,
      nextSeq: this.spool.nextSeq,
      ackedSeq: this.spool.ackedSeq,
      pendingCount: this.pending.size,
      ...this.stdoutEnded ? { outputEnded: true } : {},
      ...this.exitDelivered ? { exitDelivered: true } : {},
      ...this.closeState.listed
    };
  }
  async dispose() {
    this.disposed = true;
    this.idleStopPolicy.disarm();
    this.release();
    this.stdoutPipe.notifyState();
    this.live && this.close().catch(() => {});
    this.options.managed.detachStderr?.();
    await Promise.all([this.spool.dispose(), this.stdoutPipe.dispose()]);
  }
  fail(reason) {
    this.failure ??= reason;
    if (this.exitStatus && !this.exitStatus.error) {
      this.exitStatus = { ...this.exitStatus, error: reason };
    }
    this.options.log?.("relay-output-lost", { relayId: this.relayId, reason });
    this.close().catch(() => {});
  }
  stdoutDone() {
    this.stdoutEnded = true;
    if (!this.live) {
      this.options.managed.detachStderr?.();
    }
    if (!this.disposed) {
      this.announceExitIfDone();
      !this.live && !this.attachment && this.spool.closeHandle();
      this.options.onSettled();
    }
  }
  appendLine(line, bytes) {
    const seq = this.spool.nextSeq;
    if (this.live) {
      this.pending.observeAgentLine({ seq, line });
      this.idleStopPolicy.observeAgentLine(line);
    }
    this.spool.append(line, bytes);
    this.stdoutPipe.syncReading();
  }
  release() {
    this.attachment?.release();
    this.attachment = null;
    this.pending.answerHeld();
    this.stdoutPipe.syncReading();
  }
  deliver(record) {
    this.attachment?.sendLine("relayData", this.pending.answered.replayed(record));
  }
  announceExitIfDone() {
    if (this.exitAnnounced || this.exitStatus === null || !this.stdoutEnded) {
      return;
    }
    this.exitAnnounced = true;
    if (this.attachment && this.spool.streaming) {
      this.sendExit();
    }
  }
  sendExit() {
    if (this.attachment === null || this.exitSentTo === this.attachment) {
      return;
    }
    this.exitSentTo = this.attachment;
    const sent = this.attachment.send({
      type: "event",
      event: "relayExit",
      sessionId: this.relayId,
      payload: { ...this.exitStatus, stderrTail: this.options.managed.stderrTail() }
    });
    this.exitDelivered ||= sent === true;
    this.stdoutPipe.notifyState();
  }
}

import { appendFileSync } from "node:fs";
function recordDaemonStreamBacklogEvent(event, detail) {
  const filePath = process.env.ORCA_DAEMON_STREAM_BACKLOG_FILE;
  if (!filePath) {
    return;
  }
  try {
    appendFileSync(filePath, `${JSON.stringify({ atMs: Date.now(), event, ...detail })}
`);
  } catch {}
}

var STREAM_ENTRY_OVERHEAD_BYTES = 256;
function accountDaemonStreamEntry(batch, entry) {
  entry.retainedBytes = STREAM_ENTRY_OVERHEAD_BYTES + (entry.control ? Buffer.byteLength(encodeNdjson(entry.control)) : 0);
  batch.queuedMetadataBytesBySession.set(entry.sessionId, (batch.queuedMetadataBytesBySession.get(entry.sessionId) ?? 0) + entry.retainedBytes);
  return entry;
}
function releaseDaemonStreamEntry(batch, entry) {
  const remaining = (batch.queuedMetadataBytesBySession.get(entry.sessionId) ?? 0) - (entry.retainedBytes ?? 0);
  if (remaining > 0) {
    batch.queuedMetadataBytesBySession.set(entry.sessionId, remaining);
  } else {
    batch.queuedMetadataBytesBySession.delete(entry.sessionId);
  }
}

var DELIVERY_PROGRESS_WINDOW_MS = 1e4;

class PausedSessionDeliveries {
  deliveredAt = new Map;
  sessionsByClient = new Map;
  credit(sessionId, clientId) {
    const previous = this.deliveredAt.get(sessionId);
    if (previous && previous.clientId !== clientId) {
      this.forget(sessionId);
    }
    this.deliveredAt.set(sessionId, { at: Date.now(), clientId });
    let sessions = this.sessionsByClient.get(clientId);
    if (!sessions) {
      sessions = new Set;
      this.sessionsByClient.set(clientId, sessions);
    }
    sessions.add(sessionId);
  }
  progressed(sessionId) {
    const delivered = this.deliveredAt.get(sessionId);
    return delivered !== undefined && Date.now() - delivered.at < DELIVERY_PROGRESS_WINDOW_MS;
  }
  forget(sessionId) {
    const delivered = this.deliveredAt.get(sessionId);
    if (!delivered) {
      return;
    }
    this.deliveredAt.delete(sessionId);
    const sessions = this.sessionsByClient.get(delivered.clientId);
    sessions?.delete(sessionId);
    if (sessions?.size === 0) {
      this.sessionsByClient.delete(delivered.clientId);
    }
  }
  forgetClient(clientId) {
    for (const sessionId of this.sessionsByClient.get(clientId) ?? []) {
      this.deliveredAt.delete(sessionId);
    }
    this.sessionsByClient.delete(clientId);
  }
  clear() {
    this.deliveredAt.clear();
    this.sessionsByClient.clear();
  }
}

var LONG_PAUSE_MS = 2000;
var MIN_LOG_INTERVAL_MS = 1e4;

class LongPauseLogLimiter {
  lastLoggedAt = 0;
  suppressed = 0;
  admit(pausedMs, always = false) {
    if (!always && pausedMs < LONG_PAUSE_MS) {
      return null;
    }
    const now = Date.now();
    if (!always && now - this.lastLoggedAt < MIN_LOG_INTERVAL_MS) {
      this.suppressed += 1;
      return null;
    }
    const suppressed = this.suppressed;
    this.lastLoggedAt = now;
    this.suppressed = 0;
    return suppressed;
  }
}

var EMPTY_SESSION_MAP = new Map;
function copySessionMapInto(target, source, appended) {
  if (appended !== undefined) {
    const value = source.get(appended);
    if (value !== undefined) {
      target.set(appended, value);
      return value;
    }
  }
  target.clear();
  let max = 0;
  for (const [sessionId, value] of source) {
    target.set(sessionId, value);
    max = Math.max(max, value);
  }
  return max;
}
function accumulateClientBacklogs(args) {
  const {
    clients,
    bytesBySession,
    pauseCandidates,
    accountedSessions,
    trackAccounted,
    pressuredHighWaterBytes,
    isDroppable,
    ownsSession
  } = args;
  bytesBySession.clear();
  pauseCandidates.length = 0;
  if (trackAccounted) {
    accountedSessions.clear();
  }
  const addSessionBytes = (sessionId, bytes) => {
    const before = bytesBySession.get(sessionId) ?? 0;
    bytesBySession.set(sessionId, before + bytes);
    if (before < pressuredHighWaterBytes && before + bytes >= pressuredHighWaterBytes) {
      pauseCandidates.push(sessionId);
    }
  };
  let total = 0;
  for (const [clientId, client] of clients) {
    for (const [sessionId, chars] of client.queuedChars) {
      if (trackAccounted) {
        accountedSessions.add(sessionId);
      }
      if (isDroppable(sessionId)) {
        continue;
      }
      const bytes = 2 * chars;
      total += bytes;
      if (ownsSession(clientId, sessionId)) {
        addSessionBytes(sessionId, bytes);
      }
    }
    for (const [sessionId, bytes] of client.queuedMetadataBytes) {
      if (trackAccounted) {
        accountedSessions.add(sessionId);
      }
      total += bytes;
      if (ownsSession(clientId, sessionId)) {
        addSessionBytes(sessionId, bytes);
      }
    }
    for (const [sessionId, bytes] of client.pendingWriteBytes) {
      if (trackAccounted) {
        accountedSessions.add(sessionId);
      }
      total += bytes;
      if (ownsSession(clientId, sessionId)) {
        addSessionBytes(sessionId, bytes);
      }
    }
  }
  return total;
}

var SESSION_HIGH_WATER_BYTES = 256 * 1024;
var SESSION_LOW_WATER_BYTES = 128 * 1024;
var HIGH_WATER_BYTES = 4 * 1024 * 1024;
var LOW_WATER_BYTES = 1024 * 1024;
var PRESSURED_SESSION_HIGH_WATER_BYTES = 64 * 1024;
var PRESSURED_SESSION_LOW_WATER_BYTES = 32 * 1024;

class DaemonStreamBackpressure {
  setPaused;
  isDroppable;
  onDroppabilityChanged;
  clients = new Map;
  pausedAtBySession = new Map;
  lastBytesBySession = new Map;
  accountedSessions = new Set;
  pauseCandidates = [];
  lastTotalBytes = 0;
  stallReleasedSessions = new Set;
  pressured = false;
  deliveries = new PausedSessionDeliveries;
  unpausableSessions = new Set;
  recordIncarnation = new Map;
  longPauseLog = new LongPauseLogLimiter;
  constructor(setPaused, isDroppable, onDroppabilityChanged = () => {}, options = {}) {
    this.setPaused = setPaused;
    this.isDroppable = isDroppable;
    this.onDroppabilityChanged = onDroppabilityChanged;
    this.ownsSession = options.isSessionAttachedToClient ?? (() => true);
    this.reportLongPause = options.onLongProducerPause ?? (() => {});
    this.incarnationOf = options.incarnationOf ?? (() => {
      return;
    });
  }
  ownsSession;
  reportLongPause;
  incarnationOf;
  setQueued(clientId, queuedChars, queuedMetadataBytes = EMPTY_SESSION_MAP, appended) {
    const client = this.getOrCreateClient(clientId);
    const changed = client.queuedSource === queuedChars ? appended : undefined;
    const chars = copySessionMapInto(client.queuedChars, queuedChars, changed);
    const metadata = copySessionMapInto(client.queuedMetadataBytes, queuedMetadataBytes, changed);
    client.maxEntryBytes = Math.max(client.maxEntryBytes, 2 * chars, metadata);
    client.queuedSource = queuedChars;
    this.pruneClient(clientId, client);
    this.refreshFor(client);
  }
  write(clientId, sessionId, socket, line, onComplete, carriesSessionOutput = true) {
    const client = this.getOrCreateClient(clientId);
    const bytes = (typeof line === "string" ? Buffer.byteLength(line) : line.length) + STREAM_ENTRY_OVERHEAD_BYTES;
    client.queuedSource = undefined;
    const pending = (client.pendingWriteBytes.get(sessionId) ?? 0) + bytes;
    client.pendingWriteBytes.set(sessionId, pending);
    client.maxEntryBytes = Math.max(client.maxEntryBytes, pending);
    this.refreshFor(client);
    socket.write(line, (error) => {
      if (this.clients.get(clientId) === client) {
        if (!error && carriesSessionOutput && this.pausedAtBySession.has(sessionId) && this.ownsSession(clientId, sessionId)) {
          this.deliveries.credit(sessionId, clientId);
        }
        const remaining = (client.pendingWriteBytes.get(sessionId) ?? 0) - bytes;
        if (remaining > 0) {
          client.pendingWriteBytes.set(sessionId, remaining);
        } else {
          client.pendingWriteBytes.delete(sessionId);
        }
        this.pruneClient(clientId, client);
        this.refreshFor(client);
      }
      onComplete?.();
    });
  }
  refreshFor(client) {
    const entries = client.queuedChars.size + client.queuedMetadataBytes.size + client.pendingWriteBytes.size;
    if (entries > 0 && this.clients.size === 1 && !this.pressured && this.recordIncarnation.size === 0 && 3 * client.maxEntryBytes < SESSION_HIGH_WATER_BYTES && entries * client.maxEntryBytes < HIGH_WATER_BYTES) {
      return;
    }
    this.refresh();
  }
  refresh() {
    const bytesBySession = this.lastBytesBySession;
    const pauseCandidates = this.pauseCandidates;
    const accountedSessions = this.accountedSessions;
    const trackAccounted = this.stallReleasedSessions.size > 0 || this.unpausableSessions.size > 0;
    const total = accumulateClientBacklogs({
      clients: this.clients,
      bytesBySession,
      pauseCandidates,
      accountedSessions,
      trackAccounted,
      pressuredHighWaterBytes: PRESSURED_SESSION_HIGH_WATER_BYTES,
      isDroppable: this.isDroppable,
      ownsSession: this.ownsSession
    });
    if (total >= HIGH_WATER_BYTES) {
      this.pressured = true;
    } else if (total <= LOW_WATER_BYTES) {
      this.pressured = false;
    }
    this.lastTotalBytes = total;
    const pauseAt = this.pressured ? PRESSURED_SESSION_HIGH_WATER_BYTES : SESSION_HIGH_WATER_BYTES;
    const resumeAt = this.pressured ? PRESSURED_SESSION_LOW_WATER_BYTES : SESSION_LOW_WATER_BYTES;
    for (const sessionId of this.pausedAtBySession.keys()) {
      if ((bytesBySession.get(sessionId) ?? 0) <= resumeAt) {
        this.resume(sessionId, "drained");
      }
    }
    for (const sessionId of pauseCandidates) {
      if (this.pausedAtBySession.has(sessionId) || this.unpausableSessions.has(sessionId) || (bytesBySession.get(sessionId) ?? 0) < pauseAt || this.stallReleasedSessions.has(sessionId) || !this.pressured && this.isDroppable(sessionId)) {
        continue;
      }
      let incarnation;
      const paused = this.setPaused(sessionId, true, (reason) => this.onStall(sessionId, reason, incarnation));
      if (paused === false) {
        continue;
      }
      incarnation = this.incarnationOf(sessionId);
      this.recordIncarnation.set(sessionId, incarnation);
      if (paused === "exited" || paused === "terminating" || paused === "detached") {
        this.markUnpausable(sessionId);
      } else {
        this.pausedAtBySession.set(sessionId, Date.now());
      }
    }
    if (trackAccounted) {
      for (const sessionId of this.stallReleasedSessions) {
        if (!accountedSessions.has(sessionId)) {
          this.stallReleasedSessions.delete(sessionId);
          this.dropRecordIfUnused(sessionId);
        }
      }
      for (const sessionId of this.unpausableSessions) {
        if (!accountedSessions.has(sessionId)) {
          this.unpausableSessions.delete(sessionId);
          this.dropRecordIfUnused(sessionId);
        }
      }
      accountedSessions.clear();
    }
  }
  noteSessionOutput(sessionId) {
    const live = this.recordIncarnation.has(sessionId) ? this.incarnationOf(sessionId) : undefined;
    if (live === undefined || this.recordIncarnation.get(sessionId) === live) {
      return;
    }
    const wasKeepTail = this.stallReleasedSessions.delete(sessionId);
    this.unpausableSessions.delete(sessionId);
    this.forgetPause(sessionId);
    if (wasKeepTail) {
      this.onDroppabilityChanged(sessionId);
    }
  }
  markUnpausable(sessionId) {
    this.unpausableSessions.add(sessionId);
    this.forgetPause(sessionId);
  }
  forgetPause(sessionId) {
    this.pausedAtBySession.delete(sessionId);
    this.deliveries.forget(sessionId);
    this.dropRecordIfUnused(sessionId);
  }
  dropRecordIfUnused(sessionId) {
    const records = [this.pausedAtBySession, this.unpausableSessions, this.stallReleasedSessions];
    if (!records.some((record) => record.has(sessionId))) {
      this.recordIncarnation.delete(sessionId);
    }
  }
  onStall(sessionId, reason, incarnation) {
    if (!this.recordIncarnation.has(sessionId) || this.recordIncarnation.get(sessionId) !== incarnation) {
      return;
    }
    if (reason === "exited" || reason === "terminating") {
      this.markUnpausable(sessionId);
      return;
    }
    if (reason === "released") {
      this.unpausableSessions.delete(sessionId);
      this.forgetPause(sessionId);
      return;
    }
    if (this.deliveries.progressed(sessionId)) {
      if (this.pausedAtBySession.has(sessionId)) {
        this.resume(sessionId, reason === "input" ? "typed input" : "timeout watchdog, still draining");
      }
      return;
    }
    if (reason === "timeout") {
      this.releaseStalledSession(sessionId);
    }
  }
  releaseStalledSession(sessionId) {
    this.stallReleasedSessions.add(sessionId);
    this.onDroppabilityChanged(sessionId);
    if (this.pausedAtBySession.has(sessionId)) {
      this.resume(sessionId, "timeout watchdog, consumer stalled");
    }
    this.refresh();
  }
  isStallReleased(sessionId) {
    return this.stallReleasedSessions.has(sessionId);
  }
  clear(clientId) {
    if (clientId === undefined) {
      this.clients.clear();
      this.deliveries.clear();
    } else {
      this.clients.delete(clientId);
      this.deliveries.forgetClient(clientId);
    }
    this.refresh();
  }
  resume(sessionId, reason) {
    const pausedAt = this.pausedAtBySession.get(sessionId);
    this.forgetPause(sessionId);
    this.setPaused(sessionId, false);
    const pausedMs = pausedAt === undefined ? 0 : Date.now() - pausedAt;
    const suppressed = this.longPauseLog.admit(pausedMs, reason.startsWith("timeout"));
    if (suppressed === null) {
      return;
    }
    this.reportLongPause({
      sessionId,
      pausedMs,
      reason,
      sessionBacklogBytes: this.lastBytesBySession.get(sessionId) ?? 0,
      totalBacklogBytes: this.lastTotalBytes,
      suppressedSinceLast: suppressed
    });
  }
  getOrCreateClient(clientId) {
    let client = this.clients.get(clientId);
    if (!client) {
      client = {
        queuedChars: new Map,
        queuedMetadataBytes: new Map,
        pendingWriteBytes: new Map,
        maxEntryBytes: 0
      };
      this.clients.set(clientId, client);
    }
    return client;
  }
  pruneClient(clientId, client) {
    if (client.queuedChars.size === 0 && client.queuedMetadataBytes.size === 0 && client.pendingWriteBytes.size === 0) {
      this.clients.delete(clientId);
    }
  }
}

class DaemonStreamHeldRefill {
  flush;
  armed = new Map;
  constructor(flush) {
    this.flush = flush;
  }
  arm(clientId, noopFrame, write) {
    if (this.armed.has(clientId)) {
      return;
    }
    const refill = Symbol();
    this.armed.set(clientId, refill);
    write(noopFrame, () => {
      if (this.armed.get(clientId) !== refill) {
        return;
      }
      this.armed.delete(clientId);
      this.flush(clientId);
    });
  }
  clear(clientId) {
    if (clientId === undefined) {
      this.armed.clear();
    } else {
      this.armed.delete(clientId);
    }
  }
}

var STREAM_DATA_BATCH_INTERVAL_MS = process.platform === "win32" && "bun" in process.versions ? 4 : 2;
function createStreamQueueEntry(sessionId, data, sequenceChars, seq, transformed, control) {
  return {
    sessionId,
    data,
    sequenceChars,
    seq,
    transformed,
    control,
    retainedBytes: 0
  };
}
function createPendingStreamDataBatch() {
  return {
    timer: null,
    queue: [],
    queuedChars: 0,
    largestQueuedSessionChars: 0,
    queuedCharsBySession: new Map,
    queuedMetadataBytesBySession: new Map,
    droppableQueuedSessionIds: new Set
  };
}

function appendDaemonStreamData(batch, sessionId, data, options) {
  const last = batch.queue.at(-1);
  if (last !== undefined && last.sessionId === sessionId && last.control === undefined && !last.transformed && options.transformed !== true) {
    last.data += data;
    const rawLengthBefore = last.sequenceChars ?? last.data.length - data.length;
    const combinedRawLength = rawLengthBefore + (options.rawLength ?? data.length);
    last.sequenceChars = combinedRawLength === last.data.length ? undefined : combinedRawLength;
    last.seq = options.seq;
  } else {
    batch.queue.push(accountDaemonStreamEntry(batch, createStreamQueueEntry(sessionId, data, options.rawLength === undefined || options.rawLength === data.length ? undefined : options.rawLength, options.seq, options.transformed ? true : undefined, undefined)));
  }
  batch.queuedChars += data.length;
  const queuedAfter = (batch.queuedCharsBySession.get(sessionId) ?? 0) + data.length;
  batch.queuedCharsBySession.set(sessionId, queuedAfter);
  return queuedAfter;
}
function takeDaemonStreamSession(batch, sessionId) {
  const flushed = [];
  const retained = [];
  for (const entry of batch.queue) {
    if (entry.sessionId === sessionId) {
      flushed.push(entry);
      batch.queuedChars -= entry.data.length;
    } else {
      retained.push(entry);
    }
  }
  batch.queue = retained;
  batch.queuedCharsBySession.delete(sessionId);
  batch.queuedMetadataBytesBySession.delete(sessionId);
  batch.droppableQueuedSessionIds.delete(sessionId);
  if (batch.queue.length === 0 && batch.timer) {
    clearTimeout(batch.timer);
    batch.timer = null;
  }
  return flushed;
}
function flushDaemonStreamSession(batch, sessionId, maxLineBytes, frames, write) {
  for (const entry of takeDaemonStreamSession(batch, sessionId)) {
    if (entry.control) {
      write(frames.control(entry.control), false);
    } else {
      frames.data({ write }, entry.sessionId, entry.data, maxLineBytes, entry.sequenceChars ?? entry.data.length, entry.seq, entry.transformed);
    }
  }
}

var BACKGROUND_SESSION_KEEP_TAIL_CHARS = 512 * 1024;
var BACKGROUND_SESSION_MIN_KEEP_TAIL_CHARS = 64 * 1024;
var BACKGROUND_GLOBAL_KEEP_BUDGET_CHARS = 2 * 1024 * 1024;
function backgroundSessionKeepTailChars(droppableSessionsWithQueuedData) {
  return Math.min(BACKGROUND_SESSION_KEEP_TAIL_CHARS, Math.max(BACKGROUND_SESSION_MIN_KEEP_TAIL_CHARS, Math.floor(BACKGROUND_GLOBAL_KEEP_BUDGET_CHARS / Math.max(1, droppableSessionsWithQueuedData))));
}
function backgroundSessionDropCapChars(droppableSessionsWithQueuedData) {
  return backgroundSessionKeepTailChars(droppableSessionsWithQueuedData) * 2;
}
var DROPPED_QUERY_SALVAGE_MAX_CHARS = 4096;
function dropOldestQueuedForSession(batch, sessionId, keepTailChars, salvageDroppedData) {
  let toDrop = (batch.queuedCharsBySession.get(sessionId) ?? 0) - keepTailChars;
  if (toDrop <= 0) {
    return;
  }
  const totalDropped = toDrop;
  let droppedSequenceChars = 0;
  let salvaged = "";
  const salvageIntoCap = (dropped) => {
    if (salvaged.length >= DROPPED_QUERY_SALVAGE_MAX_CHARS) {
      return;
    }
    salvaged = (salvaged + salvageDroppedData(dropped)).slice(0, DROPPED_QUERY_SALVAGE_MAX_CHARS);
  };
  let existingGap = null;
  let insertGapAt = -1;
  for (let i = 0;i < batch.queue.length && toDrop > 0; i++) {
    const entry = batch.queue[i];
    if (entry.sessionId !== sessionId) {
      continue;
    }
    if (entry.control) {
      if (entry.control.event === "dataGap") {
        existingGap = entry.control;
      }
      continue;
    }
    if (entry.data.length <= toDrop) {
      toDrop -= entry.data.length;
      droppedSequenceChars += entry.sequenceChars ?? entry.data.length;
      salvageIntoCap(entry.data);
      if (insertGapAt === -1) {
        insertGapAt = i;
      }
      releaseDaemonStreamEntry(batch, entry);
      batch.queue.splice(i, 1);
      i--;
    } else {
      const cut = clampToSafeSplitIndex(entry.data, 0, toDrop);
      if (cut > 0) {
        const entrySequenceChars = entry.sequenceChars ?? entry.data.length;
        const cutSequenceChars = entrySequenceChars === 0 ? 0 : cut;
        droppedSequenceChars += cutSequenceChars;
        salvageIntoCap(entry.data.slice(0, cut));
        entry.data = entry.data.slice(cut);
        const remainingSequenceChars = entrySequenceChars - cutSequenceChars;
        entry.sequenceChars = remainingSequenceChars === entry.data.length ? undefined : remainingSequenceChars;
        if (insertGapAt === -1) {
          insertGapAt = i;
        }
      }
      toDrop = 0;
    }
  }
  const dropped = totalDropped - toDrop;
  if (dropped <= 0) {
    return;
  }
  batch.queuedChars -= dropped;
  batch.queuedCharsBySession.set(sessionId, Math.max(0, (batch.queuedCharsBySession.get(sessionId) ?? 0) - dropped));
  if (existingGap) {
    const priorSequenceChars = existingGap.payload.sequenceChars ?? existingGap.payload.droppedChars;
    existingGap.payload.droppedChars += dropped;
    existingGap.payload.sequenceChars = priorSequenceChars + droppedSequenceChars;
  } else {
    recordDaemonStreamBacklogEvent("backgroundKeepTailDrop", {
      sessionIdSuffix: sessionId.slice(-10),
      droppedChars: dropped
    });
    batch.queue.splice(Math.max(0, insertGapAt), 0, accountDaemonStreamEntry(batch, createStreamQueueEntry(sessionId, "", undefined, undefined, undefined, {
      type: "event",
      event: "dataGap",
      sessionId,
      payload: { droppedChars: dropped, sequenceChars: droppedSequenceChars }
    })));
    insertGapAt = Math.max(0, insertGapAt) + 1;
  }
  if (salvaged.length > 0) {
    const at = existingGap ? batch.queue.findIndex((e) => e.control === existingGap) + 1 : insertGapAt;
    batch.queue.splice(at, 0, accountDaemonStreamEntry(batch, createStreamQueueEntry(sessionId, salvaged, 0, undefined, undefined, undefined)));
    batch.queuedChars += salvaged.length;
    batch.queuedCharsBySession.set(sessionId, (batch.queuedCharsBySession.get(sessionId) ?? 0) + salvaged.length);
  }
}

function evaluateDroppableEnqueue(batch, sessionId, queuedBefore, queuedAfter, isSessionDroppable, salvageDroppedData) {
  batch.largestQueuedSessionChars = Math.max(batch.largestQueuedSessionChars, queuedAfter);
  let sessionDroppable;
  if (queuedBefore <= 0) {
    sessionDroppable = isSessionDroppable(sessionId);
    if (queuedAfter > 0 && sessionDroppable) {
      batch.droppableQueuedSessionIds.add(sessionId);
    } else {
      batch.droppableQueuedSessionIds.delete(sessionId);
    }
  } else {
    sessionDroppable = batch.droppableQueuedSessionIds.has(sessionId);
  }
  if (!sessionDroppable) {
    return false;
  }
  const droppableQueued = batch.droppableQueuedSessionIds.size;
  const dropCap = backgroundSessionDropCapChars(droppableQueued);
  if (batch.largestQueuedSessionChars <= dropCap) {
    batch.lastEvaluatedDroppableSessionCount = droppableQueued;
    return false;
  }
  const keepTail = backgroundSessionKeepTailChars(droppableQueued);
  if (queuedAfter > dropCap) {
    dropOldestQueuedForSession(batch, sessionId, keepTail, salvageDroppedData);
  }
  if (droppableQueued > (batch.lastEvaluatedDroppableSessionCount ?? 0)) {
    for (const [queuedSessionId, queued] of Array.from(batch.queuedCharsBySession)) {
      if (queued > dropCap && queuedSessionId !== sessionId && batch.droppableQueuedSessionIds.has(queuedSessionId)) {
        dropOldestQueuedForSession(batch, queuedSessionId, keepTail, salvageDroppedData);
      }
    }
  }
  batch.lastEvaluatedDroppableSessionCount = droppableQueued;
  return true;
}
function refreshDroppableSessionMembership(batches, sessionId, droppable) {
  for (const batch of batches) {
    if ((batch.queuedCharsBySession.get(sessionId) ?? 0) > 0 && droppable) {
      batch.droppableQueuedSessionIds.add(sessionId);
    } else {
      batch.droppableQueuedSessionIds.delete(sessionId);
    }
  }
}

var SHALLOW_SOCKET_WRITE_GATE_BYTES = process.env.ORCA_DAEMON_SHALLOW_SOCKET_GATE === "0" ? Number.POSITIVE_INFINITY : 128 * 1024;
var BULK_WRITE_SLICE_CHARS = 64 * 1024;
var HELD_WRITE_THROUGH_TOTAL_CHARS = 32 * 1024 * 1024;
var SMALL_SESSION_HOLD_BYPASS_CHARS = 4 * 1024;

class DaemonStreamDataBatcher {
  pendingByClient = new Map;
  getClient;
  maxLineBytes;
  backpressure;
  heldRefill = new DaemonStreamHeldRefill((clientId) => this.flush(clientId));
  isSessionDroppable;
  salvageDroppedData;
  constructor(getClient, options = {}) {
    this.getClient = getClient;
    this.maxLineBytes = Math.max(1, options.maxLineBytes ?? NDJSON_MAX_LINE_BYTES);
    const isBackgroundDroppable = options.isSessionDroppable ?? (() => false);
    this.isSessionDroppable = (sessionId) => this.backpressure?.isStallReleased(sessionId) === true || isBackgroundDroppable(sessionId);
    this.salvageDroppedData = options.salvageDroppedData ?? (() => "");
    this.backpressure = options.onProducerBackpressureChanged ? new DaemonStreamBackpressure(options.onProducerBackpressureChanged, this.isSessionDroppable, (sessionId) => this.refreshSessionDroppability(sessionId), options) : undefined;
  }
  enqueue(clientId, sessionId, data, options = {}) {
    const client = this.getClient(clientId);
    if (!client?.streamSocket || client.streamSocket.destroyed) {
      return;
    }
    this.backpressure?.noteSessionOutput(sessionId);
    const batch = this.getOrCreateBatch(clientId);
    const queuedAfter = appendDaemonStreamData(batch, sessionId, data, options);
    const queuedBefore = queuedAfter - data.length;
    const mayHaveDropped = evaluateDroppableEnqueue(batch, sessionId, queuedBefore, queuedAfter, this.isSessionDroppable, this.salvageDroppedData);
    this.updateBackpressure(clientId, batch, mayHaveDropped ? undefined : sessionId);
    if (options.flushImmediately === true && (!batch.droppableQueuedSessionIds.has(sessionId) || client.streamSocket.writableLength < SHALLOW_SOCKET_WRITE_GATE_BYTES) && (batch.queuedCharsBySession.get(sessionId) ?? 0) <= (options.flushMaxChars ?? Number.POSITIVE_INFINITY)) {
      this.flushSession(clientId, sessionId);
      return;
    }
    if (!batch.timer) {
      batch.timer = setTimeout(() => this.flush(clientId), STREAM_DATA_BATCH_INTERVAL_MS);
    }
  }
  enqueueControlEvent(clientId, sessionId, control) {
    const client = this.getClient(clientId);
    if (!client?.streamSocket || client.streamSocket.destroyed) {
      return;
    }
    const batch = this.getOrCreateBatch(clientId);
    batch.queue.push(accountDaemonStreamEntry(batch, createStreamQueueEntry(sessionId, "", undefined, undefined, undefined, control)));
    this.updateBackpressure(clientId, batch);
    if (!batch.timer) {
      batch.timer = setTimeout(() => this.flush(clientId), STREAM_DATA_BATCH_INTERVAL_MS);
    }
  }
  refreshSessionDroppability(sessionId) {
    const droppable = this.isSessionDroppable(sessionId);
    refreshDroppableSessionMembership(this.pendingByClient.values(), sessionId, droppable);
    this.backpressure?.refresh();
  }
  getOrCreateBatch(clientId) {
    let batch = this.pendingByClient.get(clientId);
    if (!batch) {
      batch = createPendingStreamDataBatch();
      this.pendingByClient.set(clientId, batch);
    }
    return batch;
  }
  queuedCharsForClient(clientId) {
    return this.pendingByClient.get(clientId)?.queuedChars ?? 0;
  }
  flush(clientId) {
    const batch = this.pendingByClient.get(clientId);
    if (!batch) {
      return;
    }
    if (batch.timer) {
      clearTimeout(batch.timer);
      batch.timer = null;
    }
    const client = this.getClient(clientId);
    if (!client?.streamSocket || client.streamSocket.destroyed) {
      this.clear(clientId);
      return;
    }
    const socket = client.streamSocket;
    const frames = streamFramesFor(client.streamFraming);
    let heldSessions = null;
    let retained = null;
    let writeSessionId = "";
    const dataSink = {
      write: (line) => this.write(clientId, writeSessionId, socket, line)
    };
    let queueHead = 0;
    while (queueHead < batch.queue.length) {
      const entry = batch.queue[queueHead];
      const socketDeep = (socket.writableLength ?? 0) >= SHALLOW_SOCKET_WRITE_GATE_BYTES;
      if (entry.control) {
        queueHead += 1;
        if (heldSessions?.has(entry.sessionId) === true || socketDeep && entry.control.event === "dataGap") {
          (heldSessions ??= new Set).add(entry.sessionId);
          (retained ??= []).push(entry);
          continue;
        }
        releaseDaemonStreamEntry(batch, entry);
        const control = frames.control(entry.control);
        this.write(clientId, entry.sessionId, socket, control, undefined, false);
        continue;
      }
      if (socketDeep && batch.queuedChars <= HELD_WRITE_THROUGH_TOTAL_CHARS) {
        const sessionHeld = batch.queuedCharsBySession.get(entry.sessionId) ?? 0;
        if (heldSessions?.has(entry.sessionId) === true || batch.droppableQueuedSessionIds.has(entry.sessionId) || sessionHeld > SMALL_SESSION_HOLD_BYPASS_CHARS) {
          (heldSessions ??= new Set).add(entry.sessionId);
          (retained ??= []).push(entry);
          queueHead += 1;
          continue;
        }
      } else if (socketDeep) {
        recordDaemonStreamBacklogEvent("heldWriteThrough", {
          heldChars: batch.queuedChars,
          socketBufferedBytes: socket.writableLength ?? 0
        });
      }
      const end = entry.transformed || entry.data.length <= BULK_WRITE_SLICE_CHARS ? entry.data.length : clampToSafeBulkWriteSplitIndex(entry.data, BULK_WRITE_SLICE_CHARS);
      const slice = end === entry.data.length ? entry.data : entry.data.slice(0, end);
      const entrySequenceChars = entry.sequenceChars ?? entry.data.length;
      const sliceSequenceChars = entry.transformed ? entrySequenceChars : entrySequenceChars === 0 ? 0 : slice.length;
      if (end >= entry.data.length) {
        queueHead += 1;
        releaseDaemonStreamEntry(batch, entry);
      } else {
        entry.data = entry.data.slice(end);
        const remainingSequenceChars = entrySequenceChars - sliceSequenceChars;
        entry.sequenceChars = remainingSequenceChars === entry.data.length ? undefined : remainingSequenceChars;
      }
      batch.queuedChars -= slice.length;
      const sessionHeldAfter = (batch.queuedCharsBySession.get(entry.sessionId) ?? slice.length) - slice.length;
      if (sessionHeldAfter <= 0) {
        batch.queuedCharsBySession.delete(entry.sessionId);
        batch.droppableQueuedSessionIds.delete(entry.sessionId);
      } else {
        batch.queuedCharsBySession.set(entry.sessionId, sessionHeldAfter);
      }
      writeSessionId = entry.sessionId;
      frames.data(dataSink, entry.sessionId, slice, this.maxLineBytes, sliceSequenceChars, entry.seq, entry.transformed);
    }
    this.updateBackpressure(clientId, batch);
    if (retained !== null && retained.length > 0) {
      batch.queue = retained;
      if (!socket.destroyed) {
        const sessionId = retained[0].sessionId;
        this.heldRefill.arm(clientId, frames.noop(sessionId), (line, complete) => this.write(clientId, sessionId, socket, line, complete, false));
      }
      return;
    }
    this.pendingByClient.delete(clientId);
  }
  write(clientId, sessionId, socket, line, onComplete, carriesSessionOutput = true) {
    if (this.backpressure) {
      this.backpressure.write(clientId, sessionId, socket, line, onComplete, carriesSessionOutput);
    } else {
      socket.write(line, onComplete);
    }
  }
  updateBackpressure(clientId, batch, appended) {
    this.backpressure?.setQueued(clientId, batch.queuedCharsBySession, batch.queuedMetadataBytesBySession, appended);
  }
  flushSession(clientId, sessionId) {
    const batch = this.pendingByClient.get(clientId);
    if (!batch) {
      return;
    }
    const client = this.getClient(clientId);
    if (!client?.streamSocket || client.streamSocket.destroyed) {
      this.clear(clientId);
      return;
    }
    const socket = client.streamSocket;
    const frames = streamFramesFor(client.streamFraming);
    flushDaemonStreamSession(batch, sessionId, this.maxLineBytes, frames, (line, carries) => this.write(clientId, sessionId, socket, line, undefined, carries));
    if (batch.queue.length === 0) {
      this.pendingByClient.delete(clientId);
    }
    this.updateBackpressure(clientId, batch);
  }
  replaceStream(clientId) {
    const batch = this.pendingByClient.get(clientId);
    if (batch?.timer) {
      clearTimeout(batch.timer);
      batch.timer = null;
    }
    this.heldRefill.clear(clientId);
    this.backpressure?.clear(clientId);
  }
  clear(clientId) {
    const batches = clientId === undefined ? Array.from(this.pendingByClient.entries()) : [[clientId, this.pendingByClient.get(clientId)]];
    for (const [id, batch] of batches) {
      if (batch?.timer) {
        clearTimeout(batch.timer);
      }
      this.pendingByClient.delete(id);
    }
    this.heldRefill.clear(clientId);
    this.backpressure?.clear(clientId);
  }
}

var [, , scenario, chatsArg, mbArg, rateArg, clientJs] = process.argv;
var chats = +chatsArg;
var mb = +mbArg;
var rate = +rateArg;
var dir = mkdtempSync(join3(process.env.TMPDIR, "rb-"));
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
var pipe = (n) => process.platform === "win32" ? "\\\\.\\pipe\\" + n + process.pid : join3(dir, n);
var sockPath = pipe("s");
var sock;
var got = Promise.withResolvers();
var server = net.createServer((s) => {
  sock = s;
  s.on("error", () => {});
  got.resolve();
});
await new Promise((r) => server.listen(sockPath, r));
var out = [];
var client = spawn(process.execPath, [clientJs, sockPath, String(rate), scenario], { stdio: ["pipe", "pipe", "inherit"] });
client.stdout.on("data", (d) => out.push(String(d)));
await got.promise;
var paused = new Set;
var b = new DaemonStreamDataBatcher(() => ({ streamSocket: sock, streamFraming: undefined }), {
  onProducerBackpressureChanged: (id, p) => {
    p ? paused.add(id) : paused.delete(id);
    return true;
  }
});
var mk = (i) => {
  const stdout = new PassThrough;
  const managed = { child: { stdout, stdin: new PassThrough, pid: 4242 }, onExit: () => {}, stderrTail: () => "", close: async () => ({ root: "exited", tree: null }) };
  return { stdout, relay: new ProviderRelay({ relayId: "r-" + i, chatKey: "c" + i, managed, spoolPath: join3(dir, i + ".nd"), onSettled: () => {}, onDetached: () => {} }) };
};
var lineBytes = 4096;
var relays = Array.from({ length: chats }, (_, i) => mk(i));
var per = Math.round(mb * 1048576 / lineBytes);
for (const r of relays) {
  for (let n = 1;n <= per; n++) {
    if (!r.stdout.write(JSON.stringify({ method: "n", params: { n, x: "x".repeat(lineBytes - 45) } }) + `
`))
      await new Promise((k) => r.stdout.once("drain", k));
  }
}
await sleep(500);
globalThis.gc?.();
var peakSock = 0;
var peakRss = 0;
var base = process.memoryUsage().rss;
var mon = setInterval(() => {
  peakRss = Math.max(peakRss, process.memoryUsage().rss);
}, 5);
var w = sock.write.bind(sock);
sock.write = (...a) => {
  const r = w(...a);
  peakSock = Math.max(peakSock, sock.writableLength);
  return r;
};
var go = true;
var chunk = "y".repeat(16384);
var flood = setInterval(() => {
  for (let k = 0;k < 16 && !paused.has("flood"); k++)
    b.enqueue("app", "flood", chunk);
}, 1);
var tn = 0;
var live = setInterval(() => b.enqueue("app", "live", `<${++tn}:${Date.now()}>`), 10);
var echo = setInterval(() => b.enqueue("app", "echo", `<${++tn}:${Date.now()}>`, { flushImmediately: true, flushMaxChars: 1024 }), 50);
var terms = chats > 1 ? setInterval(() => {
  for (let i = 0;i < chats; i++)
    b.enqueue("app", "t" + i, "z".repeat(200));
}, 50) : null;
await sleep(1500);
client.stdin.write(`mark
`);
var t0 = performance.now();
var done = [];
if (scenario === "stopped") {
  client.stdin.write(`stop
`);
  await sleep(200);
}
var att = relays.map((r) => r.relay.attach("app", { socket: sock }, 0).then(() => done.push(Math.round(performance.now() - t0)), (e) => done.push(-1)));
if (scenario === "cut") {
  const r = relays[0];
  let n = per;
  const say = () => r.stdout.write(JSON.stringify({ method: "n", params: { n: ++n } }) + `
`);
  const talk = setInterval(say, 3);
  await sleep(400);
  client.stdin.write(`report
`);
  await sleep(150);
  const first = JSON.parse(out.join(""));
  let res = [];
  let from = first.lastSeqMax;
  sock.destroy();
  await att[0];
  await sleep(200);
  const p2 = pipe("s2");
  const got2 = Promise.withResolvers();
  const srv2 = net.createServer((s) => {
    s.on("error", () => {});
    got2.resolve(s);
  });
  await new Promise((r) => srv2.listen(p2, r));
  const o2 = [];
  const c2 = spawn(process.execPath, [clientJs, p2, String(rate), "x", String(from)], { stdio: ["pipe", "pipe", "inherit"] });
  c2.stdout.on("data", (d) => o2.push(String(d)));
  sock = await got2.promise;
  const reply = await r.relay.attach("app", { socket: sock }, from);
  await sleep(300);
  clearInterval(talk);
  await sleep(500);
  c2.stdin.write(`report
`);
  await sleep(300);
  const second = JSON.parse(o2.join(""));
  console.log(JSON.stringify({ rt: process.versions.bun ? "bun" : "node", cutAttach: done, firstReached: from, firstWrong: first.wrong, printed: n, replayThrough: reply.replayThroughSeq, secondReached: second.lastSeqMax, secondWrong: second.wrong }));
  c2.kill("SIGKILL");
  rmSync(dir, { recursive: true, force: true });
  process.exit(0);
}
for (let k = 1;k <= 20; k++) {
  for (const r of relays)
    r.stdout.write(JSON.stringify({ method: "n", params: { n: per + k } }) + `
`);
  await sleep(2);
}
await Promise.race([Promise.all(att), sleep(scenario === "stopped" ? 3000 : 20000)]);
var elapsed = Math.round(performance.now() - t0);
var peakAt = peakSock;
await sleep(300);
client.stdin.write(`report
`);
if (scenario === "stopped") {
  client.kill("SIGKILL");
} else
  await sleep(1500);
go = false;
clearInterval(flood);
clearInterval(live);
clearInterval(echo);
clearInterval(mon);
terms && clearInterval(terms);
done.sort((x, y) => x - y);
console.log(JSON.stringify({ rt: process.versions.bun ? "bun" : "node", scenario, chats, mb, attached: done.filter((d) => d >= 0).length, firstMs: done[0], lastMs: done.at(-1), elapsed, peakSocketKB: Math.round(peakAt / 1024), rssGrowthMB: Math.round((peakRss - base) / 1048576), client: out.join("").trim() }));
client.kill("SIGKILL");
sock.destroy();
server.close();
rmSync(dir, { recursive: true, force: true });
process.exit(0);
