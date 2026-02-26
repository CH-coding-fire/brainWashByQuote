You are a senior mobile engineer. Generate a complete, runnable mobile app in ONE pass.

## Tech stack (fixed)
- Framework: React Native with Expo (TypeScript), Expo go SDK 54, also install expo-asset
- State:
  - React Query for async data actions (load/save/export)
  - Zustand for local UI state (running/stopped, current playlist selection, search filters)
- Forms: react-hook-form + zod
- Audio/TTS/Recording:
  - **expo-av** for voice recording (uses `Audio.Recording.createAsync` - non-hook API needed for service layer)
  - **expo-audio** for audio playback (uses `createAudioPlayer` for recorded quotes)
  - **expo-speech** for TTS with multi-language support
  - Migration note: expo-audio's recording API requires React hooks (`useAudioRecorder`), so we use expo-av for recording in the service layer while using expo-audio for playback
  - **Cantonese TTS**: Use language code `yue-HK` instead of `zh-HK` for proper Cantonese pronunciation (not Mandarin). Note: Requires Cantonese voice data installed on device.
  - **expo-document-picker** for uploading audio files from device storage
- Storage:
  - Quote metadata + playlists + tags in AsyncStorage (single JSON store with versioning)
  - Voice recordings saved in expo-file-system documentDirectory
- Export:
  - expo-file-system + expo-sharing
  - export creates a ZIP (or a folder share) containing:
    - data.json (quotes, tags, playlists, settings)
    - recordings/ (all augitdio files)
- Styling: StyleSheet only (consistent spacing scale)
- No additional libraries unless essential; if you add one, explain why in 1 sentence.
-**Library preferences:**
- Use battle-tested, well-maintained community libraries for complex UI components 
  (sliders, date pickers, modals, gestures, animations)
- Do NOT implement custom PanResponder/gesture handling - use react-native-gesture-handler 
  or @react-native-community packages instead
- Prefer native components over JS-based implementations for performance-critical UI
- List the libraries you plan to use BEFORE implementing, so I can approve/reject


### App purpose
Build: "Brainwashing by quotes"
Users: Average daily users
Primary job-to-be-done: The phone should play sound or recording of quotes randomly, that the user input previously, to remind the user about the quote. The app is for improving mental health

