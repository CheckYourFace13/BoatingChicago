import { siteConfig } from "@/config/site";
import type { CategoryFAQ } from "@/types";

const ORG_ID = `${siteConfig.url}/#organization`;
const WEBSITE_ID = `${siteConfig.url}/#website`;

export function buildFAQSchema(faqs: CategoryFAQ[]) {
  if (!faqs.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

/** Vendor listing LocalBusiness only — not used for the publisher. */
export function buildLocalBusinessSchema({
  name,
  description,
  url,
  areaServed = "Chicago, IL",
  priceRange,
  image,
}: {
  name: string;
  description: string;
  url: string;
  areaServed?: string;
  priceRange?: string;
  image?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name,
    description,
    url,
    areaServed,
    ...(priceRange ? { priceRange } : {}),
    ...(image ? { image } : {}),
    parentOrganization: {
      "@type": "Organization",
      "@id": ORG_ID,
      name: siteConfig.name,
      url: siteConfig.url,
    },
  };
}

export function buildOrganizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: siteConfig.name,
    url: siteConfig.url,
    description: siteConfig.description,
    logo: {
      "@type": "ImageObject",
      url: `${siteConfig.url}/icon-512.png`,
    },
    sameAs: [siteConfig.social.instagram, siteConfig.social.facebook].filter(
      Boolean
    ),
    areaServed: {
      "@type": "AdministrativeArea",
      name: siteConfig.coverage,
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      url: `${siteConfig.url}${siteConfig.contactPath}`,
      areaServed: "US",
      availableLanguage: "English",
    },
  };
}

export function buildWebSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: siteConfig.name,
    url: siteConfig.url,
    description: siteConfig.description,
    publisher: { "@id": ORG_ID },
    inLanguage: "en-US",
  };
}

export function buildBreadcrumbSchema(
  items: { name: string; path: string }[]
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.path.startsWith("http")
        ? item.path
        : `${siteConfig.url}${item.path}`,
    })),
  };
}

/** Event schema for dated listings with an official source URL. */
export function buildEventSchema({
  name,
  description,
  startDate,
  endDate,
  locationName,
  officialUrl,
  organizerName,
}: {
  name: string;
  description: string;
  startDate: string;
  endDate?: string;
  locationName: string;
  officialUrl: string;
  organizerName?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name,
    description,
    startDate,
    ...(endDate ? { endDate } : {}),
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    location: {
      "@type": "Place",
      name: locationName,
    },
    ...(organizerName
      ? {
          organizer: {
            "@type": "Organization",
            name: organizerName,
            url: officialUrl,
          },
        }
      : {}),
    url: officialUrl,
  };
}

export function buildArticleSchema({
  title,
  description,
  path,
  datePublished,
  dateModified,
}: {
  title: string;
  description: string;
  path: string;
  datePublished?: string;
  dateModified?: string;
}) {
  const url = path.startsWith("http") ? path : `${siteConfig.url}${path}`;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    description,
    url,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    author: {
      "@type": "Person",
      name: "Chris",
      url: `${siteConfig.url}/about`,
    },
    publisher: { "@id": ORG_ID },
    ...(datePublished ? { datePublished } : {}),
    ...(dateModified ? { dateModified } : { dateModified: datePublished }),
  };
}

/**
 * Place schema for verified marina/harbor/launch locations.
 * Only includes fields present in our verified records — never invents
 * ratings, hours, prices, coordinates, or phone numbers.
 */
export function buildMarinaPlaceSchema({
  name,
  description,
  path,
  officialWebsite,
  telephone,
  bodyOfWater,
  containedInName,
  place,
}: {
  name: string;
  description: string;
  path: string;
  officialWebsite?: string;
  telephone?: string;
  bodyOfWater?: string;
  containedInName?: string;
  place?: {
    streetAddress?: string;
    addressLocality: string;
    addressRegion: string;
    postalCode?: string;
    lat: number;
    lng: number;
  };
}) {
  const url = `${siteConfig.url}${path}`;
  return {
    "@context": "https://schema.org",
    "@type": "Marina",
    "@id": `${url}#place`,
    name,
    description,
    url,
    ...(officialWebsite ? { sameAs: officialWebsite } : {}),
    ...(telephone ? { telephone } : {}),
    ...(place
      ? {
          address: {
            "@type": "PostalAddress",
            ...(place.streetAddress ? { streetAddress: place.streetAddress } : {}),
            addressLocality: place.addressLocality,
            addressRegion: place.addressRegion,
            ...(place.postalCode ? { postalCode: place.postalCode } : {}),
            addressCountry: "US",
          },
          geo: {
            "@type": "GeoCoordinates",
            latitude: place.lat,
            longitude: place.lng,
          },
        }
      : {}),
    ...(bodyOfWater
      ? {
          additionalProperty: {
            "@type": "PropertyValue",
            name: "bodyOfWater",
            value: bodyOfWater,
          },
        }
      : {}),
    ...(containedInName
      ? {
          containedInPlace: {
            "@type": "Place",
            name: containedInName,
          },
        }
      : {}),
    isPartOf: { "@id": WEBSITE_ID },
  };
}

