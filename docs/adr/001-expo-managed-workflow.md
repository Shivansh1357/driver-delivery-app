# ADR 001: Expo Managed Workflow

## Status
Accepted

## Context
We need to build a React Native app targeting Android APK delivery within 1-2 days. Options are bare React Native, Expo bare workflow, or Expo managed workflow.

## Decision
Use **Expo SDK 54 managed workflow**.

## Consequences

**Pros:**
- Zero native config — no Gradle/Xcode setup, no `android/` or `ios/` folders to maintain
- EAS Build generates APKs in the cloud — no local Android SDK required
- OTA updates via `expo-updates` for post-submission fixes
- Rich ecosystem: expo-location, expo-notifications, expo-haptics work out of the box
- Faster iteration with Expo Go for development

**Cons:**
- Some native modules not available (though all required ones are supported)
- Larger APK size (~30MB vs ~15MB bare) due to Expo runtime
- Must use EAS or prebuild for production builds

**Why not bare workflow?**
- Assessment timeline is 1-2 days — managed workflow eliminates all native config overhead
- Every required feature (maps, location, notifications) has Expo-compatible packages
- No custom native code needed for this scope
