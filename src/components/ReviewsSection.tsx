import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  MessageSquarePlus,
  Pause,
  Play,
  Star,
  X,
} from 'lucide-react';
import {
  loadAllReviews,
  saveCustomReview,
  type ReviewItem,
} from '../data/editorialContent';
import { RevealBlock } from './StoryMotion';

interface ReviewsSectionProps {
  compact?: boolean;
}

const ReviewCard: React.FC<{ rev: ReviewItem }> = ({ rev }) => (
  <article className="w-[330px] sm:w-[390px] shrink-0 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between transition-transform duration-300 hover:-translate-y-0.5 shadow-xs">
    <div>
      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
        <span className="font-medium text-emerald-700">
          {rev.reviewerType === 'student' ? 'Student Rider' : 'Fleet Driver'}
        </span>
        <span className="inline-flex items-center gap-0.5 text-amber-500">
          {Array.from({ length: rev.rating }).map((_, s) => (
            <Star
              key={s}
              className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
            />
          ))}
        </span>
      </div>

      <h3 className="mt-3 text-base font-semibold text-slate-900 leading-snug">
        {rev.headline}
      </h3>
      <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
        &ldquo;{rev.story}&rdquo;
      </p>
    </div>

    <div className="mt-5 pt-4 border-t border-slate-100">
      <p className="text-sm font-semibold text-slate-900">{rev.authorName}</p>
      <p className="text-xs text-slate-600 mt-0.5">{rev.affiliation}</p>
      <p className="mt-2 text-xs text-slate-500">
        {rev.corridor} · {rev.vehicleClass} · {rev.verifiedDate}
      </p>
    </div>
  </article>
);

