/**
 * Shared Chicago Park District / Chicago Harbors seasonal mooring calendar.
 * Source: Chicago Harbors 2026 rate sheet and CPD harbor materials.
 * This is the published harbor *program* season — not a claim that every
 * slip, launch, or related service is open on a given day, and not a ban on
 * all recreational boating outside these dates.
 */

export const CHICAGO_HARBOR_SEASON = {
  /** Inclusive season start (month 1–12, day). */
  startMonth: 5,
  startDay: 1,
  /** Inclusive season end. */
  endMonth: 10,
  endDay: 31,
  label: "May 1 – October 31",
  sourceName: "Chicago Harbors / Chicago Park District",
  sourceUrl: "https://www.chicagoharbors.info/rates/",
  lastVerified: "2026-12-01",
  /**
   * Plain-language distinction for readers: harbor seasonal operations ≠
   * a lake-wide recreational boating ban.
   */
  publicAccessNote:
    "Outside the published harbor season, seasonal slips and many harbor services pause. Public boat launches, trailered access, and open-lake conditions are separate — confirm each facility and NOAA/NWS marine products before you go. Off-season does not mean all recreational boating on Lake Michigan is prohibited.",
} as const;

/** True when `date` falls within the published Chicago harbor season (America/Chicago calendar date). */
export function isChicagoHarborSeasonOpen(date: Date = new Date()): boolean {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);
  if (!month || !day) return false;

  const { startMonth, startDay, endMonth, endDay } = CHICAGO_HARBOR_SEASON;
  const afterStart =
    month > startMonth || (month === startMonth && day >= startDay);
  const beforeEnd = month < endMonth || (month === endMonth && day <= endDay);
  return afterStart && beforeEnd;
}

export function chicagoHarborSeasonStatus(date: Date = new Date()): {
  inSeason: boolean;
  headline: string;
  detail: string;
} {
  const inSeason = isChicagoHarborSeasonOpen(date);
  if (inSeason) {
    return {
      inSeason: true,
      headline: `Chicago harbor season open (${CHICAGO_HARBOR_SEASON.label})`,
      detail: `Chicago Park District harbors publish a seasonal mooring season of ${CHICAGO_HARBOR_SEASON.label}. Confirm slip, transient, and launch status with Chicago Harbors for your date — this is a program calendar, not a guarantee every facility is staffed today.`,
    };
  }
  return {
    inSeason: false,
    headline: `Chicago harbor season closed (${CHICAGO_HARBOR_SEASON.label})`,
    detail: CHICAGO_HARBOR_SEASON.publicAccessNote,
  };
}
