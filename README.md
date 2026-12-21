# WordLock

Phase 1: proof that an AccessibilityService can block a chosen app on Android 16.
No vocabulary, database or React yet.

## Test
1. Actions tab > latest run > download `wordlock-debug` and install the APK.
2. App info > menu (⋮) > Allow restricted settings (if the toggle is greyed out).
3. Open WordLock, enable the accessibility service, pick an app to block.
4. Open that app: the block screen should appear.
5. Tap "Mark today done": the app should open normally until tomorrow.

Also test after a reboot and after clearing recent apps (XOS may kill the service).

This is not a device lock. It can be turned off in Settings or uninstalled.
Each CI build has a new debug key, so uninstall before installing a newer build.