export const ReviewsSection: React.FC<ReviewsSectionProps> = ({
  compact = false,
}) => {
  const [reviews, setReviews] = useState<ReviewItem[]>(() => loadAllReviews());
  const [filter, setFilter] = useState<'all' | 'student' | 'driver'>('all');
  const [showForm, setShowForm] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  // Submission state
  const [authorName, setAuthorName] = useState('');
  const [reviewerType, setReviewerType] = useState<'student' | 'driver'>('student');
  const [affiliation, setAffiliation] = useState('');
  const [corridor, setCorridor] = useState('UNILAG Akoka → UI Ibadan');
  const [vehicleClass, setVehicleClass] = useState('18-Seater Shuttle Bus');
  const [rating, setRating] = useState(5);
  const [headline, setHeadline] = useState('');
  const [story, setStory] = useState('');
  const [formError, setFormError] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState('');

  const filtered = useMemo(
    () =>
      reviews.filter((r) =>
        filter === 'all' ? true : r.reviewerType === filter
      ),
    [reviews, filter]
  );

  // Repeat filtered cards if needed so one track half always overflows wide desktops
  const loopSet = useMemo(() => {
    const base = compact && filter === 'all' ? filtered : filtered;
    if (base.length === 0) return [];
    const repeats = base.length < 4 ? 2 : 1;
    const expanded: ReviewItem[] = [];
    for (let i = 0; i < repeats; i += 1) {
      expanded.push(...base);
    }
    return expanded;
  }, [filtered, compact, filter]);

  const studentCount = reviews.filter((r) => r.reviewerType === 'student').length;
  const driverCount = reviews.filter((r) => r.reviewerType === 'driver').length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (
      authorName.trim().length < 2 ||
      affiliation.trim().length < 3 ||
      headline.trim().length < 6 ||
      story.trim().length < 20
    ) {
      setFormError(
        'Please complete your name, campus or role, headline, and at least a short journey story.'
      );
      return;
    }

    const newItem: ReviewItem = {
      id: `rev_${Date.now()}`,
      authorName: authorName.trim(),
      reviewerType,
      affiliation: affiliation.trim(),
      corridor: corridor.trim(),
      vehicleClass,
      rating,
      headline: headline.trim(),
      story: story.trim(),
      verifiedDate: 'December 2026',
    };

    const next = saveCustomReview(newItem);
    setReviews(next);
    setAuthorName('');
    setAffiliation('');
    setHeadline('');
    setStory('');
    setShowForm(false);
    setSubmittedNotice('Your journey review has been added to CampusRide.');
  };

  return (
    <section className="py-16 bg-slate-50 border-t border-slate-200 overflow-hidden">
      <div className="mx-auto max-w-7xl px-6">
        <RevealBlock>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-emerald-700">
                Verified Voices Across 12 Campuses · Students & Fleet Captains
              </p>
              <h2 className="mt-2 text-2xl md:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                Real journeys shared by Nigerian students and partner drivers
              </h2>
              <p className="mt-2 text-sm md:text-base text-slate-600">
                Hover over any card to pause the stream, or filter between
                student riders and fleet drivers.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Functional segmented filter tabs */}
              <div
                role="tablist"
                aria-label="Filter reviews by role"
                className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'all'}
                  onClick={() => setFilter('all')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === 'all'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All ({reviews.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'student'}
                  onClick={() => setFilter('student')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === 'student'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Students ({studentCount})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={filter === 'driver'}
                  onClick={() => setFilter('driver')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === 'driver'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Drivers ({driverCount})
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                aria-pressed={isPaused}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isPaused ? (
                  <>
                    <Play className="h-3.5 w-3.5 text-emerald-600" />
                    Resume Scroll
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5 text-slate-600" />
                    Pause Scroll
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setSubmittedNotice('');
                  setShowForm((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MessageSquarePlus className="h-3.5 w-3.5 text-emerald-600" />
                Write a Review
              </button>
            </div>
          </div>
        </RevealBlock>

        {submittedNotice && (
          <div className="mt-6 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{submittedNotice}</span>
          </div>
        )}

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 md:p-8 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">
                Submit a Student or Driver Journey Review
              </h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Close review form"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="e.g. Toluwalope Adewale"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Role
                </label>
                <select
                  value={reviewerType}
                  onChange={(e) =>
                    setReviewerType(e.target.value as 'student' | 'driver')
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                >
                  <option value="student">University Student</option>
                  <option value="driver">Fleet Driver Partner</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Campus / Fleet Affiliation
                </label>
                <input
                  type="text"
                  value={affiliation}
                  onChange={(e) => setAffiliation(e.target.value)}
                  placeholder="e.g. 300L Computer Science · UI"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Corridor
                </label>
                <input
                  type="text"
                  value={corridor}
                  onChange={(e) => setCorridor(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Vehicle Tier
                </label>
                <select
                  value={vehicleClass}
                  onChange={(e) => setVehicleClass(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                >
                  <option value="18-Seater Shuttle Bus">
                    18-Seater Shuttle Bus
                  </option>
                  <option value="Budget Ride-Share Sedan">
                    Budget Ride-Share Sedan
                  </option>
                  <option value="Private Luxury Car Hire">
                    Private Luxury Car Hire
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Rating
                </label>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                >
                  <option value={5}>5 / 5 Stars — Exceptional</option>
                  <option value={4}>4 / 5 Stars — Very Good</option>
                  <option value={3}>3 / 5 Stars — Satisfactory</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Review Headline
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Summarize your trip comfort, safety, or payout experience"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Your Experience
              </label>
              <textarea
                rows={3}
                value={story}
                onChange={(e) => setStory(e.target.value)}
                placeholder="Describe pickup punctuality, PIN verification, cabin comfort, or GPS tracking..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              />
            </div>

            {formError && (
              <p className="text-xs font-medium text-red-600">{formError}</p>
            )}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
              >
                Publish Review
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Endless horizontal scrolling marquee with edge fade masks */}
      <div
        className="relative mt-10 w-full overflow-hidden motion-reduce:overflow-x-auto motion-reduce:px-6"
        aria-label="Continuous stream of verified student and driver reviews"
      >
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 sm:w-24 bg-gradient-to-r from-slate-50 to-transparent motion-reduce:hidden" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 sm:w-24 bg-gradient-to-l from-slate-50 to-transparent motion-reduce:hidden" />

        <div
          key={filter}
          className="animate-reviews-marquee py-1"
          style={{
            animationPlayState: isPaused ? 'paused' : 'running',
          }}
        >
          <div className="flex shrink-0 gap-6 pr-6">
            {loopSet.map((rev, idx) => (
              <ReviewCard key={`a-${rev.id}-${idx}`} rev={rev} />
            ))}
          </div>
          <div
            className="flex shrink-0 gap-6 pr-6 motion-reduce:hidden"
            aria-hidden="true"
          >
            {loopSet.map((rev, idx) => (
              <ReviewCard key={`b-${rev.id}-${idx}`} rev={rev} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

