# FEMITIENO

FEMITIENO is a privacy-first, local-first app for understanding menstrual cycles, fertility, pregnancy and postpartum recovery. It runs on Android, iOS, Windows, macOS and Linux from one Flutter codebase. It is built around three ideas:

1. **Your data stays with you.** Everything is stored on your device, encrypted. There is no account, no analytics, no advertising and no server of its own.
2. **Honesty about uncertainty.** The app never guesses on your behalf. Every field has a "Not sure" choice, every prediction is a range with a stated confidence, and every estimate can explain how it was made.
3. **Education, not diagnosis.** FEMITIENO is a tracker and a guide. It cannot diagnose conditions, confirm pregnancy, act as contraception, or assess emergencies, and it says so wherever it matters.

---

## 1. Who it is for

- People tracking periods and cycle patterns.
- People trying to understand ovulation and the fertile window, with or without temperature and LH tests.
- People who are pregnant and want dating, appointment preparation and plain-language education.
- People recovering after birth or loss who want optional, low-pressure notes.
- People who want to prepare a clear summary for a clinician.
- Anyone who wants a health tracker that does not collect their data.

---

## 2. Navigation and layout

The app has five main tabs:

| Tab | Purpose |
|---|---|
| **Today** | Your day at a glance: where you are in the cycle, the current estimate, quick logging, check-in and safety links |
| **Cycle** | Calendar, history, cycle-length charts, fertility view and the insights hub |
| **Learn** | Lessons, quizzes, myths and a glossary |
| **Companion** | MIRA, the guide, for questions and the guided check-in |
| **Profile** | Settings, pregnancy, backup, privacy, reminders, export, language |

The layout adapts to the screen: a bottom bar on phones, a side rail on tablets, and an expanded sidebar on desktop widths with content kept to a readable width. Each tab keeps its own scroll position and navigation history. Detail screens (lessons, pregnancy, privacy and so on) open full-screen over the tabs.

**Appearance:** light, dark or follow-system themes in a plum, coral, teal and ivory palette. Light-theme text and icon colours were chosen to meet WCAG AA contrast. The app honours the operating system's reduce-motion setting and large-text settings, and interactive controls have at least 48 dp targets.

**Brand visuals:** the logo is a small interactive 3D object (translucent rings around a glowing seed) drawn by the app's own 3D renderer. When reduced motion is on it is shown as a still frame.

---

## 3. First run

Onboarding is short and optional at every step:

1. A welcome and privacy summary.
2. A choice of goal (understanding cycles, trying to conceive, avoiding pregnancy, pregnancy, or just exploring). The goal only changes wording and emphasis. For example, when the goal is avoiding pregnancy, a visible reminder states that calendar estimates are not contraception.
3. A consent-style acknowledgement that the app is a tracker and educational guide, not a medical device.
4. An optional load of **sample data**: about eight fictional cycles so you can explore. Sample entries are clearly marked, never overwrite your real entries, are excluded from backups, exports and clinician summaries, and can be removed at any time.

If you reset the app or delete all data, you are returned to onboarding.

---

## 4. Daily logging

Tapping **Full log** on Today (or any day on the calendar) opens the daily log. **Every field is optional and every field offers "Not sure"**, which leaves it empty rather than recording a guess. A saved value of "nothing logged" is different from "none".

Fields:

- **Bleeding:** none, spotting, light, medium, heavy.
- **Cramps / pain:** none, mild, moderate, severe.
- **Mood:** happy, calm, tired, irritable, anxious, low.
- **Energy:** low, medium, high.
- **Sleep:** hours, from 4 or fewer up to 9 or more.
- **Cervical mucus:** dry, sticky, creamy, watery, egg-white.
- **Libido:** low, typical, high.
- **Intercourse / insemination** and **contraception used**, with "Prefer not to say". These two fields can be hidden entirely in Privacy settings.
- **Symptoms:** tappable tags (cramps, bloating, headache, fatigue, breast tenderness, back pain, nausea, acne, cravings, insomnia, spotting) plus your own custom tags.
- **Basal body temperature (BBT):** in °C, validated to a plausible range.
- **LH (ovulation) test:** negative, positive or unclear, with optional **photo attachments**.
- **Medication / supplements:** free text for what you took.
- **Notes:** free text.

**Safety prompts inside the log:** choosing severe cramps shows a notice that severe or sudden pelvic pain, especially with fever, faintness or in pregnancy, can need urgent care. Choosing heavy bleeding shows a notice about soaking through protection every hour for several hours or feeling faint. These are fixed texts, not assessments.

**Correction history:** every time you change a day, the previous version is archived with a reason and timestamp, and can be viewed from that day. Clearing a day removes the entry but keeps its history. Nothing is silently lost.

### LH-test photos

You can attach a photo of a test strip (camera on phones, a file picker elsewhere). Before the first photo you see a consent dialog. Photos are:

