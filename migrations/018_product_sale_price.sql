alter table catalog add column sale_price numeric(10,2)
    check (sale_price is null or (kind = 'Продукт' and sale_price > 0 and sale_price <= 10000000));
