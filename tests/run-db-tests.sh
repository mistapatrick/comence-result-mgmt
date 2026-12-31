#!/bin/sh
# Rebuilds a THROW-AWAY database from your SQL files and runs the database tests (updates 9 to 18).
# Needs psql and a local PostgreSQL server you can create databases on. Never point this at your live Supabase.
#   sh tests/run-db-tests.sh            (set PGHOST, PGPORT, PGUSER if needed)
cd "$(dirname "$0")/.." || exit 1
DB=${COMENCE_TEST_DB:-comence_test}
dropdb --if-exists "$DB" >/dev/null 2>&1; createdb "$DB" || { echo "Could not create the test database"; exit 1; }
export PGDATABASE=$DB
psql -q -v ON_ERROR_STOP=1 -f tests/db-stub.sql >/dev/null 2>&1 || { echo "FAILED: tests/db-stub.sql"; exit 1; }
for f in supabase/schema.sql supabase/update-[2-9]-*.sql supabase/update-10-*.sql; do
  psql -q -v ON_ERROR_STOP=1 -f "$f" >/dev/null 2>&1 || { echo "FAILED to apply $f"; exit 1; }
done
{ psql -q -f tests/db.test.sql 2>&1
  psql -q -v ON_ERROR_STOP=1 -f supabase/update-11-pupil-gender.sql >/dev/null 2>&1 || echo "FAIL could not apply update 11"
  psql -q -f tests/db-gender.test.sql 2>&1
  psql -q -v ON_ERROR_STOP=1 -f supabase/update-12-parents-readmit-head-ai.sql >/dev/null 2>&1 || echo "FAIL could not apply update 12"
  psql -q -f tests/db-update12.test.sql 2>&1
  psql -q -v ON_ERROR_STOP=1 -f supabase/update-13-idempotency.sql >/dev/null 2>&1 || echo "FAIL could not apply update 13"
  psql -q -f tests/db-update13.test.sql 2>&1
  psql -q -v ON_ERROR_STOP=1 -f supabase/update-14-fill-admission-gaps.sql >/dev/null 2>&1 || echo "FAIL could not apply update 14"
  psql -q -f tests/db-update14.test.sql 2>&1
  psql -q -v ON_ERROR_STOP=1 -f supabase/update-15-roster-print-testimonials.sql >/dev/null 2>&1 || echo "FAIL could not apply update 15"
  psql -q -f tests/db-update15.test.sql 2>&1
  psql -q -v ON_ERROR_STOP=1 -f supabase/update-16-fees-and-store.sql >/dev/null 2>&1 || echo "FAIL could not apply update 16"
  psql -q -f tests/db-update16.test.sql 2>&1
  psql -q -f tests/db-update17.test.sql 2>&1
  psql -q -v ON_ERROR_STOP=1 -f supabase/update-18-fees-per-term.sql >/dev/null 2>&1 || echo "FAIL could not apply update 18"
  psql -q -f tests/db-update18.test.sql 2>&1; } | grep -E "PASS|FAIL" | sed 's/^.*NOTICE:  //' | tee /tmp/db-test-output.txt
echo; echo "passed: $(grep -c '^PASS' /tmp/db-test-output.txt)   failed: $(grep -c '^FAIL' /tmp/db-test-output.txt)"
