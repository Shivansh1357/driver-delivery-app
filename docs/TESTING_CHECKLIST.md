# Manual Testing Checklist

Use this checklist to verify every feature before recording the demo video.

## Pre-requisites

- [ ] Supabase Dashboard: **Auth → Providers → Email → Uncheck "Confirm email"** → Save
- [ ] Android emulator running OR physical Android device connected
- [ ] Run `npx expo start --port 8082 --android`
- [ ] App loads without crashes

---

## 1. Authentication

### 1.1 Login Screen UI
- [ ] Truck icon with shadow card visible
- [ ] "Driver Delivery" title shown
- [ ] **Sign In / Sign Up** segmented control at top
- [ ] Email and Password fields visible
- [ ] Password field has **eye icon** (show/hide toggle)
- [ ] "Sign In" button (blue, full-width)
- [ ] "or" divider and helper text at bottom

### 1.2 Sign Up (New Account)
- [ ] Tap **Sign Up** tab → form shows Full Name, Email, Password
- [ ] Subtitle changes to "Get started with your driver account"
- [ ] Button changes to "Create Account"
- [ ] **Negative**: Tap "Create Account" with empty fields → error "Please fill in all fields"
- [ ] **Negative**: Enter password < 6 chars → error "Password must be at least 6 characters"
- [ ] **Positive**: Enter Full Name, Email, Password (6+ chars) → tap "Create Account"
- [ ] Navigates to Phone Verification screen
- [ ] Demo deliveries auto-seeded (8 deliveries created in background)

### 1.3 Phone OTP Verification
- [ ] Shows "Step 2 of 2" progress indicator
- [ ] Phone number input field visible
- [ ] "Skip for now (demo)" link visible
- [ ] **Positive**: Enter phone number (e.g. `+1234567890`) → tap "Send Verification Code"
- [ ] **Alert pops up**: "Demo Mode — SMS provider is not configured. Use OTP code: 123456"
- [ ] OTP input screen shows with 6 boxes
- [ ] Subtitle shows "Enter the demo verification code: **123456**"
- [ ] **Negative**: Enter `999999` → tap Verify → error "Invalid code. Demo OTP is 123456"
- [ ] **Positive**: Enter `123456` → tap Verify → navigates to Deliveries screen
- [ ] Resend timer counts down from 60s
- [ ] Back button returns to phone input step

### 1.4 Sign In (Existing Account)
- [ ] Tap **Sign In** tab
- [ ] Enter `driver@example.com` / `TestPass123`
- [ ] Tap "Sign In" → navigates to Deliveries screen (skips phone verification — already verified)
- [ ] **Negative**: Wrong password → error "Invalid login credentials"
- [ ] **Negative**: Non-existent email → error "Invalid login credentials"

### 1.5 Session Persistence
- [ ] Force close the app (swipe away from recents)
- [ ] Reopen app → still logged in (no login screen)

### 1.6 Sign Out
- [ ] Profile → scroll down → tap "Sign Out"
- [ ] Confirmation dialog: "Are you sure you want to sign out?"
- [ ] Tap "Sign Out" → redirects to Login screen
- [ ] Tap "Cancel" → stays on Profile

---

## 2. Deliveries Screen

### 2.1 UI Elements
- [ ] Dynamic greeting: "Good morning/afternoon/evening"
- [ ] Driver name shown (e.g. "Test Driver")
- [ ] Avatar circle (top-right) with first letter initial
- [ ] Stats cards with icons: **Pending** (box), **Delivered** (checkmark), **Total** (chart)
- [ ] Progress bar: "X of Y delivered — Z%"
- [ ] Filter tabs with counts: All (8), Assigned (5), In Transit (1), Delivered (1)

### 2.2 Delivery Cards
- [ ] Each card shows: Order ID, Customer Name, Phone, Address, Status badge
- [ ] Left colored border matches status (blue=assigned, orange=in-transit, green=delivered)
- [ ] Notes shown when present (e.g. "Leave at front door")
- [ ] "Mark Delivered" button visible on non-delivered cards
- [ ] "Details >" link navigates to delivery detail screen

### 2.3 Filter Tabs
- [ ] Tap **Assigned** → only assigned deliveries shown, count matches
- [ ] Tap **In Transit** → only in-transit shown
- [ ] Tap **Delivered** → only delivered shown (no "Mark Delivered" button)
- [ ] Tap **All** → all deliveries shown
- [ ] Empty filter shows custom message (e.g. "Nothing in transit" with truck icon)

### 2.4 Mark Delivered
- [ ] Tap "Mark Delivered" on any card
- [ ] **Confirmation dialog**: "Mark ORD-XXX as delivered?"
- [ ] Tap "Cancel" → nothing happens
- [ ] Tap "Confirm" → haptic feedback + status changes to "Delivered"
- [ ] Stats update immediately (Pending decreases, Delivered increases)
- [ ] Progress bar percentage updates

### 2.5 Interactive Elements
- [ ] Tap phone number → device dialer opens with the number
- [ ] Tap address row → device Maps app opens with the address
- [ ] Pull to refresh → loading spinner → deliveries reload from Supabase

### 2.6 Real-time Updates
- [ ] Keep app open on Deliveries screen
- [ ] In Supabase SQL Editor, run:
  ```sql
  INSERT INTO deliveries (order_id, driver_id, customer_name, address, latitude, longitude)
  VALUES ('ORD-REALTIME', 'YOUR_DRIVER_ID', 'Realtime Test', '500 Realtime St, Vancouver', 49.28, -123.12);
  ```
- [ ] New delivery appears **instantly** in the app without pulling to refresh
- [ ] Stats update automatically