### Additional Features Implemented (Feb 2026)
The following features were added after initial implementation:
1. **Quote Display Duration**: Configurable timeout for how long quotes stay visible on home screen (default: 30s)
2. **Quote Display Countdown**: Visual timer showing remaining seconds with animated progress bar (hidden in normal mode, visible in debug mode)
3. **Next Quote Countdown**: "Next in Xs" indicator showing when next quote will play
4. **Read Source Aloud**: Toggle setting to read the source name after each quote plays
5. **About Section**: Descriptive card on home screen explaining app purpose and use cases
6. **Cantonese TTS Support**: Use `yue-HK` language code for authentic Cantonese pronunciation
7. **Save Playlist modal indicator**: Shows "Update [name]" (amber) or "Create new playlist" (green) so users know if they're updating an existing playlist or creating a new one
8. **Playlist name prominence**: Large bold name with amber pencil icon when unsaved changes exist
9. **Playlist action labels**: "Load", "Save List" / "List Saved" — clear wording to avoid confusion with playback save
10. **Source delete UX**: No separate edit mode — delete buttons visible directly when source accordion is expanded
11. **Playback engine**: Plays first quote immediately on start, then at configured frequency intervals; weighted random selection based on probability balance setting; persists playback state across app restarts
12. **18 TTS languages supported**: English (US/UK/AU), Spanish, French, German, Italian, Portuguese (BR), Japanese, Korean, Chinese (Simplified/Traditional), Cantonese (HK), Hindi, Arabic, Russian, Dutch, Swedish, Polish
13. **Debug Mode**: Toggle in Settings to show/hide technical indicators like quote countdown timer (29s badge) and progress bar on home screen (Feb 10, 2026)
14. **Enhanced "Next in Xs" indicator**: Positioned horizontally next to the Total Time display to save vertical space. Features prominent styling with icon, semibold font, background color, and subtle shadow for visibility (Feb 10, 2026)
15. **Removed redundant status badge**: Eliminated the "Running/Stopped" status badge from home screen as it was redundant with the next quote countdown, stop button, and visible quote already indicating playback state. Creates a cleaner, more minimal UI (Feb 10, 2026)
16. **Animated speaker icon**: The speaker/volume icon pulses (scales up/down) **only while audio is actively playing** (not just while the quote is visible). Tracks actual audio playback state via `isAudioPlaying` in Zustand store, updated by the playback engine. This gives users precise visual feedback to confirm their phone should be producing sound, helping troubleshoot audio issues (Feb 10, 2026)
17. **Edit Quote**: Users can edit existing quotes from the library by tapping the pencil icon on any quote card. Opens a modal screen (`app/edit-quote.tsx`) similar to the Add Quote screen, pre-filled with the quote's current source, content, audio type, language, and tags. Supports changing all fields and saving via `useUpdateQuote`. No multi-quote features in edit mode. (Feb 10, 2026)
18. **Duplicate Quote Detection**: When adding quotes, the system detects if a quote with the same content (case-insensitive, trimmed) already exists under the same source. If duplicates are found, shows an Alert with: (1) "Cancel" to abort, (2) "Omit N Duplicate(s)" to save only non-duplicates (if any exist), (3) "Keep All" to save everything including duplicates. Alert displays snippets of duplicate quotes (truncated to 60 chars). (Feb 10, 2026)
19. **Session-Based Time Tracking**: Changed cumulative time behavior to track only the current play session. Timer resets to 0:00 when playback is stopped, and starts fresh from 0:00 on each play. Removed persistence across app restarts. This makes the timer show "time running in this session" rather than accumulated time across multiple sessions. (Feb 10, 2026)
20. **Full UI Internationalization (i18n)**: All UI strings are translatable via a custom lightweight i18n system. A `useTranslation` hook provides a `t(key, params?)` function that looks up strings from `i18n/translations/{lang}.ts` files with `{{param}}` interpolation and English fallback. 16 translation files cover all 18 supported language codes (en-US/en-GB share `en.ts`, es-ES/es-MX share `es.ts`). Languages: English, Simplified Chinese, Traditional Chinese, Cantonese, Japanese, Korean, Spanish, French, German, Italian, Portuguese (BR), Russian, Arabic, Hindi, Thai, Vietnamese. Language selector in Settings screen changes the app display language stored as `settings.language`. (Feb 10, 2026)
21. **Default Starter Quotes Library**: First-time users now start with a comprehensive library of ~510 inspirational quotes from 17 historical figures (Friedrich Nietzsche, Albert Einstein, Marcus Aurelius, Steve Jobs, Vincent Van Gogh, Winston Churchill, Thomas Edison, Charles Darwin, Jesus Christ, Gautama Buddha, Muhammad, William Shakespeare, Ludwig van Beethoven, Leonardo da Vinci, Socrates, Plato, Aristotle). Quotes are automatically loaded from `types/defaultQuotes.ts` into `DEFAULT_APP_DATA` when no saved data exists. All quotes use TTS (en-US), are fully editable/deletable like user-added quotes, and come pre-tagged with 11 thematic categories (philosophy, motivation, science, art, leadership, wisdom, spirituality, innovation, creativity, history, religion). This gives users immediate content to experience the app without needing to add quotes first. (Feb 10, 2026)

22. **Import Data**: Users can import previously exported ZIP files to merge quotes, tags, playlists, and recordings into their existing library. The import function is located in Settings alongside the existing Export section. Merge logic: quotes are deduplicated by source+content (case-insensitive), tags by name, playlists by name. All imported items receive fresh IDs to avoid collisions. Tag IDs are remapped so imported quotes reference the correct local tags. Recording files from the ZIP are copied to the app's recordings directory with new filenames. User settings are never overwritten. After import, an alert shows a summary of items added and duplicates skipped. Implemented in `services/exportService.ts` as `importData()`. (Feb 10, 2026)

23. **Guided "select quotes first" tooltip**: When the user taps the Play screen Play button with no quotes selected in the current playlist, the app now shows a speech-bubble tooltip pointing to the **Playlist** tab instead of auto-navigating. The tooltip fades out after 10 seconds and dismisses immediately if the user taps the Playlist tab. Implemented via `showLibraryTooltip` in `store/useAppStore.ts`, triggered in `app/(tabs)/index.tsx`, and rendered/animated + dismissed-on-tab-press in `app/(tabs)/_layout.tsx` using the i18n key `home.tapPlaylistHint`. (Feb 12, 2026)