- encrypted with AES-256-GCM using a separate key held in secure storage,
- stored under random file names,
- shown only to you, as thumbnails you can delete,
- never read, interpreted or analysed by the app,
- never included in backups (so they do not leave the device, and are lost with it).

### Basal temperature import

Settings include a **BBT CSV import** for temperatures exported from another app or thermometer. It detects the delimiter, a header row, the date and temperature columns, converts Fahrenheit readings, and asks whether dates are day/month or month/day when that is ambiguous. You see a preview with counts and skipped rows. Existing temperatures are kept unless you choose to replace them, and replacements go through the correction history.

---

## 5. Cycle estimates

The estimate engine (`cycle-est-1.0.0`) is explainable and conservative.

- It uses only your own logged period starts (and, where present, LH tests and temperature shifts).
- **Predictions are ranges, never single dates:** an earliest and latest likely start for the next period, an ovulation range, and a fertile-window range.
- Each estimate has a **confidence** level (none, low, moderate, higher) based on how many cycles you have logged and how much they vary.
- A positive **LH test** or a **temperature shift** refines the ovulation range; the screen states which source was used (calendar assumption, LH, or temperature).
- When there is not enough data, the app says so and lists what would make the estimate clearer, such as logging another period start.
- If a period is later than the expected range, the app only says cycles can run late. It never suggests pregnancy.
- **"Why am I seeing this?"** opens a sheet listing exactly what the estimate is based on and what is missing, with a reminder that it is an estimate and has not been clinically validated.
- Estimates are saved as versioned snapshots so past predictions can be compared with what happened.

### Phases

The current phase (menstrual, follicular, ovulatory, luteal, or unknown) is shown with plain-language explanations. In **discreet mode** values are hidden (see Privacy).

---

## 6. Cycle tab

- **Calendar:** each day shows bleeding and logged data; the estimated next period and fertile window are shown as ranges. Tapping a day opens its log.
- **History:** a list of past days and cycles with summaries.
- **Cycle-length bars:** a chart of your cycle lengths with the average and variation.
- **Fertility view:** a combined chart of BBT, LH results and mucus, with a **table alternative** for screen-reader and low-vision users. The chart shows how LH and temperature adjusted the ovulation estimate.
- **Insights hub:** see section 8.

---

## 7. Pregnancy and postpartum

### Pregnancy

- **Dating:** start from the first day of your last period, from an ultrasound (date and gestational age), or from a due date given by your clinician. Gestational age and an estimated due date (280 days from the last period) are calculated and always labelled as estimates that a scan may revise. The dating source is shown and can be edited.
- **Weekly context:** week-and-day gestational age, trimester, and a short plain-language note for each stage (for example, that early weeks are counted from before conception, or that movement is usually first noticed somewhere in the second trimester). Timing language is deliberately loose.
- **Pregnancy progress orb:** a rotatable 3D visual in which a sphere grows with gestational age. It is explicitly abstract: it does not depict a fetus and is not to scale.
- **Seek-urgent-care list:** severe abdominal pain, heavy bleeding, fainting, severe headache with vision changes, fever, or noticeably reduced baby movements in later pregnancy.
- **A pregnancy-test helper** for the not-yet-pregnant state, with careful wording: a late period or symptoms do not prove pregnancy; only a test and a clinician can confirm it.
- **Ending a pregnancy record:** supports recording a birth or other outcomes with neutral, non-judgemental language. After a birth you are offered the postpartum area.

### Clinic preparation

- **Appointments** with title, date and time, and notes.
- **Questions to ask**, saved as a list so they are ready at the visit.
- A link to Emergency guidance. Everything works offline.

### Postpartum

Optional notes and tracking after birth: recovery, mood, bleeding and the return of cycles, with no streaks and no pressure.

---

## 8. Insights

The Insights hub shows patterns in **your own logs**, with a standing note that associations are not causes and are not diagnoses.

- **Cycle Confidence Map:** shows the estimate as ranges on a timeline and explains what shaped each one.
- **Pattern Detective:** finds recurring associations (for example a symptom appearing in the days before a period) using a simple window-based frequency rule, kept on the device, with a reminder that chance patterns are possible.
- **Life Events:** record travel, illness, stress or other context so unusual cycles can be read in context.
- **Body Literacy Simulator:** scrub through a simplified cycle model to see how hormones and phases relate. It is educational and separate from your record.
- **What-if Learning Lab:** a sandbox for exploring how cycle and luteal-phase lengths change timing, kept entirely apart from your data.
- **Data Quality Coach:** a plain headline and list of what would make your data more useful (for example missing period starts or irregular logging).
- **Reproductive Health Passport:** see section 10.

---

## 9. Learn

