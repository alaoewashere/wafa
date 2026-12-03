import { test, expect } from "vitest";
import { validGoogleMapsUrl } from "../lib/google-maps";
test("only HTTPS Google Maps and review destinations are accepted", () => {
  for (const u of [
    "",
    "https://maps.app.goo.gl/example",
    "https://www.google.com/maps/place/example",
    "https://search.google.com/local/writereview?placeid=example",
    "https://g.page/r/example/review",
  ])
    expect(validGoogleMapsUrl(u)).toBe(true);
  for (const u of [
    "javascript:alert(1)",
    "https://google.com.evil.test/maps",
    "https://evil.test",
    "http://maps.google.com/",
    "https://user:password@maps.google.com/",
    "https://www.google.com/search?q=x",
    "https://maps.app.goo.gl:444/x",
  ])
    expect(validGoogleMapsUrl(u)).toBe(false);
});