24. **Tutorial Videos section (Play screen)**: Added a "Tutorial Videos" card under "What is Brainwashed By Quote?" with two tappable rows: **For First-Time Users** and **For Advanced Users**. Tapping a row opens a YouTube tutorial using `Linking.openURL(...)`. Implemented in `app/(tabs)/index.tsx` using i18n keys `home.tutorialTitle`, `home.tutorialBeginnerTitle/Desc`, `home.tutorialAdvancedTitle/Desc`. (Feb 12, 2026)

25. **Appearance / Theme modes (fully implemented)**: Settings now supports switching between color themes: `mentalHealth`, `pink`, `rainbow`, `rainbowSteroids` (psychedelic cycling), and `dark`. Selection updates the UI immediately via Zustand `colorMode` (`store/useAppStore.ts`) and persists to Settings via `settings.colorMode` (`app/(tabs)/settings.tsx`). The active palette is provided by `hooks/useColors.ts` (static palettes for most modes + animated hue-cycling palette for `rainbowSteroids`). (Feb 12, 2026)

26. **Deep-link-like Settings navigation (scroll-to + blink highlight)**: When the user taps "Edit" from the Play screen’s Frequency or Randomness summary row, the app stores a `settingsScrollTarget` (e.g. `frequency` / `randomness`) in Zustand (`store/useAppStore.ts`), navigates to Settings, auto-scrolls to that section, and briefly "blinks" it using an `Animated` opacity loop. Triggered in `app/(tabs)/index.tsx`, implemented in `app/(tabs)/settings.tsx`. (Feb 12, 2026)

27. **Add Quote → "Add to Playlist" option**: The Add Quote screen includes an "Add to Playlist" checkbox. When enabled, newly saved quote(s) are automatically added to the current playlist via `addQuoteToPlaylist` in Zustand (`store/useAppStore.ts`). Implemented in `app/(tabs)/add-quote.tsx`. (Feb 12, 2026)

### Core requirements (must match exactly)
1) Screens (exact list)
- Screen A: Homescreen, show the state of the app, that might be "running", "stopped", and the cumulative time ran, with a button that can list what quote is played. There also should be a test button to test if the sound is switch on on the mobile, probably by playing a sound. It should also so the randomness adjustment that is set in setting screen.

**Home screen layout (compact design):**
- Status card: Prominent centered play/stop button (100px) with descriptive CTA label ("Start playing the playlist!" / "Tap to stop playback" / "Select quotes in Library to start"). Total time and "Next in Xs" countdown only appear when playing (centered above the button). Playlist count ("In Playlist: N quotes") and "View Playlist" link shown below the CTA. No separate playlist info card — total quotes count moved to library page only.
- **Next quote countdown**: Shows "Next in Xs" indicator horizontally next to the time display (helps users know when next quote will play while saving vertical space)
- **Note**: Removed redundant "Running/Stopped" status badge as the next quote countdown, stop button, and visible quote already indicate playback state (Feb 10, 2026)
- Current quote shown below with full text (no line limit) when playing
  - **Animated speaker icon**: Pulses **only while audio is actively playing** (not just while quote is visible). Stops pulsing after audio finishes but quote remains visible. Helps users confirm sound should be coming out.
  - **Quote countdown**: Shows remaining seconds before quote disappears (e.g., "25s") with animated progress bar (visible only in debug mode)
  - Quote auto-hides after configurable duration (default 30s, adjustable in settings)
- Quote Frequency setting moved from Settings to Home (important for user visibility)
  - **Save confirmation**: When user edits the number, a teal "Done" button appears to confirm and dismiss keyboard. Once saved, a green "Saved" badge with checkmark shows. This prevents confusion about whether the value was applied.
- **Playlist info**: "In Playlist" count and "View Playlist" link integrated into the status card below the play button (no separate card)
- **Playlist viewer modal**: Full-screen overlay listing all quotes in current playlist; highlights the currently playing quote with index, content (2-line preview), and source; empty state offers "Go to Library" action
- **Quick actions row**: Two side-by-side cards — Randomness ("Adjust →" link) and Audio Test ("Play Test →" button) for quick access
- **About section**: Description of app purpose with three feature highlights (Daily Inspiration, Study & Memorization, Personal Affirmations) 


- Screen B: There will be a search bar. It search quotes by keywords or their tags. When user don't input anything, it will just show the all quotes. 

When user search, it always appear with a list of sources of quote that comply to the critieria of search term. The sequence should be by alphabet orders. And the selected all or partially selected source should always rank higher than the non-selected ones. When selected, it means it is in the playlist. Also, there should be a trash bin that users can edit, delete quotes or the whole source. 

