import { describe, expect, it } from "vitest";

import { mentionedDay, readDay } from "./days";

const near = new Date(2026, 11, 14, 10);

describe("a due day", () => {
  it("is read as the language writes it, the year left out or not", () => {
    expect(readDay("24.12.", "de", near)).toBe("2026-12-24");
    expect(readDay("1/5", "en-US", near)).toBe("2027-01-05");
    expect(readDay("soon", "en", near)).toBeNull();
  });

  it("comes from the message that names one to come", () => {
    expect(mentionedDay("Please pay by January 5, 2027", "en", near)).toBe("2027-01-05");
    expect(mentionedDay("Bitte bis zum 24.12. antworten", "de", near)).toBe("2026-12-24");
    expect(mentionedDay("Version 1.5 is out since March 2, 2026", "en", near)).toBeNull();
  });
});
