-- Driver Delivery App — Initial Schema
-- Run this in Supabase SQL Editor or via supabase db push

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drivers table (extends auth.users)
CREATE TABLE public.drivers (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT,
  phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Delivery status enum
CREATE TYPE delivery_status AS ENUM ('pending', 'assigned', 'in_transit', 'delivered', 'failed');

-- Deliveries table
CREATE TABLE public.deliveries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id TEXT NOT NULL UNIQUE,
  driver_id UUID REFERENCES public.drivers(id),
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  address TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  status delivery_status NOT NULL DEFAULT 'assigned',
  notes TEXT,
  estimated_delivery_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Push tokens table
CREATE TABLE public.push_tokens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id UUID NOT NULL REFERENCES public.drivers(id) ON DELETE CASCADE,
  expo_push_token TEXT NOT NULL,
  device_type TEXT NOT NULL DEFAULT 'android',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(driver_id, expo_push_token)
);

-- Indexes
CREATE INDEX idx_deliveries_driver_id ON public.deliveries(driver_id);
CREATE INDEX idx_deliveries_status ON public.deliveries(status);
CREATE INDEX idx_deliveries_driver_status ON public.deliveries(driver_id, status);
CREATE INDEX idx_push_tokens_driver_id ON public.push_tokens(driver_id);

-- Updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER drivers_updated_at
  BEFORE UPDATE ON public.drivers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER deliveries_updated_at
  BEFORE UPDATE ON public.deliveries
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Row Level Security
ALTER TABLE public.drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Drivers can view own profile"
  ON public.drivers FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Drivers can update own profile"
  ON public.drivers FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Drivers can insert own profile"
  ON public.drivers FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Drivers can view own deliveries"
  ON public.deliveries FOR SELECT USING (auth.uid() = driver_id);

CREATE POLICY "Drivers can update own deliveries"
  ON public.deliveries FOR UPDATE
  USING (auth.uid() = driver_id)
  WITH CHECK (auth.uid() = driver_id);

CREATE POLICY "Drivers can manage own push tokens"
  ON public.push_tokens FOR ALL
  USING (auth.uid() = driver_id)
  WITH CHECK (auth.uid() = driver_id);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.deliveries;

-- Auto-create driver profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.drivers (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Seed demo deliveries function
CREATE OR REPLACE FUNCTION seed_demo_deliveries(target_driver_id UUID)
RETURNS VOID AS $$
DECLARE
  suffix TEXT;
BEGIN
  -- Generate unique suffix to avoid order_id conflicts on re-seed
  suffix := substr(gen_random_uuid()::TEXT, 1, 4);

  INSERT INTO public.deliveries (order_id, driver_id, customer_name, customer_phone, address, latitude, longitude, status, notes) VALUES
    ('ORD-' || suffix || '-01', target_driver_id, 'Sarah Johnson', '+1234567890', '123 Main St, Vancouver, BC V6B 1A1', 49.2827, -123.1207, 'assigned', 'Leave at front door'),
    ('ORD-' || suffix || '-02', target_driver_id, 'Mike Chen', '+1234567891', '456 Granville St, Vancouver, BC V6C 1T2', 49.2838, -123.1187, 'assigned', 'Ring doorbell'),
    ('ORD-' || suffix || '-03', target_driver_id, 'Emily Davis', '+1234567892', '789 Robson St, Vancouver, BC V6Z 1B7', 49.2812, -123.1244, 'assigned', 'Call on arrival'),
    ('ORD-' || suffix || '-04', target_driver_id, 'James Wilson', '+1234567893', '321 Davie St, Vancouver, BC V6B 5T4', 49.2773, -123.1289, 'in_transit', NULL),
    ('ORD-' || suffix || '-05', target_driver_id, 'Lisa Park', '+1234567894', '555 Burrard St, Vancouver, BC V7X 1M8', 49.2859, -123.1187, 'pending', 'Fragile items'),
    ('ORD-' || suffix || '-06', target_driver_id, 'Tom Brown', '+1234567895', '100 W Hastings St, Vancouver, BC V6B 1G8', 49.2844, -123.1097, 'assigned', NULL),
    ('ORD-' || suffix || '-07', target_driver_id, 'Anna Lee', '+1234567896', '888 Nelson St, Vancouver, BC V6Z 2H1', 49.2797, -123.1267, 'assigned', 'Apt 1204, buzz 1204'),
    ('ORD-' || suffix || '-08', target_driver_id, 'David Kim', '+1234567897', '200 Cambie St, Vancouver, BC V6B 2M9', 49.2776, -123.1149, 'delivered', NULL);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