**Source accordion header design:** Each source card has a header bar with:
- Left: Expand/collapse arrow + source name + quote counts (e.g., "7/7 quotes · 4 selected")
- Right: **"All" button** (selects all quotes from source) + **"Clear" button** (deselects all) + checkbox indicator
- "All" and "Clear" buttons are always visible on the header WITHOUT needing to expand
- "Clear" button is greyed out when no quotes are selected from that source
- Expanding shows individual quotes + "Delete Source" button
- No separate edit mode or trash bin icon — delete actions are visible directly when the accordion is expanded

**Playlist name & unsaved indicator:**
- Playlist name displayed prominently (large, bold text)
- When changes are unsaved: amber pencil (edit) icon shown next to the playlist name
- Selected quote count shown as smaller subtitle below the name

**Playlist action button labels:**
- "Load" button: loads a saved playlist (ghost variant, disabled if no playlists exist)
- "Save List" button: saves current selection as a playlist (enabled when unsaved changes exist)
- "List Saved" button: shown when playlist is already saved and unchanged (disabled state)

**Save Playlist modal — Update vs Create indicator:**
- When playlist name matches currently loaded playlist: amber banner with sync icon says **'Update "[name]"'**, save button says **"Update"**
- When playlist name is different from current: green banner with add icon says **"Create new playlist"**, save button says **"Save New"**
- Name comparison is case-insensitive
- This prevents accidental overwrites and makes user intent clear

There are various way that user can search
- random keywords, it will show the source or the content of the quote that match the keyword. If keyword partially matches the source of the quote, allow them to click it to add as a tag
- They can search by tags, when they enter search terms, tags would appear, and if they wanna add it as criteria, they need to click on it. 

Below the search bar, should be a space that show what keywords are searched, or tags are selected, and the user can delete it.

When the result comes, for example, I search the tag "education", then it might show quotes from esintein, but not quotess, e.g. only 2 of his 18 quotes is about eduucation, then it will show 2/18 on the result, then when user expand, they will only see the two quotes.

**Quote count display rule:**
- No search active: `"19 quotes"` — simple count
- Search active: `"12/19 matched"` — shows how many matched the search filter out of total
- Selected quotes always appended: `" · 4 selected"`

I think in the search bar, there should be toggle that allow user to adjust if e.g. I search "muscle", "intestine", one mode is, it is OR logic, another is AND logic. 

**Search filter logic rules:**
- OR mode: Quote must match **at least one** active filter criterion (keyword OR tag). Empty filter types are ignored, not treated as "match all".
- AND mode: Quote must match **all** active filter criteria. Empty filter types are ignored.
- If no filters are active, show all quotes.
- Example: If user selects tag "learning" with no keywords, only quotes with "learning" tag should appear in both OR and AND mode.

The user should also be able to save the playlist, they must add a name or overwrite the existing saved playlist. , then it will be in the stoage of mobile. If it is saved, then there should be a button disabled showing saved, if it is not saved (like he adds new quotes again, it would say something like unsave whatever, then the button is enabled again.)

There should also be a button that indicate like load playlist or whatever, 

- Screen C: Setting
The first row should be about the frequency of reading quotes, like it can be 10 seconds per quote (this is for my to test), then it can be minutes, the user can just enter manually and from a toggle bar that should have mintues and hours. 

**Quote Display Duration:** How long the current quote remains visible on the home screen after playing (default: 30 seconds, minimum: 5 seconds). Shows countdown timer and progress bar.

**Audio Options:** 
- **Read Source Aloud**: Toggle to enable/disable reading the source name immediately after the quote finishes playing. Uses the same TTS language as the quote.

This is the hard part, like how to adjust the probability? 
The user should be able to toggle between two extreme.
- Extreme A is that. Every source has the same probability. The drawback is, if person A has 10 quotes, person B has 1 quotes, Then 50% will play person A's quote, 50% will play person B's quote, so since person B has only 1 quote, then it would be played many times.
- Extreme B is that. Every quotes has same probability of playing. The draw back is, the source that has the most quotes, is going to dominate. 

So da thing is, I don't know how to mathetically toggle between two extreme, show me how. The default should be the extreme A.

There should be a button for dark mode, but just make the button first without the functionality.

There should a button that helps to export a file that contain the all the data, that includes quotes, recordings, and playlists 

**Export section UI:** Shows stats row (Quotes count, Playlists count, Estimated Size), then an "Export All Data" button with download icon. Note below explains the exported ZIP contains `data.json` and a `recordings/` folder.

