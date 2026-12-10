-- The classifier is rules-based (no AI keys), so new rows default to 'rules'.
alter table public.dev_profiles alter column classified_by set default 'rules';
