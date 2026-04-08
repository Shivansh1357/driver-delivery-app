# Submission Guide

## Video Recording Checklist

Record a screen capture of the following flow on your Mac. Use QuickTime (File > New Screen Recording) or Loom.

### Demo Flow (in order)

1. **App Launch** — Show the login screen
2. **Sign Up** — Create a new account (email + password + name)
3. **Phone Verification** — Enter phone, receive OTP, verify (or skip for demo)
4. **Deliveries Screen** — Show the delivery list with:
   - Stats cards (Pending / Delivered / Total)
   - Progress bar
   - Filter tabs — tap each one (All, Assigned, In Transit, Delivered)
   - Scroll through delivery cards
5. **Mark Delivered** — Tap "Mark Delivered" on one card, show stats update
6. **Optimise Route** — Tap the "Optimise Route" button
7. **Route Screen** — Show:
   - Map with polyline route and numbered markers
   - Stats bar (distance, time, delivered count)
   - Stops list with ETAs
   - Tap "Navigate" to show it opens device maps
   - Tap "Call" to show dialer
   - Tap "Re-optimise"
   - Mark a delivery from the route screen
8. **Profile** — Show:
   - Completion rate ring
   - Today's Stats
   - Edit name and save
   - Seed Demo Deliveries button
9. **Real-time** — Open Supabase Dashboard SQL Editor, INSERT a new delivery, show it appear instantly in the app
10. **Push Notification** — Show the Edge Function triggering (or explain the architecture)
11. **Sign Out** — Sign out and show redirect to login

### Tips
- Keep the demo under 5 minutes
- Narrate what you're doing
- Show the code briefly (folder structure, key files)
- Mention architectural decisions

## APK Sharing

### Build the APK
```bash
# Option 1: EAS Cloud Build (no local Android SDK needed)
eas login
eas init
eas build -p android --profile preview

# Option 2: Local Build (requires Android SDK)
npx expo prebuild -p android
cd android && ./gradlew assembleRelease
# APK at: android/app/build/outputs/apk/release/app-release.apk
```

### Share the APK
Upload to Google Drive and set sharing to "Anyone with the link".

## Repository Preparation

```bash
# Ensure .env is NOT committed
cat .gitignore | grep .env

# Ensure .env.example exists
cat .env.example

# Verify no secrets in codebase
grep -r "SUPABASE" --include="*.ts" --include="*.tsx" src/ | grep -v "EXPO_PUBLIC" | grep -v "process.env"
```

## Email Template

```
Subject: React Native Assessment — Driver Delivery App — [Your Name]

Hi Chirag,

Please find my submission for the React Native Developer assessment:

- GitHub Repository: [link]
- Video Demo: [Loom/Drive/YouTube link]
- APK Download: [Google Drive link]

Key highlights:
- Full Supabase integration (Auth, Realtime, Edge Functions, RLS)
- TSP route optimization using OSRM (free, no API key)
- Real-time delivery updates via Postgres subscriptions
- Push notifications via Supabase Edge Function + Expo Push
- Production-quality UI with animations, haptics, and accessibility

Tech stack: Expo SDK 54, TypeScript (strict), Zustand, React Navigation, react-native-maps

Happy to walk through any part of the codebase.

Best,
[Your Name]
```

## Supabase Setup for Reviewers

To test the app with a fresh Supabase project:

1. Create a project at [supabase.com](https://supabase.com)
2. Run the migration SQL from `supabase/migrations/001_initial_schema.sql`
3. Deploy the edge function: `supabase functions deploy notify-new-delivery`
4. Disable email confirmation: Dashboard > Auth > Providers > Email > uncheck "Confirm email"
5. Copy project URL and anon key to `.env`

### Trigger a Test Notification

```sql
-- First, sign up and note your driver ID from the drivers table
-- Then insert a test delivery:
INSERT INTO deliveries (order_id, driver_id, customer_name, address, latitude, longitude)
VALUES ('ORD-TEST', 'YOUR_DRIVER_ID', 'Test Customer', '100 Test St, Vancouver', 49.28, -123.12);
```

The Edge Function will fire and send a push notification to the driver's registered device.
