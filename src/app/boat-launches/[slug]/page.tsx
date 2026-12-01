import Link from "next/link";
import { notFound } from "next/navigation";
import { BreadcrumbSchema } from "@/components/BreadcrumbSchema";
import { GeoHero } from "@/components/geo/GeoHero";
import { SourceAttribution } from "@/components/geo/SourceAttribution";
import { FAQ } from "@/components/FAQ";
import { FAQSchema } from "@/components/FAQSchema";
import {
  getAllPublishedLaunchSlugs,
  getDestinationBySlug,
  getLakeBySlug,
  getLaunchBySlug,
  getLaunchesByDestination,
  getMarinasByDestination,
} from "@/data/geo";
import { getWeatherLocationById } from "@/config/weather-locations";
import { buildLaunchFaqs } from "@/lib/geo-faqs";
import { buildLaunchPlaceSchema } from "@/lib/schema";
import { buildManagedMetadata } from "@/lib/gravyblock-managed";
import { truncateMetaDescription } from "@/lib/seo";
import { FavoriteButton } from "@/components/geo/FavoriteButton";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPublishedLaunchSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const launch = getLaunchBySlug(slug);
  if (!launch || !launch.isPublished) return {};

  return buildManagedMetadata({
    title: launch.seoTitle || `${launch.name} | Public Boat Launch Access`,
    description: truncateMetaDescription(
      launch.seoDescription || launch.summary,
      160
    ),
    path: `/boat-launches/${launch.slug}`,
  });
}

