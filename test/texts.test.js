import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

import { planVideoRequest } from "../src/flatkey.js";
import { SERVER_VERSION } from "../src/server.js";

// What the README and the registry file say has to match the program.

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const picture = { url: "https://example.com/a.png", kind: "image" };
const clip = { url: "https://example.com/a.mp4", kind: "video", role: "reference_video" };
const takes = (model, options = {}) => {
  try {
    planVideoRequest({ model, prompt: "waves", ...options });
    return true;
  } catch {
    return false;
  }
};

test("the README's table of video models matches the program", async () => {
  const rows = (await read("README.md")).split("\n")
    .map((line) => /^\| `([^`]+)` \| ([^|]*\d[pPkK][^|]*) \| (\d+) to (\d+) \| (\d+|none) \| (\d+|none) \|$/.exec(line))
    .filter(Boolean);
  assert.equal(rows.length, 16);
  for (const [, model, resolutions, shortest, longest, pictures, clips] of rows) {
    const named = resolutions.split(", ");
    for (const resolution of ["480p", "720p", "768P", "1080p", "2K", "4k"]) {
      assert.equal(takes(model, { resolution }), named.includes(resolution), `${model} ${resolution}`);
    }
    const [from, to] = [Number(shortest), Number(longest)];
    for (const [duration, expected] of [[from - 1, false], [from, true], [to, true], [to + 1, false]]) {
      assert.equal(takes(model, { duration }), expected, `${model} ${duration} seconds`);
    }
    for (const [entry, most] of [[picture, pictures], [clip, clips]]) {
      const count = most === "none" ? 0 : Number(most);
      assert.equal(takes(model, { media: Array(count).fill(entry) }), true, `${model} ${count} ${entry.kind}`);
      assert.equal(takes(model, { media: Array(count + 1).fill(entry) }), false, `${model} ${count + 1} ${entry.kind}`);
    }
    const frames = [{ ...picture, role: "first_frame" }, { ...picture, role: "last_frame" }];
    assert.equal(takes(model, { media: frames.slice(0, 1) }), true, `${model} first frame`);
    assert.equal(takes(model, { media: frames }), !model.startsWith("grok"), `${model} last frame`);
    assert.equal(takes(model, { ratio: "9:16" }), !model.startsWith("kling"), `${model} ratio`);
  }
});

test("package.json, server.json and the program name the same version and server", async () => {
  const [pack, registry] = (await Promise.all([read("package.json"), read("server.json")])).map(JSON.parse);
  assert.equal(pack.version, SERVER_VERSION);
  assert.equal(registry.version, SERVER_VERSION);
  assert.equal(pack.mcpName, registry.name);
  // The registry takes at most 100 characters.
  assert.ok(registry.description.length <= 100);
});

test("the files for Gemini CLI and Grok Build name this version, the hosted address and the key", async () => {
  const files = ["server.json", "gemini-extension.json", ".cursor-plugin/plugin.json", "mcp.json"];
  const [registry, gemini, plugin, servers] = (await Promise.all(files.map((path) => read(path)))).map(JSON.parse);
  const { url } = registry.remotes[0];
  const headers = { Authorization: "Bearer ${FLATKEY_API_KEY}" };
  assert.equal(gemini.version, SERVER_VERSION);
  assert.deepEqual(gemini.mcpServers, { flatkey: { httpUrl: url, headers } });
  assert.deepEqual(gemini.settings.map((setting) => [setting.envVar, setting.sensitive]), [["FLATKEY_API_KEY", true]]);
  assert.equal(plugin.version, SERVER_VERSION);
  assert.deepEqual(plugin.variables.required, ["FLATKEY_API_KEY"]);
  assert.deepEqual(servers.mcpServers, { flatkey: { type: "http", url, headers } });
  await Promise.all([plugin.logo, plugin.mcpServers].map((path) => read(path)));
});

test("the setup texts in the README are valid JSON and name the hosted address", async () => {
  const readme = await read("README.md");
  const blocks = [...readme.matchAll(/```json\n([\s\S]*?)```/g)].map((match) => JSON.parse(match[1]));
  assert.equal(blocks.length, 4);
  const { remotes } = JSON.parse(await read("server.json"));
  assert.equal(blocks[0].mcpServers.flatkey.url, remotes[0].url);
  assert.equal(blocks[1].servers.flatkey.url, remotes[0].url);
});
