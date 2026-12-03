import { describe, expect, it } from "vitest";
import { customerStampPath } from "@/lib/scan-qr";

describe("customer QR scan", () => {
  const origin = "https://wafa.example";
  const token = "a".repeat(64);

  it("opens only a personal QR from the approved Wafa origin", () => {
    expect(customerStampPath(`${origin}/s/${token}`, [origin])).toBe(
      `/s/${token}`,
    );
    expect(customerStampPath(`${origin}/j/shop`, [origin])).toBeNull();
    expect(
      customerStampPath(`https://other.example/s/${token}`, [origin]),
    ).toBeNull();
    expect(
      customerStampPath(`${origin}/s/${token}?next=https://other.example`, [
        origin,
      ]),
    ).toBeNull();
  });
});