/** Destination-level Place — not a LocalBusiness and not a BoatingChicago NAP. */
export function buildDestinationPlaceSchema({
  name,
  description,
  path,
  bodyOfWater,
  addressLocality,
  addressRegion,
  lat,
  lng,
}: {
  name: string;
  description: string;
  path: string;
  bodyOfWater?: string;
  addressLocality: string;
  addressRegion: string;
  lat?: number;
  lng?: number;
}) {
  const url = `${siteConfig.url}${path}`;
  return {
    "@context": "https://schema.org",
    "@type": "Place",
    "@id": `${url}#place`,
    name,
    description,
    url,
    address: {
      "@type": "PostalAddress",
      addressLocality,
      addressRegion,
      addressCountry: "US",
    },
    ...(lat != null && lng != null
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: lat,
            longitude: lng,
          },
        }
      : {}),
    ...(bodyOfWater
      ? {
          containedInPlace: {
            "@type": "BodyOfWater",
            name: bodyOfWater,
          },
        }
      : {}),
    isPartOf: { "@id": WEBSITE_ID },
  };
}

export function buildLaunchPlaceSchema({
  name,
  description,
  path,
  bodyOfWater,
  containedInName,
  officialSourceUrl,
  streetAddress,
  addressLocality,
  addressRegion,
  postalCode,
  lat,
  lng,
}: {
  name: string;
  description: string;
  path: string;
  bodyOfWater?: string;
  containedInName?: string;
  officialSourceUrl?: string;
  streetAddress?: string;
  addressLocality?: string;
  addressRegion?: string;
  postalCode?: string;
  /** Only when the official source publishes exact facility coordinates */
  lat?: number;
  lng?: number;
}) {
  const url = `${siteConfig.url}${path}`;
  const hasAddress = Boolean(streetAddress && addressLocality && addressRegion);
  const hasGeo =
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng);

  return {
    "@context": "https://schema.org",
    "@type": "Place",
    "@id": `${url}#place`,
    name,
    description,
    url,
    ...(officialSourceUrl ? { sameAs: officialSourceUrl } : {}),
    ...(hasAddress
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress,
            addressLocality,
            addressRegion,
            ...(postalCode ? { postalCode } : {}),
            addressCountry: "US",
          },
        }
      : {}),
    ...(hasGeo
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: lat,
            longitude: lng,
          },
        }
      : {}),
    ...(bodyOfWater
      ? {
          additionalProperty: {
            "@type": "PropertyValue",
            name: "bodyOfWater",
            value: bodyOfWater,
          },
        }
      : {}),
    ...(containedInName
      ? {
          containedInPlace: {
            "@type": "Place",
            name: containedInName,
          },
        }
      : {}),
    isPartOf: { "@id": WEBSITE_ID },
  };
}

/**
 * LakeBodyOfWater JSON-LD for lake pages with verified coordinates.
 * Only include geo / area / depth when an official source supplies them —
 * this does not claim a Google lake rich-result enhancement.
 */
export function buildLakeBodyOfWaterSchema({
  name,
  description,
  path,
  addressLocality,
  addressRegion,
  lat,
  lng,
  sameAs,
}: {
  name: string;
  description: string;
  path: string;
  addressLocality?: string;
  addressRegion: string;
  lat?: number;
  lng?: number;
  sameAs?: string[];
}) {
  const url = `${siteConfig.url}${path}`;
  return {
    "@context": "https://schema.org",
    "@type": "LakeBodyOfWater",
    "@id": `${url}#lake`,
    name,
    description,
    url,
    ...(sameAs && sameAs.length ? { sameAs } : {}),
    address: {
      "@type": "PostalAddress",
      ...(addressLocality ? { addressLocality } : {}),
      addressRegion,
      addressCountry: "US",
    },
    ...(lat != null && lng != null
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: lat,
            longitude: lng,
          },
        }
      : {}),
    isPartOf: { "@id": WEBSITE_ID },
  };
}