---

## 3. Optimised Route Screen

### 3.1 Navigation
- [ ] Tap "Optimise Route" FAB on Deliveries screen
- [ ] Location permission dialog appears
- [ ] Grant "While using the app" → map loads

### 3.2 Map View
- [ ] Map shows driver's current location (blue pulsing dot)
- [ ] Numbered delivery markers visible (1, 2, 3...)
- [ ] Blue route polyline connecting stops
- [ ] Map auto-zooms to fit all markers
- [ ] Satellite/Standard toggle button (top-left)
- [ ] "Navigate" button (top-right) → opens Maps to first stop

### 3.3 Stats Bar
- [ ] Shows: Distance (e.g. "5.2km"), Est. Time (e.g. "18 min"), Delivered count (e.g. "2/8")
- [ ] Icons visible next to each stat

### 3.4 Stops List
- [ ] Stops listed below map in optimised order
- [ ] Each stop shows: sequence number, customer name, status badge, address
- [ ] **Clock-time ETA**: "Arriving ~2:45 PM" (not just duration)
- [ ] Duration in parentheses: "(18 min)"
- [ ] Notes shown when present
- [ ] "Navigate" button → opens device maps to that stop
- [ ] "Call" button → opens dialer (shown only when phone number exists)

### 3.5 Mark Delivered from Route
- [ ] Tap "Mark Delivered" on a stop
- [ ] **Confirmation dialog**: "Mark ORD-XXX as delivered? The route will be re-optimised..."
- [ ] Tap "Confirm" → stop disappears, route re-optimises
- [ ] Stats update (delivered count increases)
- [ ] Remaining stops reorder if better route found

### 3.6 Re-optimise
- [ ] Tap "Re-optimise" button
- [ ] Loading animation shown
- [ ] Route recalculates with current driver position

### 3.7 All Delivered
- [ ] Mark all stops as delivered
- [ ] Shows "All deliveries completed! Great job!" empty state

---

## 4. Push Notifications

### 4.1 Edge Function Trigger
- [ ] Open Supabase Dashboard → Edge Functions → `notify-new-delivery`
- [ ] Check logs show previous 200 OK responses
- [ ] In SQL Editor, INSERT a new delivery:
  ```sql
  INSERT INTO deliveries (order_id, driver_id, customer_name, address, latitude, longitude)
  VALUES ('ORD-PUSH-DEMO', 'YOUR_DRIVER_ID', 'Push Demo', '100 Push St, Vancouver', 49.28, -123.12);
  ```
- [ ] Check Edge Function logs → new 200 OK entry appears
- [ ] Response: `{"message": "No active push tokens for driver"}` (expected on emulator)

### 4.2 Client-side Handling (explain in video)
- [ ] `useNotifications` hook registers push token on login (physical device only)
- [ ] `setNotificationHandler` configured for foreground alerts
- [ ] `addNotificationResponseReceivedListener` refreshes deliveries on notification tap
- [ ] Android notification channel "deliveries" configured with vibration + sound

> **Note**: Push notifications only work on physical devices with a development build (not Expo Go SDK 53+). For the demo, show the Edge Function logs as proof the server-side works.

---

## 5. Profile Screen

### 5.1 UI Elements
- [ ] Blue gradient header with avatar and name
- [ ] Email shown below name
- [ ] **Completion Rate** ring (e.g. "50%") with "X of Y deliveries completed"
- [ ] Stats: Delivered, Total, Remaining
- [ ] **Today's Stats**: Delivered Today count
- [ ] Edit Profile: Full Name (editable), Phone (read-only)
- [ ] "Save Changes" button
- [ ] "Demo Data" card with "Seed Demo Deliveries" button
- [ ] Red "Sign Out" button
- [ ] App version at bottom

### 5.2 Edit Profile
- [ ] Change Full Name → tap "Save Changes"
- [ ] Alert: "Profile updated!"
- [ ] Go back to Deliveries → greeting shows new name

### 5.3 Seed Demo Deliveries
- [ ] Tap "Seed Demo Deliveries" → Alert: "8 demo deliveries added!"
- [ ] Go back to Deliveries → pull to refresh → new deliveries appear
- [ ] Can seed multiple times (unique order IDs each time)

---

## 6. Edge Cases

- [ ] **Empty state**: New account with no deliveries → shows "No deliveries yet" empty state
- [ ] **100% complete**: Mark all as delivered → progress bar 100%, "All caught up!" message
- [ ] **Network error**: Toggle airplane mode → mark delivered → should show error or rollback
- [ ] **Password toggle**: Tap eye icon on login → password visible → tap again → hidden
- [ ] **Back navigation**: Use Android back button on each screen → navigates correctly
- [ ] **Keyboard handling**: Keyboard doesn't cover input fields on login/phone screens

---

## Quick Test Credentials

| Account | Email | Password | Phone Verified |
|---------|-------|----------|----------------|
| Existing | `driver@example.com` | `TestPass123` | Yes |
| New | Sign up with any email | Any 6+ char password | Use OTP `123456` |

## Find Your Driver ID

```sql
SELECT id, email FROM auth.users;
```

---

## Video Recording Order

1. Sign Up → Phone OTP → Deliveries (with auto-seeded data)
2. Browse deliveries, tap filters, tap phone/address
3. Mark one delivered (show confirmation dialog)
4. Open Optimised Route → show map, stops, ETAs
5. Mark delivered from route (show re-optimisation)
6. Navigate + Call buttons
7. Profile → completion rate, edit name, seed more data
8. Real-time demo (SQL INSERT → appears instantly)
9. Push notification (show Edge Function logs)
10. Sign out → back to login
