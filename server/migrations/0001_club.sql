-- Binding DB. Apply once via wrangler d1 migrations apply.
CREATE TABLE accounts (
 id TEXT PRIMARY KEY,
 created INTEGER NOT NULL,
 club TEXT NOT NULL,
 squad TEXT NOT NULL,
 shape TEXT NOT NULL,
 revision INTEGER NOT NULL DEFAULT 0,
 xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
 highest INTEGER NOT NULL DEFAULT 1 CHECK (highest BETWEEN 1 AND 100)
);
CREATE TABLE identities (
 provider TEXT NOT NULL CHECK (provider IN ('email','google')),
 subject TEXT NOT NULL,
 owner TEXT NOT NULL REFERENCES accounts(id),
 PRIMARY KEY (provider,subject),
 UNIQUE(owner,provider)
);
CREATE TABLE sessions (
 hash TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES accounts(id),
 created INTEGER NOT NULL, expires INTEGER NOT NULL
);
CREATE INDEX sessions_expiry ON sessions(expires);
CREATE INDEX sessions_user ON sessions(owner);
CREATE TABLE challenges (
 key TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES accounts(id),
 mode TEXT NOT NULL CHECK (mode IN ('link','recover')),
 value TEXT NOT NULL, expires INTEGER NOT NULL
);
CREATE INDEX challenges_expiry ON challenges(expires);
CREATE TABLE quotas (key TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX quotas_expiry ON quotas(expires);
CREATE TABLE ai_ticket (
 owner TEXT PRIMARY KEY REFERENCES accounts(id),
 id TEXT UNIQUE NOT NULL, started INTEGER NOT NULL
);
CREATE TABLE results (
 owner TEXT NOT NULL REFERENCES accounts(id), id TEXT NOT NULL,
 mode TEXT NOT NULL CHECK (mode IN ('ai','online')),
 gf INTEGER NOT NULL CHECK (gf>=0), ga INTEGER NOT NULL CHECK (ga>=0),
 xp INTEGER NOT NULL CHECK (xp BETWEEN 0 AND 115),
 at INTEGER NOT NULL, PRIMARY KEY(owner,id)
);
CREATE INDEX results_recent ON results(owner,mode,at DESC);
CREATE TABLE records (
 owner TEXT NOT NULL REFERENCES accounts(id), mode TEXT NOT NULL,
 played INTEGER NOT NULL DEFAULT 0, wins INTEGER NOT NULL DEFAULT 0,
 draws INTEGER NOT NULL DEFAULT 0, losses INTEGER NOT NULL DEFAULT 0,
 gf INTEGER NOT NULL DEFAULT 0, ga INTEGER NOT NULL DEFAULT 0,
 clean INTEGER NOT NULL DEFAULT 0, streak INTEGER NOT NULL DEFAULT 0,
 best INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(owner,mode)
);
-- Immutable XP ledger. A duplicate key never fires this trigger.
CREATE TRIGGER credit AFTER INSERT ON results BEGIN
 UPDATE accounts SET xp=xp+NEW.xp WHERE id=NEW.owner;
 UPDATE accounts SET highest=max(highest,(
  WITH RECURSIVE levels(l,cost) AS (
   SELECT 1,0 UNION ALL
   SELECT l+1,cost+10*CAST((205+50*(l-1)+3*(l-1)*(l-1))/10 AS INTEGER)
   FROM levels WHERE l<100
  ) SELECT max(l) FROM levels WHERE cost<=accounts.xp
 )) WHERE id=NEW.owner;
 INSERT OR IGNORE INTO records(owner,mode) VALUES(NEW.owner,NEW.mode);
 UPDATE records SET played=played+1,wins=wins+(NEW.gf>NEW.ga),
  draws=draws+(NEW.gf=NEW.ga),losses=losses+(NEW.gf<NEW.ga),
  gf=gf+NEW.gf,ga=ga+NEW.ga,clean=clean+(NEW.ga=0),
  streak=CASE WHEN NEW.gf>NEW.ga THEN streak+1 ELSE 0 END,
  best=max(best,CASE WHEN NEW.gf>NEW.ga THEN streak+1 ELSE 0 END)
 WHERE owner=NEW.owner AND mode=NEW.mode;

-- A delayed Room alarm may insert an older match after the next game ended.
-- Only in this case rebuild streaks from chronological order.
 UPDATE records SET (streak,best)=(
  WITH seq AS (
   SELECT gf>ga AS won,
    sum(gf<=ga) OVER (ORDER BY at DESC,rowid DESC ROWS UNBOUNDED PRECEDING) AS losses_since
   FROM results WHERE owner=NEW.owner AND mode=NEW.mode
  ), runs AS (
   SELECT losses_since,sum(won) AS n FROM seq GROUP BY losses_since
  )
  SELECT coalesce(max(n) FILTER (WHERE losses_since=0),0),max(n) FROM runs
 ) WHERE owner=NEW.owner AND mode=NEW.mode
  AND EXISTS(SELECT 1 FROM results WHERE owner=NEW.owner AND mode=NEW.mode AND at>NEW.at);
END;