export default async function BoatLaunchPage({ params }: PageProps) {
  const { slug } = await params;
  const launch = getLaunchBySlug(slug);
  if (!launch || !launch.isPublished) notFound();

  const destination = getDestinationBySlug(launch.destinationSlug);
  const publishedDestination =
    destination && destination.isPublished ? destination : undefined;

  const lake = launch.lakeSlug ? getLakeBySlug(launch.lakeSlug) : undefined;
  const publishedLake = lake && lake.isPublished ? lake : undefined;

  const siblings = getLaunchesByDestination(launch.destinationSlug).filter(
    (l) => l.slug !== launch.slug,
  );
  const marinas = getMarinasByDestination(launch.destinationSlug);
  const weatherLocation = publishedDestination
    ? getWeatherLocationById(publishedDestination.weatherLocationId)
    : undefined;
  const faqs = buildLaunchFaqs(launch, publishedDestination);

  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: "Home", path: "/" },
          { name: "Boat launches", path: "/boat-launches" },
          { name: launch.name, path: `/boat-launches/${launch.slug}` },
        ]}
      />
      <FAQSchema faqs={faqs} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildLaunchPlaceSchema({
              name: launch.name,
              description: launch.summary,
              path: `/boat-launches/${launch.slug}`,
              bodyOfWater:
                publishedLake?.name || publishedDestination?.bodyOfWater,
              containedInName: publishedDestination
                ? `${publishedDestination.name}, ${publishedDestination.state}`
                : undefined,
              officialSourceUrl: launch.source.url,
              streetAddress: launch.streetAddress,
              addressLocality: launch.addressLocality,
              addressRegion: launch.addressRegion,
              postalCode: launch.postalCode,
              lat: launch.coordinates?.lat,
              lng: launch.coordinates?.lng,
            })
          ),
        }}
      />

      <GeoHero
        eyebrow={
          publishedDestination
            ? `${publishedDestination.name}, ${publishedDestination.state} · public launch`
            : "Public boat launch"
        }
        title={launch.name}
        intro={launch.summary}
        links={[
          ...(publishedDestination
            ? [
                {
                  label: `Boating in ${publishedDestination.name} →`,
                  href: `/destinations/${publishedDestination.slug}`,
                },
                {
                  label: `${weatherLocation?.label ?? "Area"} forecast`,
                  href: `/weather?location=${publishedDestination.weatherLocationId}`,
                },
              ]
            : [{ label: "All boat launches →", href: "/boat-launches" }]),
          ...(publishedLake
            ? [{ label: publishedLake.name, href: `/lakes/${publishedLake.slug}` }]
            : []),
        ]}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        <div className="flex flex-wrap items-center gap-3 -mt-4">
          <FavoriteButton
            kind="launch"
            slug={launch.slug}
            name={launch.name}
            href={`/boat-launches/${launch.slug}`}
          />
          <p className="text-xs text-gray-500">
            Saved only in this browser — no account required.
          </p>
        </div>

        {launch.streetAddress && launch.addressLocality && launch.addressRegion ? (
          <section className="max-w-3xl rounded-2xl border border-sky-blue/20 bg-white p-5">
            <h2 className="text-xl font-extrabold text-lake-blue mb-2">
              Address &amp; directions
            </h2>
            <p className="text-gray-800 font-semibold">
              {launch.streetAddress}
              <br />
              {launch.addressLocality}, {launch.addressRegion}
              {launch.postalCode ? ` ${launch.postalCode}` : ""}
            </p>
            <p className="text-sm text-gray-600 mt-2 mb-3">
              Address from the cited official facility listing. We do not invent
              ramp coordinates — use the directions link for turn-by-turn routing
              to this street address.
            </p>
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                [
                  launch.streetAddress,
                  launch.addressLocality,
                  launch.addressRegion,
                  launch.postalCode,
                ]
                  .filter(Boolean)
                  .join(", ")
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-bold text-coral hover:underline"
            >
              Directions to this address →
            </a>
          </section>
        ) : null}

        {launch.overview && launch.overview.length > 0 ? (
          <section className="max-w-3xl space-y-4">
            <h2 className="text-2xl font-extrabold text-lake-blue">
              Planning notes
            </h2>
            {launch.overview.map((paragraph) => (
              <p key={paragraph.slice(0, 48)} className="text-gray-700 leading-relaxed">
                {paragraph}
              </p>
            ))}
          </section>
        ) : null}

        {launch.amenityNotes ? (
          <section className="max-w-3xl">
            <h2 className="text-2xl font-extrabold text-lake-blue mb-3">
              What the official source says
            </h2>
            <p className="text-gray-700 leading-relaxed">
              {launch.amenityNotes}
            </p>
          </section>
        ) : null}

        {(launch.seasonalAccessNote || launch.hoursNote || launch.feesNote) && (
          <section className="max-w-3xl space-y-4">
            <h2 className="text-2xl font-extrabold text-lake-blue">
              Hours, season &amp; fees
            </h2>
            {launch.seasonalAccessNote ? (
              <div>
                <h3 className="font-bold text-lake-blue mb-1">Seasonal access</h3>
                <p className="text-gray-700 leading-relaxed">
                  {launch.seasonalAccessNote}
                </p>
              </div>
            ) : null}
            {launch.hoursNote ? (
              <div>
                <h3 className="font-bold text-lake-blue mb-1">Hours</h3>
                <p className="text-gray-700 leading-relaxed">{launch.hoursNote}</p>
              </div>
            ) : null}
            {launch.feesNote ? (
              <div>
                <h3 className="font-bold text-lake-blue mb-1">Fees &amp; permits</h3>
                <p className="text-gray-700 leading-relaxed">{launch.feesNote}</p>
              </div>
            ) : null}
          </section>
        )}

        <section className="rounded-2xl bg-lake-blue text-white p-6 md:p-8">
          <h2 className="text-xl font-extrabold mb-2">
            Launch fees and permits
          </h2>
          <p className="text-white/90 leading-relaxed max-w-3xl">
            Ramp fees, season passes, and waterway stickers are set by the
            operating agency and change between seasons. Resident vs nonresident
            distinctions — when they exist — are defined by the operator. We
            link to the page that publishes the current amounts rather than
            repeating numbers that may already be out of date. If a detail is
            missing here, check the operator&apos;s current information.
          </p>
        </section>

        <FAQ faqs={faqs} title="Launch planning FAQs" />

        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div className="rounded-xl bg-white border border-sky-blue/20 p-4">
            <p className="font-bold text-lake-blue mb-1">Destination</p>
            {publishedDestination ? (
              <Link
                href={`/destinations/${publishedDestination.slug}`}
                className="font-semibold text-coral hover:underline"
              >
                {publishedDestination.name}, {publishedDestination.state}
              </Link>
            ) : (
              <p className="text-gray-600">Not published</p>
            )}
          </div>
          <div className="rounded-xl bg-white border border-sky-blue/20 p-4">
            <p className="font-bold text-lake-blue mb-1">Water</p>
            {publishedLake ? (
              <Link
                href={`/lakes/${publishedLake.slug}`}
                className="font-semibold text-coral hover:underline"
              >
                {publishedLake.name}
              </Link>
            ) : (
              <p className="text-gray-600">
                {publishedDestination?.bodyOfWater ?? "Not published"}
              </p>
            )}
          </div>
          <div className="rounded-xl bg-white border border-sky-blue/20 p-4">
            <p className="font-bold text-lake-blue mb-1">Before you tow</p>
            {publishedDestination ? (
              <Link
                href={`/weather?location=${publishedDestination.weatherLocationId}`}
                className="font-semibold text-coral hover:underline"
              >
                {weatherLocation?.label ?? "Area"} forecast →
              </Link>
            ) : (
              <Link
                href="/weather"
                className="font-semibold text-coral hover:underline"
              >
                Area forecast →
              </Link>
            )}
            <p className="text-xs text-gray-500 mt-2">
              Area NOAA/NWS products — not a ramp-specific observation.
            </p>
          </div>
        </section>

        {siblings.length > 0 ? (
          <section>
            <h2 className="text-2xl font-extrabold text-lake-blue mb-4">
              Other launches at this destination
            </h2>
            <div className="flex flex-wrap gap-3">
              {siblings.map((sibling) => (
                <Link
                  key={sibling.slug}
                  href={`/boat-launches/${sibling.slug}`}
                  className="px-4 py-2 bg-light-blue text-lake-blue font-semibold text-sm rounded-full hover:bg-sky-blue/20 transition-colors"
                >
                  {sibling.name}
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {marinas.length > 0 ? (
          <section>
            <h2 className="text-2xl font-extrabold text-lake-blue mb-4">
              Marinas at this destination
            </h2>
            <div className="flex flex-wrap gap-3">
              {marinas.map((marina) => (
                <Link
                  key={marina.slug}
                  href={`/marinas/${marina.slug}`}
                  className="px-4 py-2 bg-light-blue text-lake-blue font-semibold text-sm rounded-full hover:bg-sky-blue/20 transition-colors"
                >
                  {marina.name}
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <SourceAttribution source={launch.source} />

        <p>
          <Link
            href="/boat-launches"
            className="font-bold text-coral hover:underline"
          >
            ← All public boat launches
          </Link>
        </p>
      </div>
    </>
  );
}
