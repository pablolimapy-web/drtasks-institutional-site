import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

const home = read("../app/home.css");
const header = read("../app/site-v82.css");

test("hero CTA hover has lift, light sweep, arrow travel and tactile press", () => {
  assert.match(home, /\/\* v41 — hero CTA interaction \*\/[\s\S]*?\.hero-commercial \.hero-actions \.button\s*\{[\s\S]*?position:\s*relative[\s\S]*?overflow:\s*hidden/);
  assert.match(home, /\.hero-commercial \.hero-actions \.button::before\s*\{[\s\S]*?linear-gradient[\s\S]*?translateX\(-145%\)/);
  assert.match(home, /\.hero-commercial \.hero-actions \.button:hover::before\s*\{[\s\S]*?translateX\(145%\)/);
  assert.match(home, /\.hero-commercial \.hero-actions \.button-primary:hover\s*\{[\s\S]*?translateY\(-3px\)[\s\S]*?scale\(1\.018\)/);
  assert.match(home, /\.hero-commercial \.hero-actions \.button-primary:hover svg\s*\{[\s\S]*?translateX\(4px\)/);
  assert.match(home, /\.hero-commercial \.hero-actions \.button:active\s*\{[\s\S]*?scale\(\.98\)/);
});

test("SITE01 header CTA and burger use the v82 motion", () => {
  assert.match(header, /\.v82-cta:hover\{[^}]*translateY\(-1px\)/);
  assert.match(header, /\.v82-cta:active\{transform:scale\(\.98\)/);
  assert.match(header, /\.v82-burger\[aria-expanded=true\] span:first-child\{[^}]*rotate\(45deg\)/);
});
