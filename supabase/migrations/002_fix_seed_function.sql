-- Fix seed function: add SECURITY DEFINER and unique order_ids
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
