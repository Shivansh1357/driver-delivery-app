-- Push notification webhook trigger
-- Fires when a new delivery is INSERT'd, calls the Edge Function via pg_net

-- Enable pg_net for async HTTP calls from Postgres
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- Trigger function: sends delivery data to Edge Function
CREATE OR REPLACE FUNCTION notify_new_delivery()
RETURNS TRIGGER AS $$
DECLARE
  payload JSONB;
  request_id BIGINT;
BEGIN
  -- Only fire for deliveries assigned to a driver
  IF NEW.driver_id IS NULL THEN
    RETURN NEW;
  END IF;

  payload := jsonb_build_object(
    'type', 'INSERT',
    'table', 'deliveries',
    'record', jsonb_build_object(
      'id', NEW.id,
      'order_id', NEW.order_id,
      'driver_id', NEW.driver_id,
      'customer_name', NEW.customer_name,
      'address', NEW.address
    )
  );

  -- Fire-and-forget HTTP POST to the Edge Function via pg_net
  -- Replace the URL with your project's Edge Function URL
  SELECT net.http_post(
    url := 'https://whxrderhukdzzflizbpe.supabase.co/functions/v1/notify-new-delivery',
    body := payload,
    headers := '{"Content-Type": "application/json"}'::JSONB
  ) INTO request_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Attach trigger
DROP TRIGGER IF EXISTS on_delivery_inserted ON public.deliveries;

CREATE TRIGGER on_delivery_inserted
  AFTER INSERT ON public.deliveries
  FOR EACH ROW
  EXECUTE FUNCTION notify_new_delivery();
