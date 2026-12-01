import Link from "next/link";
import { notFound } from "next/navigation";
import type { Destination } from "@/types/geo";
import { BreadcrumbSchema } from "@/components/BreadcrumbSchema";
import { GeoHero } from "@/components/geo/GeoHero";
import {
  QualityDisclaimer,
  SourceLink,
  SourceLinkList,
} from "@/components/geo/SourceAttribution";
import {
  getAllPublishedLakeSlugs,
  getDestinationBySlug,
  getLakeBySlug,
  getPreserveAccessBySlug,
} from "@/data/geo";
import type { Lake } from "@/types/geo";
import { getLaunchesByLake, regionLabel } from "@/lib/geo-display";
import { buildManagedMetadata } from "@/lib/gravyblock-managed";
import { truncateMetaDescription } from "@/lib/seo";
import type { PreserveWaterAccess } from "@/types/geo";
import { getUsgsReadings } from "@/lib/usgs";
import { UsgsRiverPanel } from "@/components/geo/UsgsRiverPanel";
import { FavoriteButton } from "@/components/geo/FavoriteButton";
import { EmailSignup } from "@/components/EmailSignup";
import { FAQ } from "@/components/FAQ";
import { FAQSchema } from "@/components/FAQSchema";
import { buildLakeBodyOfWaterSchema } from "@/lib/schema";

const RIVER_LAKE_SLUGS = new Set([
  "fox-river",
  "des-plaines-river",
  "dupage-river",
]);

