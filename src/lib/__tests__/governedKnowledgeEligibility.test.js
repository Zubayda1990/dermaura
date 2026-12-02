import { describe, expect, it } from "vitest";
import {
  findUniqueSourceById,
  resolveVerifiedEntrySource,
  rankGovernedKnowledge,
} from "../../../base44/functions/getGovernedKnowledge/eligibility.ts";

const verifiedSource = {
  source_id: "SRC-VERIFIED-001",
  title: "Verified source title",
  verification_status: "verified",
  identity_verification_status: "internally_verified",
};

describe("governed knowledge source identity", () => {
  it("resolves an entry by its stable source_id", () => {
    const entry = {
      source_id: "SRC-VERIFIED-001",
      source_title_en: "Legacy display alias",
    };
    expect(resolveVerifiedEntrySource(entry, [verifiedSource])).toEqual(verifiedSource);
  });

  it("fails closed when source_id is missing or duplicated", () => {
    expect(findUniqueSourceById([verifiedSource], "")).toBeNull();
    expect(findUniqueSourceById([verifiedSource, { ...verifiedSource }], "SRC-VERIFIED-001")).toBeNull();
    expect(resolveVerifiedEntrySource({
      source_id: "SRC-VERIFIED-001",
      source_title_en: "Verified source title",
    }, [verifiedSource, { ...verifiedSource }])).toBeNull();
  });

  it("allows a legacy entry only when one exact source title matches", () => {
    const entry = { source_title_en: "Verified source title" };
    expect(resolveVerifiedEntrySource(entry, [verifiedSource])).toEqual(verifiedSource);
    expect(resolveVerifiedEntrySource(entry, [
      verifiedSource,
      { ...verifiedSource, source_id: "SRC-VERIFIED-002" },
    ])).toBeNull();
  });

  it("does not fuzzy-match title aliases or unverified sources", () => {
    expect(resolveVerifiedEntrySource({
      source_title_en: "Verified source title — alternate edition",
    }, [verifiedSource])).toBeNull();

    expect(resolveVerifiedEntrySource({
      source_title_en: "Unverified source",
    }, [{
      ...verifiedSource,
      source_id: "SRC-UNVERIFIED",
      title: "Unverified source",
      verification_status: "unverified",
    }])).toBeNull();
  });

  it("prefers a supplied source_id and does not fall back to a matching title", () => {
    expect(resolveVerifiedEntrySource({
      source_id: "SRC-MISSING",
      source_title_en: "Verified source title",
    }, [verifiedSource])).toBeNull();
  });
});


describe("governed knowledge query ranking", () => {
  const records = [
    { record_id: "ZG-DRY-001", topic: "dry skin", scientific_information: "Skin barrier education" },
    { record_id: "ZG-ACNE-001", topic: "acne care", scientific_information: "General acne education" },
  ];

  it.each([
    ["English stop words", "what is it?"],
    ["Arabic stop words and short particles", "ما في؟"],
    ["punctuation only", "؟؟؟ !!!"],
    ["blank query", "   "],
  ])("returns no records for %s instead of the whole corpus", (_label, query) => {
    expect(rankGovernedKnowledge(records, query)).toEqual([]);
  });

  it("returns only records with meaningful matching query terms", () => {
    expect(rankGovernedKnowledge(records, "dry skin").map((item) => item.record_id))
      .toEqual(["ZG-DRY-001"]);
    expect(rankGovernedKnowledge(records, "acne care").map((item) => item.record_id))
      .toEqual(["ZG-ACNE-001"]);
  });
});
