import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const src = resolve(__dirname, "../src");
const sources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? sources(join(dir, entry.name)) : /\.(ts|vue)$/.test(entry.name) ? [join(dir, entry.name)] : []);

describe("what ships", () => {
  // Debug traces end up in the app's console; `warn` and `error` are for the developer on purpose.
  it("logs nothing with console.log, debug or info", () => {
    const found = sources(src).flatMap((file) =>
      readFileSync(file, "utf8").split("\n").flatMap((line, i) =>
        /console\.(log|debug|info)\(/.test(line) ? [`${relative(src, file)}:${i + 1}`] : []));
    expect(found).toEqual([]);
  });
});
