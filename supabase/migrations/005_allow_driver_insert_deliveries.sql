-- Allow drivers to insert deliveries for themselves
-- Needed for the "Test Push Notification" button in Profile screen
CREATE POLICY "Drivers can insert own deliveries"
  ON public.deliveries FOR INSERT
  WITH CHECK (auth.uid() = driver_id);
