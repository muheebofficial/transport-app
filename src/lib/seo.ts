import { useEffect } from 'react';
import type { SiteRoute } from './router';

export interface SeoConfig {
  title: string;
  description: string;
  type?: 'website' | 'article';
  jsonLd?: Record<string, unknown>;
}

function upsertMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let tag = document.head.querySelector<HTMLMetaElement>(selector);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertCanonical(url: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

function upsertJsonLd(data: Record<string, unknown>) {
  const id = 'campusride-dynamic-ld';
  let script = document.getElementById(id) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = id;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

export function buildRouteSeo(
  route: SiteRoute,
  articleMeta?: { title: string; excerpt: string; author: string; publishedAt: string }
): SeoConfig {
  const canonicalBase = `${window.location.origin}${window.location.pathname}`;

  if (route.page === 'services') {
    return {
      title: 'Services & Fleet Tiers — CampusRide Nigeria',
      description:
        'Compare 18-seater campus coaches, budget ride-share sedans, and private luxury SUV hire with 15% verified student subsidies and Naira fare splits.',
      type: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Service',
        serviceType: 'Interstate University Student Mobility',
        provider: {
          '@type': 'Organization',
          name: 'CampusRide Nigeria',
          url: window.location.origin,
        },
        areaServed: 'Nigeria',
        url: canonicalBase,
      },
    };
  }

  if (route.page === 'about') {
    return {
      title: 'About CampusRide Nigeria — Student Transit Security',
      description:
        'Discover how CampusRide Nigeria connects 12 universities with PIN-verified boarding, GPS highway tracking, vetted drivers, and offline ticketing.',
      type: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'AboutPage',
        name: 'About CampusRide Nigeria',
        url: canonicalBase,
      },
    };
  }

  if (route.page === 'blog') {
    if (articleMeta) {
      return {
        title: `${articleMeta.title} — CampusRide Journal`,
        description: articleMeta.excerpt.slice(0, 158),
        type: 'article',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: articleMeta.title,
          description: articleMeta.excerpt,
          datePublished: articleMeta.publishedAt,
          author: {
            '@type': 'Person',
            name: articleMeta.author,
          },
          publisher: {
            '@type': 'Organization',
            name: 'CampusRide Nigeria',
          },
          mainEntityOfPage: canonicalBase,
        },
      };
    }

    return {
      title: 'CampusRide Journal — Safety, Luxury & Travel Guides',
      description:
        'Read interstate student travel guides, safety engineering breakdowns, cabin comfort reviews, and stories from verified Nigerian campus drivers.',
      type: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Blog',
        name: 'CampusRide Journal',
        url: canonicalBase,
      },
    };
  }

  if (route.page === 'contact') {
    return {
      title: 'Contact CampusRide Nigeria — 24/7 Campus Dispatch Desk',
      description:
        'Reach CampusRide Nigeria campus terminals, schedule private executive charters, partner as a verified driver, or request student trip support.',
      type: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'ContactPage',
        name: 'Contact CampusRide Nigeria',
        url: canonicalBase,
      },
    };
  }

  if (route.page === 'portal') {
    return {
      title: 'Transit Portal — CampusRide Nigeria Rider & Driver App',
      description:
        'Book interstate rides, manage your Naira wallet and fare splits, verify student IDs, stream driver GPS, and access admin fleet analytics.',
      type: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'CampusRide Nigeria Portal',
        applicationCategory: 'TravelApplication',
        operatingSystem: 'All',
        url: canonicalBase,
      },
    };
  }

  return {
    title: 'CampusRide Nigeria — Safe Luxury Student Interstate Transit',
    description:
      'Travel safely between Nigerian university campuses in 18-seater coaches, ride-share sedans, and luxury SUVs with PIN boarding and Naira fare splitting.',
    type: 'website',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'CampusRide Nigeria',
      url: canonicalBase,
      description:
        'Interstate student mobility across Nigerian university campuses with 18-seater coaches, luxury SUV hire, GPS tracking, and offline boarding passes.',
    },
  };
}

export function usePageSeo(config: SeoConfig) {
  useEffect(() => {
    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    document.title = config.title;
    upsertMeta('meta[name="description"]', 'name', 'description', config.description);
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', config.title);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', config.description);
    upsertMeta('meta[property="og:type"]', 'property', 'og:type', config.type || 'website');
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', config.title);
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', config.description);
    upsertCanonical(canonicalUrl);
    if (config.jsonLd) {
      upsertJsonLd(config.jsonLd);
    }
  }, [config]);
}
