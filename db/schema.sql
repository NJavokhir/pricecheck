CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'contributor',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS items (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  subcategory TEXT,
  material TEXT,
  technique TEXT,
  origin_style TEXT,
  size_cm REAL,
  colors TEXT[],
  attributes JSONB NOT NULL DEFAULT '{}',
  notes TEXT,
  search_text TEXT,
  embedding vector(1536),
  status TEXT NOT NULL DEFAULT 'approved',
  source TEXT NOT NULL DEFAULT 'field',
  external_id TEXT UNIQUE,
  created_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS items_embedding_idx ON items USING hnsw (embedding vector_cosine_ops);
CREATE INDEX IF NOT EXISTS items_status_idx ON items (status);

CREATE TABLE IF NOT EXISTS item_images (
  id SERIAL PRIMARY KEY,
  item_id INT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS item_images_item_idx ON item_images (item_id);

CREATE TABLE IF NOT EXISTS price_observations (
  id SERIAL PRIMARY KEY,
  item_id INT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  price NUMERIC NOT NULL,
  currency TEXT NOT NULL,
  price_uzs NUMERIC NOT NULL,
  price_type TEXT NOT NULL DEFAULT 'asking',
  seller_name TEXT,
  market TEXT,
  city TEXT,
  observed_at DATE NOT NULL DEFAULT CURRENT_DATE,
  source TEXT NOT NULL DEFAULT 'field',
  created_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS price_obs_item_idx ON price_observations (item_id);

CREATE TABLE IF NOT EXISTS scans (
  id SERIAL PRIMARY KEY,
  image_url TEXT,
  image_hash TEXT,
  ai JSONB,
  result JSONB,
  seller_price NUMERIC,
  seller_currency TEXT,
  lang TEXT,
  ip_hash TEXT,
  feedback JSONB,
  duration_ms INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS scans_hash_idx ON scans (image_hash);
CREATE INDEX IF NOT EXISTS scans_ip_idx ON scans (ip_hash, created_at);

CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  data JSONB,
  ip_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Monetization: freemium + passes sold by the team (cash / card / link)
ALTER TABLE scans ADD COLUMN IF NOT EXISTS device_id TEXT;
CREATE INDEX IF NOT EXISTS scans_device_idx ON scans (device_id);

CREATE TABLE IF NOT EXISTS passes (
  id SERIAL PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  plan TEXT NOT NULL,
  days INT NOT NULL,
  amount NUMERIC NOT NULL,
  currency TEXT NOT NULL,
  amount_usd NUMERIC NOT NULL,
  method TEXT NOT NULL,
  country TEXT,
  note TEXT,
  sold_by INT REFERENCES users(id) ON DELETE SET NULL,
  devices TEXT[] NOT NULL DEFAULT '{}',
  activated_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS events_name_idx ON events (name, created_at);

-- Stripe Checkout (test mode): one pass per paid session
ALTER TABLE passes ADD COLUMN IF NOT EXISTS stripe_session TEXT UNIQUE;
