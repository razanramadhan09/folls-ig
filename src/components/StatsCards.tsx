import { motion } from 'motion/react';
import type { AnalysisResult, SnapshotDiffResult } from '../types/instagram';

interface StatsCardsProps {
  analysis: AnalysisResult;
  deactivatedCount: number;
  diff: SnapshotDiffResult | null;
}

export function StatsCards({
  analysis,
  deactivatedCount,
  diff,
}: StatsCardsProps) {
  const { stats } = analysis;
  const unfollowCount = diff?.lostFollowerBreakdown.unfollowed.length ?? 0;
  const netFollowerDelta = diff
    ? diff.newFollowers.length -
      (diff.unfollowedYou.length - diff.lostFollowerBreakdown.likelyRenamed.length)
    : null;

  const cards = [
    {
      key: 'followers',
      label: 'Followers',
      value: stats.followersCount.toLocaleString('id-ID'),
      sub: `${stats.notFollowedBackByYouCount.toLocaleString('id-ID')} ga kamu follback`,
      delta: netFollowerDelta,
      accent: 'default' as const,
    },
    {
      key: 'following',
      label: 'Following',
      value: stats.followingCount.toLocaleString('id-ID'),
      sub: `${stats.neverFollowedCount.toLocaleString('id-ID')} gapernah follow`,
      delta: null,
      accent: 'default' as const,
    },
    diff
      ? {
          key: 'unfollow',
          label: 'Unfollow Kamu',
          value: unfollowCount.toLocaleString('id-ID'),
          sub: `${deactivatedCount.toLocaleString('id-ID')} akun nonaktif`,
          delta: null,
          accent: 'mandarin' as const,
        }
      : {
          key: 'neverFollowed',
          label: 'Gapernah Follow',
          value: stats.neverFollowedCount.toLocaleString('id-ID'),
          sub: `${deactivatedCount.toLocaleString('id-ID')} akun nonaktif`,
          delta: null,
          accent: 'mandarin' as const,
        },
    {
      key: 'mutuals',
      label: 'Mutualan',
      value: stats.mutualsCount.toLocaleString('id-ID'),
      sub: `${stats.followBackRate}% dari following · rasio ${stats.ratio}x`,
      delta: null,
      accent: 'forest' as const,
      progress: stats.followBackRate,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map((card, idx) => (
        <motion.div
          key={card.key}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.4,
            delay: idx * 0.05,
            ease: [0.22, 1, 0.36, 1],
          }}
          whileHover={{ y: -2 }}
          className={`rounded-3xl p-5 transition-shadow hover:shadow-md hover:shadow-[#0D5C47]/8 dark:hover:shadow-black/30 ${
            card.accent === 'mandarin'
              ? 'bg-[#FD550A]/10 dark:bg-[#FD550A]/15'
              : 'bg-white/85 dark:bg-[#0F241D]'
          }`}
        >
          <p
            className={`font-mono-num text-[11px] font-semibold uppercase tracking-wider ${
              card.accent === 'mandarin'
                ? 'text-[#D44100] dark:text-[#FF854D]'
                : 'text-[#3E5C52] dark:text-[#9CB5AC]'
            }`}
          >
            {card.label}
          </p>

          <div className="mt-2.5 flex items-baseline gap-2">
            <span
              className={`font-display text-3xl font-extrabold leading-none sm:text-4xl ${
                card.accent === 'mandarin'
                  ? 'text-[#FD550A]'
                  : card.accent === 'forest'
                    ? 'text-[#0D5C47] dark:text-[#E0F354]'
                    : 'text-[#0B2820] dark:text-[#F5F2E9]'
              }`}
            >
              {card.value}
            </span>

            {card.delta !== null && (
              <span
                className={`font-mono-num rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  card.delta > 0
                    ? 'bg-[#E0F354] text-[#0B2820]'
                    : card.delta < 0
                      ? 'bg-[#FD550A]/15 text-[#D44100] dark:text-[#FF7A3D]'
                      : 'bg-[#0D5C47]/10 text-[#3E5C52] dark:text-[#9CB5AC]'
                }`}
              >
                {card.delta > 0 ? `+${card.delta}` : card.delta}
              </span>
            )}
          </div>

          {typeof card.progress === 'number' ? (
            <div className="mt-3">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0D5C47]/15 dark:bg-white/10">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, card.progress)}%` }}
                  transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full rounded-full bg-[#0D5C47] dark:bg-[#E0F354]"
                />
              </div>
              <p className="font-mono-num mt-1.5 text-[11px] text-[#3E5C52] dark:text-[#9CB5AC]">
                {card.sub}
              </p>
            </div>
          ) : (
            <p className="mt-2 text-xs text-[#3E5C52] dark:text-[#9CB5AC]">{card.sub}</p>
          )}
        </motion.div>
      ))}
    </div>
  );
}
