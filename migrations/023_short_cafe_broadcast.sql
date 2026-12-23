update cafe_broadcast_settings
set config = jsonb_set(config, '{format}', '"short"'::jsonb)
where id = 1;
