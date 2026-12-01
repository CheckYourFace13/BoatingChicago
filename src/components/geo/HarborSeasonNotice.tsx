import Link from "next/link";
import {
  CHICAGO_HARBOR_SEASON,
  chicagoHarborSeasonStatus,
} from "@/config/chicago-harbor-season";

/**
 * Official Chicago harbor seasonal status for Chicago-relevant pages.
 * Distinguishes harbor program season from public launch / lake access.
 */
export function HarborSeasonNotice({
  className = "",
}: {
  className?: string;
}) {
  const status = chicagoHarborSeasonStatus();
  const tone = status.inSeason
    ? "border-sky-blue/30 bg-light-blue/50"
    : "border-amber-300/60 bg-amber-50";

  return (
    <aside
      className={`rounded-2xl border p-5 ${tone} ${className}`}
      aria-label="Chicago harbor seasonal status"
    >
      <p className="text-xs font-bold uppercase tracking-widest text-lake-blue/70 mb-1">
        Chicago Harbors · official season
      </p>
      <p className="font-extrabold text-lake-blue mb-2">{status.headline}</p>
      <p className="text-sm text-gray-700 leading-relaxed mb-3">
        {status.detail}
      </p>
      <p className="text-sm">
        <a
          href={CHICAGO_HARBOR_SEASON.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-coral hover:underline"
        >
          {CHICAGO_HARBOR_SEASON.sourceName} rates &amp; season →
        </a>
        <span className="text-gray-500">
          {" "}
          · verified {CHICAGO_HARBOR_SEASON.lastVerified}
        </span>
      </p>
      <p className="text-sm mt-2">
        <Link
          href="/chicago-harbors-seasonal-slips-guide"
          className="font-semibold text-sky-blue hover:underline"
        >
          Seasonal slips &amp; waitlists guide →
        </Link>
        {" · "}
        <Link
          href="/boat-launches?water=lake-michigan"
          className="font-semibold text-sky-blue hover:underline"
        >
          Public launches →
        </Link>
      </p>
    </aside>
  );
}
