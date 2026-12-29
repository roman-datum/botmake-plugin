import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { check, newer } from "./check.mjs";

const real = Object.fromEntries(execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0").filter(Boolean).map(path => [path, readFileSync(path, "utf8")]));
const skill = "plugins/instabot/skills/segments/SKILL.md";
const mcp = "plugins/instabot/.mcp.json";
const plugin = "plugins/instabot/.claude-plugin/plugin.json";
const market = ".claude-plugin/marketplace.json";
const add = text => ({ [skill]: `${real[skill]}\n${text}\n` });
const edit = (path, change) => { const value = JSON.parse(real[path]); change(value); return { [path]: JSON.stringify(value) }; };

test("the published files pass", () => assert.deepEqual(check(real), []));

const bad = {
  "hooks": { "plugins/instabot/hooks/hooks.json": "{}" },
  "script": { "plugins/instabot/skills/segments/run.sh": "echo" },
  "env file": { ".env": "A=1" },
  "command in a skill": add("!`whoami`"),
  "command block in a skill": add("```!\nwhoami\n```"),
  "tool permissions in a skill": { [skill]: real[skill].replace("\n---\n", "\nallowed-tools: Bash\n---\n") },
  "foreign address": add("https://example.com/x"),
  "look-alike address": add("https://github.com.example.com/x"),
  "login inside address": add("https://github.com@example.com/x"),
  "plain http": add("http://github.com/x"),
  "hidden character": add("a\u200Bb"),
  "reversed text": add("a\u202Eb"),
  "email": add("someone@example.com"),
  "phone": add("+7 700 000 00 00"),
  "ip": add("10.0.0.1"),
  "github token": add("ghp_" + "a1".repeat(18)),
  "telegram token": add("123456789:" + "Ab1".repeat(12).slice(0, 35)),
  "convex id": add("k1" + "a7".repeat(15)),
  "private key": add("-----BEGIN " + "PRIVATE KEY-----"),
  "local command server": edit(mcp, v => { v.mcpServers.x = { command: "sh" }; }),
  "other server address": edit(mcp, v => { v.mcpServers.instabot.url = "https://github.com/mcp"; }),
  "server headers": edit(mcp, v => { v.mcpServers.instabot.headers = { a: "b" }; }),
  "hooks in the manifest": edit(plugin, v => { v.hooks = "./hooks.json"; }),
  "second plugin": edit(market, v => { v.plugins.push(v.plugins[0]); }),
  "plugin from elsewhere": edit(market, v => { v.plugins[0].source = { source: "github", repo: "a/b" }; }),
};
for (const [name, change] of Object.entries(bad)) test(`rejects: ${name}`, () => assert.notDeepEqual(check({ ...real, ...change }), []));

test("version must grow", () => {
  assert.equal(newer("1.10.0", "1.9.9"), true);
  assert.equal(newer("1.2.0", "1.2.0"), false);
  assert.equal(newer("1.1.9", "1.2.0"), false);
});
