-- Variable (weekly) spending categories — groceries, gas, and other day-to-day
-- money that isn't a scheduled bill. Stored as a JSONB array on the household so
-- all clients (web, mobile, macOS) read the same list:
--   [{ "id": "...", "name": "Groceries", "amount": 100, "cadence": "weekly" }, ...]
-- cadence is "weekly" or "monthly". These amounts are subtracted from each pay
-- period's projected End Balance so the forecast isn't bills-only.
alter table households
  add column if not exists variable_spending jsonb not null default '[]'::jsonb;