function waterFilterForLake(slug: string): string {
  if (slug === "lake-michigan-chicago") return "lake-michigan";
  if (slug === "chain-o-lakes" || slug === "geneva-lake") return "inland";
  if (RIVER_LAKE_SLUGS.has(slug)) return "river";
  return "all";
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;
export const revalidate = 1800;

export function generateStaticParams() {
  return getAllPublishedLakeSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const lake = getLakeBySlug(slug);
  if (!lake || !lake.isPublished) return {};

  const description =
    lake.seoDescription ||
    truncateMetaDescription(
      lake.overview[0] ?? `${lake.name} boating access and destinations.`
    );

  return buildManagedMetadata({
    title: lake.seoTitle || `${lake.name} Boating — Launches, Rules & Official Sources`,
    description,
    path: `/lakes/${lake.slug}`,
  });
}

export default async function LakePage({ params }: PageProps) {
  const { slug } = await params;
  const lake = getLakeBySlug(slug);
  if (!lake || !lake.isPublished) notFound();
  const riverReadings = await getUsgsReadings(lake.slug);

  const destinations = lake.destinationSlugs
    .map((s) => getDestinationBySlug(s))
    .filter((d): d is Destination => d !== undefined && d.isPublished);

  const launches = getLaunchesByLake(lake.slug);
  const relatedPreserves = (lake.relatedPreserveSlugs ?? [])
    .map((s) => getPreserveAccessBySlug(s))
    .filter(
      (p): p is PreserveWaterAccess =>
        p !== undefined && p.isPublished,
    );
  const relatedLakes = (lake.relatedLakeSlugs ?? [])
    .map((s) => getLakeBySlug(s))
    .filter(
      (l): l is Lake =>
        l !== undefined && l.isPublished && l.slug !== lake.slug,
    );

  const aboutParagraphs =
    lake.overview.length > 1 ? lake.overview.slice(1) : [];
  const lakeFaqs = lake.faqs ?? [];
  const lakeSchemaDescription =
    lake.seoDescription ||
    truncateMetaDescription(
      lake.overview[0] ?? `${lake.name} boating access and destinations.`
    );

  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: "Home", path: "/" },
          { name: "Lakes", path: "/lakes" },
          { name: lake.name, path: `/lakes/${lake.slug}` },
        ]}
      />
      {lakeFaqs.length > 0 ? <FAQSchema faqs={lakeFaqs} /> : null}
      {lake.coordinates ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(
              buildLakeBodyOfWaterSchema({
                name: lake.name,
                description: lakeSchemaDescription,
                path: `/lakes/${lake.slug}`,
                addressRegion: lake.state,
                lat: lake.coordinates.lat,
                lng: lake.coordinates.lng,
                sameAs: lake.officialLinks.slice(0, 3).map((l) => l.url),
              })
            ),
          }}
        />
      ) : null}

      <GeoHero
        eyebrow={`${regionLabel(lake.region)} · ${lake.state}`}
        title={lake.name}
        intro={lake.overview[0] ?? ""}
        links={[
          { label: "All lakes & waterways →", href: "/lakes" },
          ...(waterFilterForLake(lake.slug) !== "all"
            ? [
                {
                  label: "Launches on this water",
                  href: `/boat-launches?water=${waterFilterForLake(lake.slug)}`,
                },
              ]
            : []),
          { label: "Kayak & SUP finder", href: "/kayak-canoe-sup" },
          { label: "AIS / clean-drain-dry", href: "/aquatic-invasive-species-boater-rules" },
          { label: "Forest preserves", href: "/forest-preserves" },
          { label: "Inland paddling guide", href: "/chicago-area-inland-paddling-guide" },
          { label: "Boating weather", href: "/weather" },
        ]}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 space-y-14">
        <div className="flex flex-wrap items-center gap-3 -mt-4">
          <FavoriteButton
            kind="lake"
            slug={lake.slug}
            name={lake.name}
            href={`/lakes/${lake.slug}`}
          />
          <p className="text-xs text-gray-500">
            Saved only in this browser — no account required.
          </p>
        </div>

        {aboutParagraphs.length > 0 ? (
          <article className="space-y-4 max-w-4xl">
            <h2 className="text-2xl md:text-3xl font-extrabold text-lake-blue">
              About this waterway
            </h2>
            {aboutParagraphs.map((paragraph, i) => (
              <p key={i} className="text-gray-700 leading-relaxed">
                {paragraph}
              </p>
            ))}
            <p className="text-sm text-gray-600">
              <Link
                href="/aquatic-invasive-species-boater-rules"
                className="font-bold text-coral hover:underline"
              >
                Aquatic invasive species rules for boaters →
              </Link>
            </p>
          </article>
        ) : null}

        {lake.lakeFacts && lake.lakeFacts.length > 0 ? (
          <section className="max-w-4xl">
            <h2 className="text-2xl md:text-3xl font-extrabold text-lake-blue mb-2">
              Lake facts
            </h2>
            <p className="text-sm text-gray-600 mb-4">
              Survey and agency figures below are dated. They are not a live
              conditions report — confirm current access, rules, and fishing
              regulations before you go.
            </p>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {lake.lakeFacts.map((fact) => (
                <div
                  key={fact.label}
                  className="rounded-2xl border border-sky-blue/20 bg-white p-4"
                >
                  <dt className="text-xs font-bold uppercase tracking-wide text-gray-500">
                    {fact.label}
                  </dt>
                  <dd className="text-lake-blue font-extrabold mt-1">
                    {fact.value}
                  </dd>
                  {fact.asOf ? (
                    <dd className="text-xs text-gray-500 mt-1">{fact.asOf}</dd>
                  ) : null}
                </div>
              ))}
            </dl>
          </section>
        ) : null}

        {destinations.length > 0 ? (
          <section>
            <h2 className="text-2xl md:text-3xl font-extrabold text-lake-blue mb-4">
              Destinations on {lake.name}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {destinations.map((destination) => (
                <Link
                  key={destination.slug}
                  href={`/destinations/${destination.slug}`}
                  className="rounded-2xl border border-sky-blue/20 bg-white p-5 hover:shadow-md transition-shadow"
                >
                  <p className="font-extrabold text-lake-blue mb-1">
                    {destination.name}, {destination.state}
                  </p>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    {destination.summary}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {launches.length > 0 ? (
          <section>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
              <h2 className="text-2xl font-extrabold text-lake-blue">
                Public launches on this water
              </h2>
              <Link
                href={`/boat-launches?water=${waterFilterForLake(lake.slug)}`}
                className="text-sm font-bold text-coral hover:underline"
              >
                Filtered launch finder →
              </Link>
            </div>
            <ul className="space-y-4">
              {launches.map((launch) => (
                <li
                  key={launch.slug}
                  className="rounded-2xl border border-sky-blue/20 bg-white p-5"
                >
                  <h3 className="text-lg font-extrabold text-lake-blue mb-1">
                    <Link
                      href={`/boat-launches/${launch.slug}`}
                      className="hover:underline"
                    >
                      {launch.name}
                    </Link>
                  </h3>
                  <p className="text-gray-700 leading-relaxed mb-2">
                    {launch.summary}
                  </p>
                  <p className="text-sm">
                    <SourceLink source={launch.source} />
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {relatedPreserves.length > 0 ? (
          <section>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
              <h2 className="text-2xl font-extrabold text-lake-blue">
                Forest-preserve access on this water
              </h2>
              <Link
                href="/forest-preserves"
                className="text-sm font-bold text-coral hover:underline"
              >
                All preserves →
              </Link>
            </div>
            <ul className="space-y-4">
              {relatedPreserves.map((site) => {
                const anchor =
                  site.redirectTo?.startsWith(`/lakes/${lake.slug}#`)
                    ? site.redirectTo.split("#")[1]
                    : undefined;
                const href =
                  site.standalonePage === false && site.redirectTo
                    ? site.redirectTo
                    : `/forest-preserves/${site.slug}`;
                return (
                  <li
                    key={site.slug}
                    id={anchor}
                    className="rounded-2xl border border-sky-blue/20 bg-white p-5 scroll-mt-24"
                  >
                    <h3 className="text-lg font-extrabold text-lake-blue mb-1">
                      <Link href={href} className="hover:underline">
                        {site.name}
                      </Link>
                    </h3>
                    <p className="text-sm text-gray-500 mb-2">
                      {site.county} County · {site.locationLabel}
                    </p>
                    <p className="text-gray-700 leading-relaxed mb-2">
                      {site.summary}
                    </p>
                    <p className="text-sm">
                      <SourceLink source={site.source} />
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {riverReadings.length > 0 ? (
          <UsgsRiverPanel
            readings={riverReadings}
            title={`USGS observations · ${lake.name}`}
          />
        ) : null}

        {relatedLakes.length > 0 ? (
          <section>
            <h2 className="text-2xl font-extrabold text-lake-blue mb-4">
              Nearby lakes &amp; related pages
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {relatedLakes.map((related) => (
                <li key={related.slug}>
                  <Link
                    href={`/lakes/${related.slug}`}
                    className="block rounded-2xl border border-sky-blue/20 bg-white p-4 font-bold text-lake-blue hover:underline"
                  >
                    {related.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href={
                    lake.region === "indiana"
                      ? "/regions/indiana-inland"
                      : lake.region === "wisconsin"
                        ? "/regions/wisconsin-inland"
                        : lake.region === "michigan"
                          ? "/regions/michigan-inland"
                          : "/regions/illinois-inland"
                  }
                  className="block rounded-2xl border border-sky-blue/20 bg-white p-4 font-bold text-lake-blue hover:underline"
                >
                  {regionLabel(lake.region)} inland waters →
                </Link>
              </li>
              <li>
                <Link
                  href="/lakes"
                  className="block rounded-2xl border border-sky-blue/20 bg-white p-4 font-bold text-lake-blue hover:underline"
                >
                  All lakes &amp; waterways →
                </Link>
              </li>
            </ul>
          </section>
        ) : null}

        <SourceLinkList
          sources={lake.officialLinks}
          title="Official sources"
          description="Access rules, stickers, permits, and season dates are published by the agencies and municipalities below. Contour / public-access map tools are linked when the agency provides them."
        />

        {lakeFaqs.length > 0 ? <FAQ faqs={lakeFaqs} /> : null}

        <QualityDisclaimer />

        <EmailSignup source={`lake:${lake.slug}`} />

        <p>
          <Link href="/lakes" className="font-bold text-coral hover:underline">
            ← All lakes &amp; waterways
          </Link>
        </p>
      </div>
    </>
  );
}
