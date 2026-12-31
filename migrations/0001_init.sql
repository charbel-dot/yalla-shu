CREATE TABLE events (
  id INTEGER PRIMARY KEY,
  at INTEGER NOT NULL,
  anon TEXT NOT NULL,
  session TEXT NOT NULL,
  type TEXT NOT NULL,
  lang TEXT NOT NULL,
  dish TEXT,
  value TEXT,
  filters TEXT
);
CREATE INDEX events_at ON events (at);
CREATE INDEX events_session ON events (session, type);
CREATE TABLE reports (
  id INTEGER PRIMARY KEY,
  at INTEGER NOT NULL,
  dish TEXT NOT NULL,
  reason TEXT NOT NULL,
  note TEXT NOT NULL
);