- **12 lessons** on cycles, ovulation and fertile windows, contraception basics, pregnancy dating, when to seek care and related topics. Each lesson shows whether it has been clinician-reviewed; unreviewed lessons are labelled "Not yet clinician-reviewed".
- **Quizzes** with several question types (multiple choice, true/false, scenario, matching), per-lesson or all together, with progress saved on the device.
- **Myths** and a **glossary**.
- Lessons can be opened from MIRA's answers, which cite the lesson they came from.

---

## 10. MIRA, the companion

MIRA is a calm 3D orb character and guide. The name can be changed in settings and the companion can be hidden entirely.

### What MIRA does

- **Answers questions offline** from the app's curated lessons. It matches your question to a lesson, gives its opening explanation and cites the lesson, noting whether it has been clinically reviewed. It does not generate free text on its own, and if it does not know, it says so rather than guessing.
- **Handles red flags first.** Phrases suggesting an emergency (fainting, soaking through protection, severe or sudden pain, heavy bleeding, fever, thoughts of self-harm, and similar) get a fixed urgent response that points to local emergency services or the nearest health facility and to the in-app Emergency guidance. This check happens on the device before anything else, including before any online request.
- **Declines diagnosis.** Questions such as "do I have…", "am I pregnant", or "is this normal" get a clear statement that an app cannot diagnose or confirm pregnancy, and offer the "When to seek care" lesson.
- **Explains your chart.** "Explain my chart" builds a plain-language description from your local data only. Before anything is shown or read aloud, a **preview dialog** lists the exact data points used and the exact text.
- **Guided check-in:** a short, skippable, step-by-step daily check-in, with tap answers and a "skip" for each step. Skipped questions are left empty. A completion screen shows an animated checkmark.
- **Speech output:** optional on-device text-to-speech, off by default. While MIRA speaks, her mouth moves in shapes derived from the text (closed, wide, round, open, teeth) and re-synchronised with the speech engine's word-progress events where the platform provides them.
- **Speech input:** optional, with a consent dialog explaining that the device's speech service does the listening, that on-device recognition is requested, and that nothing you say is saved by the app, only the text you confirm.
- **Optional online AI:** off by default (see below).

### Online AI (opt-in)

For questions outside the curated lessons, you can enable an online assistant in **Profile → Online AI for MIRA**.

- You choose the service (Anthropic, or any OpenAI-compatible endpoint, including a model running on your own machine), the address, the model name and supply **your own API key**. The key is kept in the device's secure storage only.
- Nothing is sent automatically. A button appears under MIRA's answers; tapping it first shows a dialog with **exactly what will be sent** (your single question and the visible turns of the current chat), and where it will go.
- Your cycle logs, estimates, notes, photos and name are never included. There is no code path that attaches them.
- Emergency-sounding messages are handled locally and never sent.
- Addresses must be https (or http to localhost). Failures are reported in plain language.
- Replies are marked as generated by an online AI, not clinician-reviewed, possibly wrong, and not a diagnosis. A fixed safety prompt tells the assistant not to diagnose, give doses or interpret personal results.

---

## 11. Emergency guidance

An always-available, fully offline screen of red-flag information: situations in which to seek urgent local medical care and what to do. It is linked from Today, from the log's safety notices, from clinic preparation and from MIRA. It states clearly that the app cannot assess emergencies.

---

## 12. Reproductive Health Passport and exports

The **Passport** builds a summary you can bring to a clinician:

- choose the date range and which categories to include (cycles, symptoms, medications, BBT and LH, sexual activity, notes, questions),
- see a **preview** of exactly what will be exported,
- **redact individual days** you do not want to share,
- save it as a PDF or text.

Other exports:

- **Cycle history (CSV)** of your daily entries.
- **Report (PDF)** summarising cycles and symptoms.
- A **partner summary**: a short text message in which *you* tick which estimates to include (where you are in your cycle, a next-period range, an estimated fertile window), optionally add your own note and a name, then copy it or save it. It never includes symptoms, mood, notes, intimacy or temperatures, and the app sends nothing itself.
- **Feedback** you write yourself, copied or saved, never sent by the app.

Every export asks for confirmation and warns that anyone who receives the file can read it. Sample data is never exported.

---

## 13. Privacy and security

### Storage

- All data is stored on the device in a **SQLCipher-encrypted database** with a random 256-bit key held in the platform's secure store (Android Keystore, iOS and macOS Keychain, Windows credential storage, Linux secret service).
- The app **fails closed**: before the database is opened it checks that the encrypted SQLite library is actually loaded, and refuses to start rather than ever falling back to an unencrypted file.
- The database has versioned, append-only migrations.
- Photos use a separate key and encrypted files.

### Privacy controls

