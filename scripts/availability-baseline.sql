-- Completed shows only. Use the listing weekday so after-midnight slots stay
-- with the night they were sold for. A missing count tells us nothing about sales.
WITH shows AS (
  SELECT "listingDate", "showId", "startsAt",
    min("observedAt") FILTER (WHERE remaining = 0) AS first_zero,
    max("observedAt") FILTER (WHERE remaining IS NOT NULL) AS last_known,
    max("observedAt") FILTER (WHERE remaining > 0) AS last_positive
  FROM show_availability
  WHERE "startsAt" <= extract(epoch FROM now())
  GROUP BY "listingDate", "showId", "startsAt"
), observations AS (
  SELECT s.*,
    to_char(s."listingDate", 'Dy') AS weekday,
    to_char(to_timestamp(s."startsAt") AT TIME ZONE 'America/New_York', 'HH24:MI') AS slot,
    (SELECT max(a."observedAt")
     FROM show_availability a
     WHERE a."listingDate" = s."listingDate" AND a."showId" = s."showId"
       AND a."startsAt" = s."startsAt" AND a."observedAt" < s.first_zero
       AND a.remaining > 0) AS prior_positive
  FROM shows s
)
SELECT coalesce(weekday, 'All') AS listing_day, coalesce(slot, 'All') AS local_time,
  count(*) AS shows,
  count(last_known) AS with_counts,
  count(first_zero) AS seen_sold_out,
  count(first_zero) FILTER (WHERE prior_positive IS NULL) AS already_full_at_first_count,
  -- Only a later known count gives us a chance to observe a reopening.
  count(*) FILTER (WHERE last_known > first_zero) AS sold_out_with_followup,
  count(*) FILTER (WHERE last_positive > first_zero) AS seen_reopened,
  -- Bound the observed transition between the last positive and first zero.
  count(prior_positive) AS observed_sellouts,
  round((percentile_cont(0.5) WITHIN GROUP (ORDER BY ("startsAt" - first_zero) / 3600.0)
    FILTER (WHERE prior_positive IS NOT NULL))::numeric, 1) AS median_min_hours_before,
  round((percentile_cont(0.5) WITHIN GROUP (ORDER BY ("startsAt" - prior_positive) / 3600.0))::numeric, 1)
    AS median_max_hours_before
FROM observations
GROUP BY GROUPING SETS ((), (weekday), (slot), (weekday, slot))
ORDER BY grouping(weekday, slot) DESC, median_min_hours_before DESC NULLS LAST, listing_day, local_time;
