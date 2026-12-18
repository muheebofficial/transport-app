import { useCallback, useEffect, useState } from 'react';

export type SiteRoute =
  | { page: 'home' }
  | { page: 'services' }
  | { page: 'about' }
  | { page: 'blog'; slug?: string }
  | { page: 'contact' }
  | { page: 'portal' };

export function parseRoute(pathname: string): SiteRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '/home') return { page: 'home' };
  if (clean === '/services') return { page: 'services' };
  if (clean === '/about') return { page: 'about' };
  if (clean === '/contact') return { page: 'contact' };
  if (clean === '/portal') return { page: 'portal' };
  if (clean === '/blog') return { page: 'blog' };
  if (clean.startsWith('/blog/')) {
    const slug = decodeURIComponent(clean.slice('/blog/'.length)).trim();
    return slug ? { page: 'blog', slug } : { page: 'blog' };
  }
  return { page: 'home' };
}

export function routeToPath(route: SiteRoute): string {
  switch (route.page) {
    case 'home':
      return '/';
    case 'services':
      return '/services';
    case 'about':
      return '/about';
    case 'contact':
      return '/contact';
    case 'portal':
      return '/portal';
    case 'blog':
      return route.slug ? `/blog/${encodeURIComponent(route.slug)}` : '/blog';
  }
}

export function useSiteRouter() {
  const [route, setRoute] = useState<SiteRoute>(() =>
    parseRoute(window.location.pathname)
  );

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((next: SiteRoute | string) => {
    const targetPath = typeof next === 'string' ? next : routeToPath(next);
    const parsed = parseRoute(targetPath);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(parsed);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return { route, navigate };
}
