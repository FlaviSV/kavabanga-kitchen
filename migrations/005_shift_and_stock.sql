alter table tasks add column stock_item integer references catalog;
alter table movements add column production_task integer unique references tasks;
update tasks t set stock_item=c.id
from catalog c where t.beg is null and c.kind='Полуфабрикат' and t.source='stock-'||c.id||'-'||t.day::text and t.unit=c.unit;
