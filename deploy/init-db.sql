\set ON_ERROR_STOP on
\getenv app_password KITCHEN_DB_PASSWORD
create role kitchen_app login password :'app_password' nosuperuser nocreatedb nocreaterole noinherit;
create database kitchen owner kitchen_app;
revoke connect on database kitchen from public;
