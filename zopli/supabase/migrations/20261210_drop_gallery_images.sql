-- Swipeable product photo gallery: extra photo URLs per drop.
alter table public.daily_drops add column if not exists gallery_images jsonb;
comment on column public.daily_drops.gallery_images is 'Extra product photo URLs (https), shown after image_url in the swipeable gallery.';

-- admin_stage_manual_candidate also passes p_payload.gallery_images (https links, up to 7)
-- into the candidate payload; publish_drop_candidate copies it to daily_drops through
-- jsonb_populate_record. Applied in place with a guarded replace of the image_url line.
do $mig$
declare
  d text;
  old_line text := $x$'image_url', coalesce(trim(p_payload ->> 'image_url'), ''),$x$;
  new_line text := $x$'image_url', coalesce(trim(p_payload ->> 'image_url'), ''),
    'gallery_images', (
      select jsonb_agg(v) from (
        select trim(v) as v
        from jsonb_array_elements_text(
          case when jsonb_typeof(p_payload -> 'gallery_images') = 'array'
               then p_payload -> 'gallery_images' else '[]'::jsonb end
        ) as t(v)
        where trim(v) ~* '^https://'
        limit 7
      ) s
    ),$x$;
begin
  d := pg_get_functiondef('public.admin_stage_manual_candidate'::regproc);
  if position(old_line in d) = 0 then
    raise exception 'image_url line not found in admin_stage_manual_candidate';
  end if;
  if position('gallery_images' in d) = 0 then
    execute replace(d, old_line, new_line);
  end if;
end
$mig$;
