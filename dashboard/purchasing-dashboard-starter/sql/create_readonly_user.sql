-- Run as a PostgreSQL administrator in the database used by Purchasing.
-- After creating the role, set its password interactively with:
--   psql -d postgres
--   \password purchasing_reader
-- Never commit a password to this file or to Git.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'purchasing_reader') THEN
    EXECUTE 'CREATE ROLE purchasing_reader LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION';
  END IF;
END
$$;

ALTER ROLE purchasing_reader NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;

GRANT CONNECT ON DATABASE postgres TO purchasing_reader;
GRANT USAGE ON SCHEMA public TO purchasing_reader;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO purchasing_reader;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT ON TABLES TO purchasing_reader;

-- Verification: this should return false.
SELECT rolsuper, rolcreatedb, rolcreaterole, rolreplication
FROM pg_roles
WHERE rolname = 'purchasing_reader';

-- Test that a write is rejected (run separately after connecting as purchasing_reader):
-- DELETE FROM public.fact_purchasing WHERE 1 = 0;
-- Expected: ERROR: permission denied for table fact_purchasing
