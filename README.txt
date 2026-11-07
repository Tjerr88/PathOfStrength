PATH OF STRENGTH 3.2.18 — GITHUB PAGES

A quiet practice for attention, strength and physical capacity.
This folder is the complete static web app. No build or dependencies are required.

PUBLISH
1. Upload the contents of this folder to your existing GitHub repository root.
2. Replace the existing files, including index.html and service-worker.js.
3. Keep your current GitHub Pages branch and root-folder configuration.
4. After deployment, close and reopen the installed web app to load the update.

FINAL POLISH
Consistent paper, forest and brass colours throughout the app.
Larger touch controls and compact exercise cards with aligned illustrations.
Unified dialogs with scrollable content, accessible keyboard focus and visible actions.
English interface, updated check-in wording, and reduced-motion support.
Training selection, prescribed rep ranges, saved history and progression are unchanged.

PRACTICE
Kettlebell is the default. Three patterns rotate per completed kettlebell circuit.
Recovery, Energy and Sleep use explicit 1–5 ratings.
Record actual reps within each exercise's prescribed range.
Optional accessories and carry can be added to the same completed KB session later that day.
Bell Test unlocks at 28 completed strength-training dates, with reminders at 42 and 56.
KB, BB and BW count at most once per date. Zone 2 and recovery count toward monthly practices.
Failed tests before 56 preserve the cycle and silence reminders for 14 more strength-training dates.
Failed tests at 56 or later restart with the same bell; passed tests restart with the new bell.

ANDROID AND WEB
The Android APK includes a 2 × 2 widget and two optional local reminders.
Reminder times are independent and configurable in Options > Reminders.
Practice reminder: only if no practice has been completed today.
Extras reminder: only when today's completed KB session has extras available to resume.
Both are suppressed during an active session. Android may delay delivery to save battery.
These native reminders and the widget are not available in the web version.

DATA
Practice is stored locally on each device/browser. Use Backup & restore regularly.
Installing the supplied APK over the existing app preserves its app identity.
Do not uninstall or clear app/browser data to update.
The web app works offline after its first complete load. YouTube links require internet.

VALIDATION
Browser checks cover mobile/tablet/landscape layout, rep bounds, saved reps,
recovery ratings, same-session extras, reminder eligibility, Bell Test cycles,
backup validation and offline hosting from a repository subpath.
Android compilation and APK signature verification are checked separately.
Physical-device delivery of notifications, sound and widget behaviour still needs a device check.
The supplied APK retains the existing development signing identity for upgrade compatibility;
it is not a store-signed commercial release.

3.2.18 UPDATE
First recorded reps at a new higher kettlebell weight are recognised as a load milestone, separately from same-weight rep improvements. Requires earlier recorded reps for the same exercise and bell configuration.
Light / Good / Heavy is available immediately after the KB circuit is saved. Later accessories/carry preserve that circuit rating without asking for it again.

3.2.18 UPDATE
Per-exercise KB load selector: Bodyweight, Default bell, or Other weight. Choices are remembered; each session saves its actual exercise loads. Default follows the session bell; explicit BW/custom choices stay fixed. Comparisons use recorded exercise loads. Historical records are unchanged.
Remove-set buttons are spaced away from plus buttons. Finish circuit requires confirmation; cancelling leaves the session untouched.

3.2.18 REMINDER FIX
The saved Circuit complete choice screen no longer suppresses the evening extras reminder. Actually active workouts still suppress reminders. Android keeps an existing pending alarm when the app resumes, including delayed alarms that are already due. Configuration changes, reboot and clock changes still reschedule. Physical-device notification delivery is not verified.
