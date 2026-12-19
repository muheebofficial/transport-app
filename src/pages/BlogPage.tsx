import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  PenSquare,
  Search,
  Share2,
  X,
} from 'lucide-react';
import {
  BLOG_CATEGORIES,
  STORY_MEDIA,
  saveCustomBlogPost,
  type BlogCategory,
  type BlogPost,
} from '../data/editorialContent';
import type { SiteRoute } from '../lib/router';
import { RevealBlock, StoryMediaFrame } from '../components/StoryMotion';

interface BlogPageProps {
  posts: BlogPost[];
  onPostsUpdated: (next: BlogPost[]) => void;
  slug?: string;
  onNavigate: (route: SiteRoute | string) => void;
  isSignedIn: boolean;
  onSignIn: () => Promise<void>;
}

export const BlogPage: React.FC<BlogPageProps> = ({
  posts,
  onPostsUpdated,
  slug,
  onNavigate,
  isSignedIn,
  onSignIn,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<
    'All' | BlogCategory
  >('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [readProgress, setReadProgress] = useState(0);

  // Composer state
  const [showComposer, setShowComposer] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] =
    useState<BlogCategory>('Student Travel');
  const [newAuthor, setNewAuthor] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newCorridor, setNewCorridor] = useState('UNILAG · UI');
  const [newBody, setNewBody] = useState('');
  const [composerError, setComposerError] = useState('');

  const activeArticle = useMemo(
    () => (slug ? posts.find((p) => p.slug === slug) : undefined),
    [slug, posts]
  );

  // Smooth article scroll reading progress bar
  useEffect(() => {
    if (!activeArticle) {
      setReadProgress(0);
      return;
    }
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - doc.clientHeight;
      if (total <= 0) {
        setReadProgress(100);
        return;
      }
      setReadProgress(Math.min(100, Math.round((window.scrollY / total) * 100)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [activeArticle]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      const catMatch =
        selectedCategory === 'All' || post.category === selectedCategory;
      const queryMatch =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.corridorTag.toLowerCase().includes(q) ||
        post.authorName.toLowerCase().includes(q);
      return catMatch && queryMatch;
    });
  }, [posts, selectedCategory, searchQuery]);

  const handlePublishPost = (e: React.FormEvent) => {
    e.preventDefault();
    setComposerError('');
    if (
      newTitle.trim().length < 8 ||
      newAuthor.trim().length < 2 ||
      newBody.trim().length < 40
    ) {
      setComposerError(
        'Please enter a descriptive headline, author name, and at least 40 characters of article text.'
      );
      return;
    }

    const baseSlug = newTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const uniqueSlug = `${baseSlug || 'campus-story'}-${Date.now().toString().slice(-4)}`;
    const paragraphs = newBody
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    const created: BlogPost = {
      id: `post_${Date.now()}`,
      slug: uniqueSlug,
      title: newTitle.trim(),
      excerpt: paragraphs[0]?.slice(0, 175) || newTitle.trim(),
      category: newCategory,
      authorName: newAuthor.trim(),
      authorRole: newRole.trim() || 'Campus Contributor',
      publishedAt: 'December 2026',
      readMinutes: Math.max(2, Math.ceil(newBody.split(/\s+/).length / 180)),
      coverImage: STORY_MEDIA.blogCorridor,
      corridorTag: newCorridor.trim() || 'Nigeria Campus Network',
      paragraphs: paragraphs.length > 0 ? paragraphs : [newBody.trim()],
      keyTakeaways: [
        'Verified community dispatch submitted via CampusRide Journal.',
      ],
    };

    const updated = saveCustomBlogPost(created);
    onPostsUpdated(updated);
    setNewTitle('');
    setNewAuthor('');
    setNewRole('');
    setNewBody('');
    setShowComposer(false);
    onNavigate({ page: 'blog', slug: created.slug });
  };

  // Article Detail Reader View
  if (activeArticle) {
    const related = posts
      .filter((p) => p.id !== activeArticle.id)
      .slice(0, 3);

    const handleShare = async () => {
      try {
        await navigator.clipboard.writeText(window.location.href);
        setCopiedNotice(true);
        window.setTimeout(() => setCopiedNotice(false), 2400);
      } catch {
        setCopiedNotice(false);
      }
    };

    return (
      <article className="bg-white">
        {/* Scroll Reading Progress Bar */}
        <div
          aria-hidden="true"
          className="sticky top-[61px] z-30 h-1 w-full bg-slate-100"
        >
          <div
            className="h-full bg-emerald-600 transition-transform duration-150 origin-left"
            style={{ transform: `scaleX(${readProgress / 100})` }}
          />
        </div>

        <div className="mx-auto max-w-4xl px-6 py-12">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'blog' })}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to CampusRide Journal
          </button>

          <header className="mt-6 space-y-4">
            <p className="text-xs font-medium text-slate-500">
              {activeArticle.category} · {activeArticle.corridorTag} ·{' '}
              {activeArticle.readMinutes} min read · {activeArticle.publishedAt}
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
              {activeArticle.title}
            </h1>
            <p className="text-base md:text-lg text-slate-600 leading-relaxed">
              {activeArticle.excerpt}
            </p>

            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {activeArticle.authorName}
                </p>
                <p className="text-xs text-slate-500">
                  {activeArticle.authorRole}
                </p>
              </div>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5 text-emerald-600" />
                {copiedNotice ? 'Link Copied' : 'Share Story'}
              </button>
            </div>
          </header>

          <div className="mt-8">
            <StoryMediaFrame
              src={activeArticle.coverImage}
              alt={activeArticle.title}
              aspectClass="aspect-[16/9]"
              kenBurns={false}
            />
          </div>

          {/* Structured Takeaways */}
          {activeArticle.keyTakeaways.length > 0 && (
            <div className="mt-10 rounded-xl border border-slate-200 bg-slate-50 p-6">
              <p className="text-xs font-semibold text-emerald-700">
                Key Journey Takeaways
              </p>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                {activeArticle.keyTakeaways.map((point) => (
                  <li key={point} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Full Editorial Prose */}
          <div className="mt-10 space-y-6 text-base text-slate-700 leading-[1.8]">
            {activeArticle.paragraphs.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>

          <div className="mt-12 rounded-2xl border border-slate-200 bg-slate-900 p-7 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-emerald-300 font-medium">
                Ready to ride along this corridor?
              </p>
              <p className="mt-1 text-lg font-semibold">
                Book PIN-verified student coaches or luxury SUVs online
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                isSignedIn ? onNavigate({ page: 'portal' }) : onSignIn()
              }
              className="rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isSignedIn ? 'Open Transit Portal' : 'Sign In & Book'}
            </button>
          </div>
        </div>

        {/* Related Articles */}
        <section className="border-t border-slate-200 bg-slate-50 py-14 px-6">
          <div className="mx-auto max-w-7xl">
            <h2 className="text-xl font-bold text-slate-900">
              More from CampusRide Journal
            </h2>
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((post) => (
                <article
                  key={post.id}
                  className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between"
                >
                  <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                    <img
                      src={post.coverImage}
                      alt={post.title}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-xs text-slate-500">
                        {post.category} · {post.readMinutes} min read
                      </p>
                      <h3 className="mt-1.5 text-base font-semibold text-slate-900">
                        {post.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({ page: 'blog', slug: post.slug })
                      }
                      className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                    >
                      Read Story
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </article>
    );
  }

  const featured = filteredPosts[0] || posts[0];
  const remaining = filteredPosts.filter((p) => p.id !== featured?.id);

  return (
    <div className="bg-slate-50 min-h-screen">
      {/* Journal Header */}
      <section className="border-b border-slate-200 bg-white py-14 px-6">
        <div className="mx-auto max-w-7xl flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <p className="animate-hero-lift text-xs font-medium text-emerald-700">
              CampusRide Journal · Interstate Safety, Luxury & Corridor Guides
            </p>
            <h1 className="animate-hero-lift text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              Stories of safer highways, restful cabins & campus transit
            </h1>
            <p className="text-sm md:text-base text-slate-600">
              Field dispatches from safety engineers, senior fleet captains, and
              Nigerian university commuters.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowComposer((v) => !v)}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors self-start cursor-pointer whitespace-nowrap"
          >
            <PenSquare className="h-3.5 w-3.5" />
            Publish Campus Story
          </button>
        </div>
      </section>

      {/* Story Composer */}
      {showComposer && (
        <section className="mx-auto max-w-5xl px-6 pt-8">
          <form
            onSubmit={handlePublishPost}
            className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 space-y-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                Publish a New Journal Dispatch
              </h2>
              <button
                type="button"
                onClick={() => setShowComposer(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Close article composer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Article Headline
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Morning Express Boarding Tips at UNIBEN Ugbowo Gate"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as BlogCategory)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                >
                  {BLOG_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Corridor Tag
                </label>
                <input
                  type="text"
                  value={newCorridor}
                  onChange={(e) => setNewCorridor(e.target.value)}
                  placeholder="e.g. LAG-BEN"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Author Name
                </label>
                <input
                  type="text"
                  value={newAuthor}
                  onChange={(e) => setNewAuthor(e.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Author Role or Campus
                </label>
                <input
                  type="text"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  placeholder="e.g. Campus Ambassador · UNIBEN"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Article Body (separate paragraphs with blank lines)
              </label>
              <textarea
                rows={5}
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                placeholder="Share highway guidance, vehicle cabin insights, or campus boarding tips..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            {composerError && (
              <p className="text-xs font-medium text-red-600">{composerError}</p>
            )}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowComposer(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
              >
                Publish Article
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Filter & Search Bar */}
      <section className="mx-auto max-w-7xl px-6 pt-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-200/70 p-1">
            {(['All', ...BLOG_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search corridors, safety, cabins..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Featured & Grid */}
      <section className="mx-auto max-w-7xl px-6 py-10 space-y-10">
        {filteredPosts.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center space-y-3">
            <BookOpen className="mx-auto h-8 w-8 text-slate-400" />
            <p className="text-base font-semibold text-slate-900">
              No journal articles match your filter
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            {featured && (
              <RevealBlock>
                <article className="grid grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <div className="lg:col-span-7 aspect-[16/10] lg:aspect-auto lg:h-full bg-slate-100 overflow-hidden">
                    <img
                      src={featured.coverImage}
                      alt={featured.title}
                      referrerPolicy="no-referrer"
                      decoding="async"
                      className="h-full w-full object-cover animate-ken-burns"
                    />
                  </div>
                  <div className="lg:col-span-5 p-7 md:p-9 flex flex-col justify-between gap-6">
                    <div>
                      <p className="text-xs font-medium text-emerald-700">
                        Featured Story · {featured.category} ·{' '}
                        {featured.readMinutes} min read
                      </p>
                      <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 leading-snug">
                        {featured.title}
                      </h2>
                      <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                        {featured.excerpt}
                      </p>
                    </div>
                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                      <div className="text-xs text-slate-500">
                        <p className="font-semibold text-slate-900">
                          {featured.authorName}
                        </p>
                        <p>{featured.publishedAt}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({ page: 'blog', slug: featured.slug })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        Read Full Story
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              </RevealBlock>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {remaining.map((post, idx) => (
                <RevealBlock key={post.id} delayMs={(idx % 3) * 80}>
                  <article className="group h-full overflow-hidden rounded-xl border border-slate-200 bg-white flex flex-col justify-between">
                    <div>
                      <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
                        <img
                          src={post.coverImage}
                          alt={post.title}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      </div>
                      <div className="p-6">
                        <p className="text-xs text-slate-500">
                          {post.category} · {post.readMinutes} min read
                        </p>
                        <h3 className="mt-2 text-lg font-semibold text-slate-900 leading-snug group-hover:text-emerald-700 transition-colors">
                          {post.title}
                        </h3>
                        <p className="mt-2 text-sm text-slate-600 line-clamp-3">
                          {post.excerpt}
                        </p>
                      </div>
                    </div>

                    <div className="px-6 pb-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-600 font-medium">
                        {post.authorName}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({ page: 'blog', slug: post.slug })
                        }
                        className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                      >
                        Read Article
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                </RevealBlock>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
};
