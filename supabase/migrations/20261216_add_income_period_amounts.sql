-- Per-pay-period income amount overrides.
--
-- income.fixed_amount is the PLANNED paycheck. Hourly / variable earners need a
-- single pay period to differ (overtime, a short week, a bonus) WITHOUT changing
-- the planned amount for every other period. A row here overrides the amount for
-- exactly one (income, pay period); absence means "use the planned amount".
--
-- User-scoped (like income_early_payments / bill_payments / period_transfers) so
-- the delete-account function can clean it up by user_id.
create table if not exists income_period_amounts (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade,
  income_id uuid references income(id) on delete cascade,
  period_start date not null,
  amount numeric(10,2) not null,
  created_at timestamp default now(),
  unique (user_id, income_id, period_start)
);

alter table income_period_amounts enable row level security;

create policy "own income overrides" on income_period_amounts for all
using (user_id = auth.uid())
with check (user_id = auth.uid());
