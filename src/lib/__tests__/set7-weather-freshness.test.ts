import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isChicagoHarborSeasonOpen,
  chicagoHarborSeasonStatus,
  CHICAGO_HARBOR_SEASON,
} from "@/config/chicago-harbor-season";
import { isObservationStale, isTimestampStale } from "@/lib/weather";
import { resolveMetadataTitle } from "@/lib/seo";
import { readFileSync } from "node:fs";
import { join } from "node:path";

describe("Set 7 — weather freshness policy", () => {
  it("treats any provided station timestamp older than 3h as stale", () => {
    const now = Date.parse("2026-12-01T18:00:00.000Z");
    const freshAsos = "2026-12-01T17:30:00.000Z";
    const staleBuoy = "2026-11-10T12:00:00.000Z";

    assert.equal(isObservationStale(freshAsos, null, now), false);
    assert.equal(isObservationStale(null, staleBuoy, now), true);
    // Fresh airport must not mask a stale buoy when both are judged.
    assert.equal(isObservationStale(freshAsos, staleBuoy, now), true);
    assert.equal(isTimestampStale(staleBuoy, now), true);
  });

  it("nulls stale NDBC water/waves at the fetch source", () => {
    const src = readFileSync(join(process.cwd(), "src/lib/weather.ts"), "utf8");
    assert.match(src, /Buoy .* is offline or not updating/);
    assert.match(src, /waterTempF: null,\s*waveHeightFt: null/s);
    assert.match(src, /lakeStillPublishing/);
  });

  it("keeps news lake headlines gated on non-null fresh measurements", () => {
    const src = readFileSync(join(process.cwd(), "src/lib/news.ts"), "utf8");
    assert.match(
      src,
      /Only publish buoy-based news when fresh measurements are present/
    );
  });
});

describe("Set 7 — Chicago harbor season config", () => {
  it("uses May 1–October 31 and distinguishes public access", () => {
    assert.equal(CHICAGO_HARBOR_SEASON.label, "May 1 – October 31");
    assert.match(CHICAGO_HARBOR_SEASON.publicAccessNote, /not mean all recreational boating/i);

    const midSeason = new Date("2026-07-15T17:00:00.000Z");
    const offSeason = new Date("2026-12-01T17:00:00.000Z");
    assert.equal(isChicagoHarborSeasonOpen(midSeason), true);
    assert.equal(isChicagoHarborSeasonOpen(offSeason), false);

    const closed = chicagoHarborSeasonStatus(offSeason);
    assert.equal(closed.inSeason, false);
    assert.match(closed.detail, /Public boat launches/i);
  });
});

describe("Set 7 — SEO title branding", () => {
  it("uses absolute titles when BoatingChicago appears without a space", () => {
    const title = resolveMetadataTitle("Embed BoatingChicago Marine Conditions Card");
    assert.deepEqual(title, {
      absolute: "Embed BoatingChicago Marine Conditions Card",
    });
  });

  it("leaves plain tool titles for the layout template", () => {
    const title = resolveMetadataTitle("Boat Trip Fuel & Cost Calculator");
    assert.equal(title, "Boat Trip Fuel & Cost Calculator");
  });
});

describe("Set 7 — Tippecanoe and newsletter copy", () => {
  it("enriches Tippecanoe with Lilly Center facts and no invented clearance", () => {
    const src = readFileSync(
      join(process.cwd(), "src/data/geo/lakes.ts"),
      "utf8"
    );
    const tipStart = src.indexOf('slug: "tippecanoe-lake-indiana"');
    assert.ok(tipStart > 0);
    const tipBlock = src.slice(tipStart, tipStart + 9000);
    assert.match(tipBlock, /786 acres/);
    assert.match(tipBlock, /122 feet/);
    assert.match(tipBlock, /Grassy Creek/);
    assert.match(tipBlock, /do not invent|no official clearance|Never invent|do not publish an invented/i);
    assert.match(tipBlock, /relatedLakeSlugs/);
  });

  it("points weather/news rails at /subscribe instead of a waitlist", () => {
    const src = readFileSync(
      join(process.cwd(), "src/components/layout/SideRail.tsx"),
      "utf8"
    );
    assert.match(src, /href="\/subscribe"/);
    assert.equal(/waitlist/i.test(src), false);
  });
});
