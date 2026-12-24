-- The first comment of the thread that this comment answers in. NULL starts a thread of its own.
ALTER TABLE comments ADD COLUMN reply_to INTEGER;
