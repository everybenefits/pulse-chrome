import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(join(root, "package.json"));

function readJson(relativePath) {
  return JSON.parse(readFileSync(join(root, relativePath), "utf8"));
}

function parseSemver(version) {
  const match = String(version).match(/^(\d+)\.(\d+)\.(\d+)/);
  assert.ok(match, `expected a semver version, got ${version}`);
  return match.slice(1).map(Number);
}

function isAtLeast(version, minimum) {
  const left = parseSemver(version);
  const right = parseSemver(minimum);
  for (let i = 0; i < 3; i += 1) {
    if (left[i] > right[i]) return true;
    if (left[i] < right[i]) return false;
  }
  return true;
}

describe("package dependency layout", () => {
  it("does not declare next as a runtime or peer dependency", () => {
    const pkg = readJson("package.json");
    assert.equal(pkg.dependencies?.next, undefined);
    assert.equal(pkg.peerDependencies?.next, undefined);
    assert.equal(pkg.optionalDependencies?.next, undefined);
  });

  it("publishes only dist and src", () => {
    const pkg = readJson("package.json");
    assert.deepEqual(pkg.files, ["dist", "src"]);
  });

  it("resolves the next-intl peer install of next to 16.4.5 or later", () => {
    const lockfile = readFileSync(join(root, "pnpm-lock.yaml"), "utf8");
    const match = lockfile.match(/^\s+next@(\d+\.\d+\.\d+):/m);
    assert.ok(match, "expected next to appear in pnpm-lock.yaml");
    assert.equal(
      isAtLeast(match[1], "16.4.5"),
      true,
      `lockfile next ${match[1]} is below 16.4.5`,
    );

    const nextIntlRequire = createRequire(require.resolve("next-intl"));
    const installed = nextIntlRequire("next/package.json").version;
    assert.equal(
      isAtLeast(installed, "16.4.5"),
      true,
      `installed next ${installed} is below 16.4.5`,
    );
  });
});
