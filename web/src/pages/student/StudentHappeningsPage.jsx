import { useEffect, useState } from 'react';
import { ArrowSquareOut, Calendar, Newspaper, PlayCircle } from '@phosphor-icons/react';
import { studentApi } from '../../api/studentApi.js';
import { extractApiError } from '../../api/authApi.js';
import { StatusBadge } from '../../components/StatusBadge.jsx';

function formatEventDate(val) {
  if (!val) return '-';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getYoutubeEmbedUrl(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').trim();
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (u.pathname.startsWith('/embed/')) return url;
    }
  } catch {
    return null;
  }
  return null;
}

function categoryTone(cat) {
  if (cat === 'ACHIEVEMENT') return 'gold';
  if (cat === 'SPORTS') return 'success';
  if (cat === 'EVENT') return 'navy';
  return 'neutral';
}

export function StudentHappeningsPage() {
  const [happenings, setHappenings] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    studentApi
      .listHappenings()
      .then((res) => {
        if (active) setHappenings(res.data?.happenings || []);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to load campus happenings.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = categoryFilter
    ? happenings.filter((h) => h.category === categoryFilter)
    : happenings;

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-lg font-bold text-[#0A2240]">Campus Happenings</h1>
          <p className="text-xs text-[#64748B]">
            School achievements, annual events, sports milestones, and campus stories
          </p>
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-[#E6E8EC] bg-white px-3 py-2 text-xs font-medium text-[#0A2240] focus:border-[#C89B3C] focus:outline-none"
        >
          <option value="">All Categories</option>
          <option value="ACHIEVEMENT">Achievement</option>
          <option value="EVENT">Event</option>
          <option value="SPORTS">Sports</option>
          <option value="ACADEMIC">Academic</option>
          <option value="NEWS">News</option>
        </select>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-[#E5E9F2] bg-white p-8 text-center text-xs text-slate-500">
          Loading campus happenings...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E5E9F2] bg-white p-8 text-center text-xs text-slate-500">
          <Newspaper className="mx-auto mb-2 h-7 w-7 text-slate-300" />
          No school happenings or achievements published yet.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((item) => {
            const ytEmbed = getYoutubeEmbedUrl(item.externalMediaUrl);
            return (
              <article
                key={item.id}
                className="prestige-card overflow-hidden rounded-xl"
              >
                {item.mediaType === 'IMAGE' && item.mediaUrl && (
                  <img
                    src={item.mediaUrl}
                    alt={item.title}
                    className="h-56 w-full object-cover"
                  />
                )}

                {item.mediaType === 'VIDEO' && item.mediaUrl && (
                  <video
                    src={item.mediaUrl}
                    controls
                    className="h-56 w-full bg-black object-cover"
                  />
                )}

                {!item.mediaUrl && ytEmbed && (
                  <div className="aspect-video w-full bg-slate-900">
                    <iframe
                      src={ytEmbed}
                      title={item.title}
                      className="h-full w-full"
                      allowFullScreen
                    />
                  </div>
                )}

                <div className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge label={item.category} tone={categoryTone(item.category)} />
                    <span className="font-tabular inline-flex items-center gap-1 text-[11px] text-[#64748B]">
                      <Calendar className="h-3.5 w-3.5 text-[#C89B3C]" />
                      {formatEventDate(item.eventDate)}
                    </span>
                  </div>

                  <h2 className="font-heading mt-3 text-base font-bold text-[#0A2240]">{item.title}</h2>
                  <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[#334155]">
                    {item.description}
                  </p>

                  {item.externalMediaUrl && !ytEmbed && (
                    <a
                      href={item.externalMediaUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#E6D5A9] bg-[#FBF6EA] px-3 py-1.5 text-xs font-semibold text-[#0A2240] transition-colors hover:border-[#C89B3C]"
                    >
                      <PlayCircle className="h-3.5 w-3.5 text-[#8C6A22]" weight="duotone" />
                      Watch / View Media
                      <ArrowSquareOut className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