**About section in Settings:** Displays app version (1.0.0), data version, and a short description ("Train your mind with inspiring quotes. Designed for mental wellness.")

Screen D: the quote add options. The button to open this screen should be something like a + button in the bottom of the mobile screen. When user press it, it brings user to a screen. They can enter the source and the quote by typing. Then there are three ways to provide audio: (1) Text-to-speech with auto-detected or user-selected language, (2) Record voice directly in the app, or (3) Upload an audio file from the device. The user should be allowed to choose between TTS and recording/upload. Then user can add tags, it can be 0 tags or unlimited tags. Then they click saved

**Audio file upload:** When recording mode is selected:
- Users can tap "Upload Audio File" button (dashed border, file-upload icon) to pick an audio file from their device
- Uses `expo-document-picker` with `audio/*` type filter
- Uploaded file shown in a green card with filename, play button, and delete button
- An "or record" divider separates upload from the recording controls
- Upload and recording are mutually exclusive — uploading clears any recording, and the recording controls are hidden while a file is uploaded
- Uploaded files are copied to the app's recordings directory with their original file extension preserved

**Source input autocomplete:** The source field works as both an input and a dropdown:
- When user types, show filtered suggestions that match the input
- A dropdown button allows browsing all existing sources without typing
- This helps users select existing sources conveniently and prevents typos to ensure consistency.

**Quote paste button:** The quote content field has a "Paste" button that allows users to quickly paste text from their clipboard. This supports the common user flow of copying a quote from elsewhere and pasting it into the app.

**Time delay markers for quizzing:** Users can insert pause markers for self-quizzing:
- Three buttons next to Paste: "3s", "5s" and "15s"
- Clicking inserts `{{3s}}`, `{{5s}}`, or `{{15s}}` at the end of the current text
- Format: `{{Xs}}` where X is seconds - e.g., "What's the capital of France? {{5s}} Paris!"
- TTS implementation: The `speakText` function in `audioService.ts` parses these markers, splits text into segments, and inserts delays between them. Supports any number of seconds (e.g., `{{3s}}`, `{{10s}}`, `{{30s}}`)

**Multi-quote input:** Users can add multiple quotes at once:
- After entering a quote, click "Lock & add another quote" to lock it and add more
- Locked quotes are displayed above the input and can be deleted
- Use "//" as separator to enter multiple quotes in one input (e.g., "Quote 1//Quote 2//Quote 3")
- When multiple quotes exist (locked or "//" separated), recording is disabled - only TTS works
- Tags and source apply to all quotes
- If user doesn't lock, the system still splits by "//" when saving

Screen E:
  -Purpose: it only shows for the first time user, for them to config settings and learn about the app.
  -Controls:
    - First step, have user to select the language
    - Second step, have user to select the color theme
    - Third step, show the user a brief description of the APP, what should descibe like users are morons. Each step should shown visually, like where is the button
      - This app intend to play quotes, with a set frequency
      - User can create quote > then in the playlist, add the quote into the playlist
      - Then click play
    - Fourth step, show the tutorial video, or let user to skip it. 
  
      
    

2. 
Regarding to when the playlist is playing

Minimum: plays while app is foreground + screen on

Better: continues in background (best-effort)

Max: continues even after app is killed (needs native/service; not realistic in pure Expo managed)


2) Navigation flows
- Entry screen: Screen A (Home)
- Tab navigation: 3 tabs — Home, Library, Settings (using MaterialIcons: home, library-books, settings)
- **Floating Action Button (FAB)**: A "+" button positioned above the tab bar for adding quotes; navigates to the Add Quote screen (separate full-screen route, not a tab)
- Safe area handling: 24px minimum bottom padding on Android to avoid gesture area overlap
- Tab bar hides when keyboard is open
- Deep link handling: no

3) Data model (TypeScript types)
- When user create the quote, they must enter:
  - The people or the source of that quote, such as Albert Etinsten

  What they optionally enter is tags:
  - Tags, they can create new tags or use the old tags they have input previously.
  - There can be unlimited number of tags for each quotes. 

4) State & logic
- Loading/empty/error states for every screen.
- Optimistic update for: [which action] OR “none”.
- Offline behavior: [none / cache only / queue actions].

5) Debugging & Error Handling
**Critical: This app MUST be easily debuggable**

**Console Logging:**
- Log all key operations: quote added, playlist saved, audio played, settings changed
- Include relevant data in logs: IDs, timestamps, values (e.g., `console.log('Quote added:', newQuote.id, newQuote.audioType)`)
- Log errors with full context: operation name, input values, error details

