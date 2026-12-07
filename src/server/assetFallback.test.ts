import { test } from "node:test";
import assert from "node:assert/strict";
import { isMissingFileFallback } from "./assetFallback.ts";

const html = () => new Response("<!doctype html>", { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
const js = () => new Response("x", { status: 200, headers: { "Content-Type": "text/javascript" } });

test("missing script/style/image that got index.html is detected", () => {
  assert.equal(isMissingFileFallback("/assets/index-OLD.js", html()), true);
  assert.equal(isMissingFileFallback("/assets/page-OLD.css", html()), true);
  assert.equal(isMissingFileFallback("/images/x.webp", html()), true);
});

test("page navigations and real files are left alone", () => {
  assert.equal(isMissingFileFallback("/", html()), false);
  assert.equal(isMissingFileFallback("/kontakt", html()), false);
  assert.equal(isMissingFileFallback("/leistungen/waschmaschinen", html()), false);
  assert.equal(isMissingFileFallback("/index.html", html()), false);
  assert.equal(isMissingFileFallback("/assets/index-NEW.js", js()), false);
});
