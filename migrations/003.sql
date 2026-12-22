create table team_login(singleton boolean primary key default true check(singleton), login text unique not null, hash text not null);
delete from sessions;
update users set tg=null where tg is not null;
