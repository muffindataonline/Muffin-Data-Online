-- Muffin Data — enquiry & referral storage (Cloudflare D1 / SQLite)
CREATE TABLE IF NOT EXISTS enquiries (
  id               TEXT PRIMARY KEY,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  full_name        TEXT NOT NULL,
  email            TEXT NOT NULL,
  phone            TEXT NOT NULL,
  company          TEXT NOT NULL,
  industry         TEXT NOT NULL,
  website          TEXT,
  country          TEXT NOT NULL,
  desk_employees   INTEGER NOT NULL,
  non_desk_employees INTEGER NOT NULL,
  years_of_data    INTEGER NOT NULL,
  data_systems     TEXT NOT NULL,      -- JSON array
  dataset_types    TEXT NOT NULL,      -- JSON array
  message          TEXT,
  estimate         TEXT,
  consent          INTEGER NOT NULL,
  ip_hash          TEXT,
  user_agent       TEXT,
  status           TEXT NOT NULL DEFAULT 'new',
  email_notified   INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_enquiries_created ON enquiries(created_at);
CREATE INDEX IF NOT EXISTS idx_enquiries_ip ON enquiries(ip_hash, created_at);

CREATE TABLE IF NOT EXISTS referrals (
  id               TEXT PRIMARY KEY,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  referrer_name    TEXT NOT NULL,
  referrer_email   TEXT NOT NULL,
  referrer_phone   TEXT,
  referrer_type    TEXT NOT NULL,
  company_name     TEXT NOT NULL,
  company_website  TEXT,
  company_industry TEXT NOT NULL,
  company_country  TEXT NOT NULL,
  company_size     TEXT NOT NULL,
  contact_name     TEXT,
  contact_email    TEXT,
  relationship     TEXT,
  contact_aware    INTEGER NOT NULL,
  consent          INTEGER NOT NULL,
  ip_hash          TEXT,
  user_agent       TEXT,
  status           TEXT NOT NULL DEFAULT 'new',
  email_notified   INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_referrals_created ON referrals(created_at);
CREATE INDEX IF NOT EXISTS idx_referrals_ip ON referrals(ip_hash, created_at);
CREATE INDEX IF NOT EXISTS idx_referrals_company ON referrals(company_name);
