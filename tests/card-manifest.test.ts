import { expect, test } from "vitest";
import { cardManifest } from "@/lib/card-manifest";

test("installed customer cards reopen their own bearer route", () => {
  const a = cardManifest("a".repeat(64));
  const b = cardManifest("b".repeat(64));
  expect(a.start_url).toBe(`/card/${"a".repeat(64)}`);
  expect(a.id).not.toBe(b.id);
  expect(a.scope).toBe("/card/");
  expect(() => cardManifest("../login")).toThrow();
});
