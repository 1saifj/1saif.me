-- marks is what happened on the page, one bit each; MARKS in the Worker names them. The first four bits tell a person
-- from a bot that sends a normal browser string. The first one, the default, is "unknown": rows from before this
-- column have it, so they count as people.
ALTER TABLE views ADD COLUMN marks INTEGER NOT NULL DEFAULT 1;

-- error is the first error in the site's own code on that page, without quoted text or a query string. '' is none.
ALTER TABLE views ADD COLUMN error TEXT NOT NULL DEFAULT '';

-- One automated source has opened the home page again and again since November 2026: Chrome on Windows, no referrer,
-- and never past the first screen (at most 25% of that page). Its rows lose the "unknown" bit, so the report counts them
-- apart. No row is deleted. marks = 1 keeps this safe to run again.
UPDATE views SET marks = 0 WHERE marks = 1 AND page = '/' AND channel = 'direct' AND device = 'desktop' AND browser = 'Chrome' AND os = 'Windows' AND scroll <= 25;
