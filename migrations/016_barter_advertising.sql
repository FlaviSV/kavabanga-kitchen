alter table expenses add column barter_invoice integer unique references invoices(id);
