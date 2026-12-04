begin;

alter table public.reviews drop constraint if exists reviews_real_body_length_check;
-- Apply the new limit to new/edited reviews without deleting or cutting old text.
-- NOT VALID preserves any older reviews between 2,049 and 5,000 characters.
alter table public.reviews add constraint reviews_real_body_length_check
  check (is_demo or (char_length(btrim(review_body)) > 0 and char_length(review_body) <= 2048))
  not valid;

commit;
