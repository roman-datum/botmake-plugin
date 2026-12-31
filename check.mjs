// Checks everything this repository gives to users. The plugin may contain only
// text skills and the address of the BotMake server: nothing that runs on a user's computer.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const PLUGIN = "plugins/instabot/";
const FILES = [
  /^(README\.md|check\.mjs|check\.test\.mjs)$/,
  /^\.github\/workflows\/check\.yml$/,
  /^\.claude-plugin\/marketplace\.json$/,
  /^plugins\/instabot\/\.claude-plugin\/plugin\.json$/,
  /^plugins\/instabot\/\.mcp\.json$/,
  /^plugins\/instabot\/skills\/[a-z0-9-]+\/SKILL\.md$/,
  /^plugins\/instabot\/skills\/[a-z0-9-]+\/references\/[a-z0-9-]+\.md$/,
];
const REQUIRED = [".claude-plugin/marketplace.json", `${PLUGIN}.claude-plugin/plugin.json`, `${PLUGIN}.mcp.json`];
const MCP = { mcpServers: { instabot: { type: "http", url: "https://instabot-api.vibe-coding.su/mcp" } } };
const HOSTS = ["instabot-api.vibe-coding.su", "direct.botmake.site", "www.instagram.com", "claude.ai", "github.com"];

const CONTENT = [
  ["скрытые символы", /[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF\u{E0000}-\u{E007F}]/u],
  ["команда, которую Claude выполнит при открытии скилла", /!`|(`{3,}|~{3,})\s*!/],
  ["приватный ключ", /-----BEGIN [A-Z ]*PRIVATE KEY/],
  ["ключ или токен", /\b(sk-[\w-]{16,}|gh[pousr]_\w{20,}|github_pat_\w{20,}|xox[abeoprs]-[\w-]{10,}|AKIA[A-Z0-9]{16}|AIza[\w-]{30,}|EAA[A-Za-z0-9]{20,}|IG[A-Z]{2}[A-Za-z0-9_-]{30,}|eyJ[\w-]{10,}\.[\w-]{10,}|\d{8,10}:[\w-]{35})/],
  ["длинная случайная строка, похожая на ключ", /(?=[A-Za-z0-9_-]*\d)(?=[A-Za-z0-9_-]*[A-Za-z])\b[A-Za-z0-9_-]{28,}\b/],
  ["почта", /[\w.+-]+@[\w-]+\.[a-z]{2,}/i],
  ["телефон", /\+\d[\d\s()-]{9,}\d/],
  ["IP-адрес", /\b\d{1,3}(\.\d{1,3}){3}\b/],
];

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const onlyKeys = (object, keys) => Object.keys(object).every(key => keys.includes(key));

/** files: { path: text }. Returns a list of problems; empty means safe to publish. */
export function check(files) {
  const problems = [];
  const fail = (path, text) => problems.push(`${path}: ${text}`);
  const json = path => {
    if (files[path] === undefined) return null;
    try { return JSON.parse(files[path]); } catch { fail(path, "неверный JSON"); return null; }
  };
  for (const path of REQUIRED) if (files[path] === undefined) fail(path, "файла нет");
  for (const [path, text] of Object.entries(files)) {
    if (!FILES.some(pattern => pattern.test(path))) fail(path, "такому файлу здесь не место");
    if (path.startsWith("check.") || path.startsWith(".github/")) continue;
    for (const [name, pattern] of CONTENT) if (pattern.test(text)) fail(path, name);
    for (const [, scheme, host] of text.matchAll(/\b([a-z][a-z0-9+.-]*):\/\/([^\s/"'`<>)\]?#]*)/gi)) {
      if (scheme.toLowerCase() !== "https" || !HOSTS.includes(host.toLowerCase())) fail(path, `чужой адрес ${scheme}://${host}`);
    }
    if (path.endsWith("/SKILL.md")) {
      const head = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1].split("\n") ?? [];
      if (head.length !== 2 || !/^name: [a-z0-9-]+$/.test(head[0]) || !/^description: \S/.test(head[1])) {
        fail(path, "в шапке скилла разрешены только name и description, по одной строке");
      }
    }
  }
  const mcp = json(`${PLUGIN}.mcp.json`);
  if (mcp && !same(mcp, MCP)) fail(`${PLUGIN}.mcp.json`, "разрешён только сервер BotMake");
  const plugin = json(`${PLUGIN}.claude-plugin/plugin.json`);
  if (plugin && (!onlyKeys(plugin, ["name", "version", "description", "author"]) || plugin.name !== "instabot" || !/^\d+\.\d+\.\d+$/.test(plugin.version))) {
    fail(`${PLUGIN}.claude-plugin/plugin.json`, "разрешены только name, version, description и author");
  }
  const market = json(".claude-plugin/marketplace.json");
  if (market) {
    const [entry, ...rest] = market.plugins ?? [];
    if (!onlyKeys(market, ["name", "description", "owner", "plugins"]) || market.name !== "instabot" || rest.length || !entry
      || !onlyKeys(entry, ["name", "source", "description"]) || entry.name !== "instabot" || entry.source !== "./plugins/instabot") {
      fail(".claude-plugin/marketplace.json", "разрешён только плагин instabot из этого репозитория");
    }
  }
  return problems;
}

/** Users receive an update only when the version grows. */
export function newer(next, previous) {
  const [a, b] = [next, previous].map(version => version.split(".").map(Number));
  const index = a.findIndex((part, i) => part !== b[i]);
  return index !== -1 && a[index] > b[index];
}

function main() {
  const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const problems = [], files = {};
  for (const line of git("ls-files", "-sz").split("\0").filter(Boolean)) {
    const [, mode, path] = /^(\d+) \w+ \d\t([\s\S]+)$/.exec(line);
    if (mode !== "100644") { problems.push(`${path}: ссылки, подмодули и исполняемые файлы запрещены`); continue; }
    files[path] = readFileSync(path, "utf8");
  }
  problems.push(...check(files));
  const base = process.argv[process.argv.indexOf("--base") + 1];
  if (process.argv.includes("--base") && base && !/^0+$/.test(base)) {
    const manifest = `${PLUGIN}.claude-plugin/plugin.json`;
    const changed = git("diff", "--name-only", base, "HEAD", "--", PLUGIN).trim();
    if (changed && !newer(JSON.parse(files[manifest]).version, JSON.parse(git("show", `${base}:${manifest}`)).version)) {
      problems.push(`${manifest}: плагин изменился, поднимите version, иначе пользователи не получат обновление`);
    }
  }
  if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
  console.log(`OK: ${Object.keys(files).length} файлов`);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
