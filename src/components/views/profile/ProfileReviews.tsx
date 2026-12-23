import { IconTile } from "../../ui/IconTile";
import { Star } from "lucide-react";
import { Card } from "../../ui/Card";
import { initials, value, type ProfileState } from "./useProfile";

export function ProfileReviews({ profile }: { profile: ProfileState }) {
  const { text, profileRating, displayedReviewCount, profileReviews, formatFullDate } = profile;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <IconTile className="size-12 rounded-xl bg-amber-50 text-amber-500 dark:bg-amber-500/10">
          <Star className="h-6 w-6 fill-current" />
        </IconTile>
        <div>
          <strong className="text-xl font-black">{Number.isFinite(profileRating) ? profileRating.toFixed(1) : "—"}</strong>
          <span className="ml-1 text-sm text-slate-500">/ 5</span>
          <p className="text-xs text-slate-500">{text.tabReviews} ({displayedReviewCount.toLocaleString()})</p>
        </div>
      </div>
      {profileReviews.length === 0 && (
        <div className="py-10 text-center">
          <h2 className="font-bold">{text.noReviews}</h2>
          <p className="mt-1 text-sm text-slate-500">{text.noReviewsHint}</p>
        </div>
      )}
      {profileReviews.map((review, index) => {
        const reviewer = (review.reviewer || review.user || review.author || {}) as Record<string, unknown>;
        const name = value(reviewer.name || review.reviewer_name || review.author_name) || text.noValue;
        const rating = Math.max(0, Math.min(5, Number(review.rating || review.score || 0)));
        return (
          <Card key={value(review.id) || `${name}-${index}`} className="shadow-none">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-100 text-sm font-bold dark:bg-slate-800">
                {initials(name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{name}</p>
                <p className="text-xs text-slate-500">{formatFullDate(review.created_at || review.date)}</p>
              </div>
              <div className="flex items-center gap-1 text-sm font-bold">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />{rating.toFixed(1)}
              </div>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 [overflow-wrap:anywhere]">
              {value(review.comment || review.review || review.body || review.text) || text.noValue}
            </p>
          </Card>
        );
      })}
    </div>
  );
}
