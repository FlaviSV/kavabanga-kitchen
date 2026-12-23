alter table orders drop constraint orders_price_check;
alter table orders add constraint orders_price_check
  check (price > 0 or (price = 0 and coalesce(info->>'paymentMode', '') = 'barter'));