- **Discreet mode** hides cycle values on Today, Calendar and History. (It does not hide that the app is installed.)
- **Hide intercourse and contraception fields.**
- **App lock:** require fingerprint, face or device PIN/password at start and when returning from the background. While locked, the screen contents are not even built.
- **Block screenshots and hide the app preview** (Android).
- **Neutral notifications:** reminder text is generic ("Reminder"), marked secret on Android lock screens, and never contains health details. No streaks or guilt messaging.
- **Privacy dashboard:** counts of what is stored (entries, history versions, appointments, questions, lessons progress, saved estimates, encrypted photos) and when a backup was last made.
- **Delete everything:** erases every entry, setting, encrypted photo, saved credentials and any unfinished upload staged on the device. Copies you stored elsewhere are yours to delete.

### What can leave the device, and only when you trigger it

| Feature | What is sent | Where |
|---|---|---|
| Encrypted backup upload | An already-encrypted file | The destination you configured |
| Online AI question | One question you choose to send, shown first | The service you configured |
| Exports, passport, partner summary | Only if you save or copy and share it | Wherever you put it |
| Speech input / voice output | Handled by the device's speech services | Per your device vendor |

There are no analytics, crash reporters, ads or trackers.

---

## 14. Encrypted backup and restore

Backups are optional and off by default. Nothing is uploaded unless you press an upload button.

- **Encryption:** your data is encrypted **on your device** with a key derived from your passphrase (PBKDF2-HMAC-SHA256, 210,000 iterations) and AES-256-GCM. The host cannot read it. A passphrase of at least 10 characters is required, or you can generate a random **recovery key** to write down. **There is no key escrow: if you lose the passphrase, backups cannot be recovered by anyone.**
- **Destinations:** a folder on the device, **WebDAV** (Nextcloud, ownCloud, NAS), **S3-compatible storage** (AWS S3, Cloudflare R2, Backblaze B2, MinIO and others, signed with AWS Signature V4), or a **self-hosted server** using the small reference server shipped with the project. Credentials are stored in secure storage. Only https (or localhost) addresses are accepted.
- **Large uploads are resumable:** the encrypted backup is split into parts, each uploaded and recorded; if the connection drops, **Resume upload** continues from the next missing part using the same staged encrypted copy. A backup counts as existing only once its manifest, uploaded last, is in place.
- **Versioned with retention:** each upload becomes a numbered version; you choose how many of the newest to keep (1 to 20) and older ones, plus leftovers from interrupted uploads, are removed.
- **Verified restore:** every part's size and SHA-256 hash, and the whole file's hash, are checked before decryption, and decryption itself is authenticated, so damaged or tampered backups are rejected.
- **Browse versions** at a destination to restore or delete any of them. Older single-file backups are still recognised.
- **Conflict strategy on restore:** keep the newest version of each day, keep what is on this device, or prefer the backup. Replaced days are kept in the correction history, and restoring twice never duplicates data.
- Photos and sample data are not included in backups.

---

## 15. Reminders

Four optional reminders, each **off by default**: daily check-in, period heads-up, medication or supplement, and a learning nudge.

- Notification permission is requested only when you turn one on.
- You set the time for each, and **quiet hours** (default 22:00 to 07:00): a reminder falling inside them moves to the end of the quiet window.
- On Android, iOS and macOS the operating system schedules them, so they fire even when the app is closed. They follow your device's time zone and daylight-saving changes and are re-applied when the app starts or resumes.
- On Windows and Linux they are shown by an in-app timer while the app is running (it can be minimised). A reminder missed by more than an hour, for example because the computer slept, is skipped rather than shown late. The screen says this plainly.

---

## 16. Languages

English and Kiswahili. The language is chosen in Profile and the whole interface rebuilds immediately. Translations live in standard ARB files and are loaded at runtime. Where a string has no Kiswahili translation yet, English is shown. Kiswahili text is flagged in the app as needing native-speaker and clinical review.

---

## 17. Accessibility

- Respects reduce-motion and large-text settings; layouts tolerate 200% text.
- Semantic labels on custom visuals (logo, MIRA, 3D scenes), with rotation also available by arrow keys.
- Charts have table alternatives.
- Colour is never the only carrier of meaning, and theme colours meet AA contrast.
- Controls have large tap targets and neutral, non-judgemental wording throughout.

---

## 18. Design principles in practice

- **No guessing:** "Not sure" is always available and stored as empty.
- **Ranges, not promises:** estimates always show uncertainty and their reasoning.
- **No shame mechanics:** no streaks, scores or guilt messages.
- **Consent before anything sensitive:** photos, speech input, online AI and every export ask first and show what will happen.
- **You can always leave:** export your data, delete everything, and use the app fully offline.

---

## 19. Medical disclaimer

FEMITIENO provides tracking and education. Its outputs are estimates calculated from your own entries. It cannot diagnose conditions, confirm pregnancy, act as contraception or assess emergencies. If you are worried about your health, or you think you may have an emergency, contact a clinician or your local emergency services.
