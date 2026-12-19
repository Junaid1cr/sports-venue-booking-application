-- Local development grants.
-- Prisma Migrate creates a temporary "shadow database" to detect schema drift,
-- which needs the ability to create/drop databases. The mysql image only grants
-- the app user rights on its own schema, so widen them for local dev here.
-- (Production uses a managed MySQL user scoped to a single database.)
GRANT ALL PRIVILEGES ON *.* TO 'svb'@'%';
FLUSH PRIVILEGES;