**Error States:**
- Show detailed error messages in UI (not just "Something went wrong")
- Include error type, location, and timestamp
- For debugging builds, show full error stack traces
- Example: "Error saving quote: Quote content cannot be empty (addQuote.tsx:234)"

**Data Flow Traceability:**
- All async operations should log start and completion
- Log state changes in Zustand store (e.g., playlist updates, playback state)
- Log React Query cache invalidations
- Include operation IDs or timestamps to trace related events

**Error Boundaries:**
- Wrap each screen in error boundary that shows error details
- Log component stack traces on crashes
- Provide "Copy Error" button to share error details

**Development Helpers:**
- Add debug panel toggle in Settings (hidden by default)
- Debug panel shows: current state, recent logs, storage contents
- Include "Clear All Data" button for testing fresh installs
- Show React Query devtools info when available

**Audio Debugging:**
- Log TTS operations: language, text length, playback status
- Log recording operations: start time, duration, file path, file size
- Log permission requests and results
- Show audio state in UI during development (is playing, current position)

**Storage Debugging:**
- Log all AsyncStorage operations (read/write/delete)
- Log file system operations (recording save/load/delete)
- Include data size in logs for performance tracking
- Validate JSON structure on load and log if corrupted

6) UI/UX rules
- Mobile-first, thumb-friendly
- Consistent spacing scale: xs(4), sm(8), md(12), lg(16), xl(24), xxl(32), xxxl(48)
- Reusable components:
  - **Button**: variants (primary, secondary, outline, ghost, danger), sizes (sm, md, lg), icon support, loading/disabled states
  - **Input**: labeled text input with placeholder, error state
  - **Card**: surface-colored container with padding and border radius
  - **ScreenContainer**: safe-area wrapper for each screen
  - **SourceAccordion**: collapsible source group with header actions (All/Clear/checkbox)
  - **QuoteCard**: selectable quote display with tags, audio type icon, playing indicator
  - **Slider**: wraps @react-native-community/slider with left/right labels
- Accessibility: labels for inputs/buttons
- **Theme colors**: Primary teal (#4A9B9B), secondary sage (#8BA888), off-white background with green tint (#F7FAF9), dark green-gray text (#2D3B36) — low saturation, cool hues for mental health feel
- This is a mental health app, the styling should make the feel peaceful, according to below.
Feeling What Color Strategy Does
Safety  Low-saturation, cool hues reduce visual threat
Trust Blue-green spectrum signals reliability
Warmth  Soft warm neutrals prevent “cold hospital” vibe
Polish  Controlled contrast + muted tones = premium feel.
I think Soft Blue-Green (Teal / Sage) → BEST OVERALL

Don't invade the smartphone's native UI, such as top bar and low bar NOT render content under:
Status bar (top system bar)
Navigation bar / gesture area (bottom)

## Known Bug Patterns (MUST avoid)

### Zod schema vs locked multi-quote save bug
When using `react-hook-form` + `zod` with a multi-step input (e.g. locked quotes in Add Quote), **do NOT put `.min(1)` on form fields that get cleared as part of normal workflow**. In the Add Quote screen, users lock quotes which clears the `content` field to `""`. If the Zod schema requires `content` to be non-empty, `handleSubmit` silently fails validation and the save button does nothing — no error shown, no `onSubmit` called. The fix: let the schema accept empty strings and handle "at least one quote" validation inside `onSubmit` manually. This applies to any form where a field may be legitimately empty at submit time while the actual data lives elsewhere (e.g. in component state like `lockedQuotes`).

## Constraints
- MUST use AsyncStorage (not SQLite or Realm)
- MUST support offline-first (no API calls)
- MUST NOT use custom gesture handlers (use react-native-gesture-handler)
- MUST show loading/empty/error states on every screen
- MUST log all key operations for debugging (see section 5)
- MUST show detailed error messages in UI (not generic "Error occurred")

## Acceptance Criteria
- [ ] Can add quote via TTS or recording
- [ ] Can search by keywords with AND/OR logic
- [ ] Playback continues when app backgrounded
- [ ] Export creates valid ZIP with recordings
- [ ] All screens have loading/error states
- [ ] All key operations logged to console with context
- [ ] Error messages show details (type, location, values)
- [ ] Async operations traceable via logs

### Deliverable
Return:
1) A short “How to run” section (commands).
2) The complete code for every file.
