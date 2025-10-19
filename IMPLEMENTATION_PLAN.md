# SkiErg Workout Tracker - Implementation Plan

A native mobile app for recording SkiErg workouts with TrainerRoad-style visualizations.

## Tech Stack
- **Framework**: React Native with TypeScript
- **BLE Library**: react-native-ble-plx
- **Database**: SQLite or Realm
- **Charts**: Victory Native or react-native-charts
- **Target**: iOS & Android

## PM5 Bluetooth LE Details

### Service UUIDs
- **Discovery Service**: `ce060000-43e5-11e4-916c-0800200c9a66`
- **Information Service**: `ce060010-43e5-11e4-916c-0800200c9a66`
- **Control Service**: `ce060020-43e5-11e4-916c-0800200c9a66`
- **Rowing Service**: `ce060030-43e5-11e4-916c-0800200c9a66` (main workout data)

### Resources
- Official PM5 Bluetooth Specification: http://www.concept2.com/files/pdf/us/monitors/PM5_BluetoothSmartInterfaceDefinition.pdf
- ErgometerJS Reference: https://github.com/tijmenvangulik/ErgometerJS

---

## Phase 1: Connection Proof-of-Concept

### Goals
Verify we can connect to the PM5 and receive real-time data

### Tasks
- [x] Research PM5 Bluetooth LE protocol and available libraries
- [x] Set up React Native project with TypeScript
- [x] Install and configure react-native-ble-plx
- [x] Implement PM5 device discovery (scan for Discovery Service UUID)
- [x] Connect to PM5 and read basic device information
- [x] Subscribe to Rowing Service characteristics for real-time data
- [x] Display raw data (power, pace, distance, stroke rate) on screen
- [x] Test connection stability and data accuracy

### Success Criteria
- [x] App can discover PM5 via Bluetooth
- [x] App can connect to PM5 reliably
- [x] Real-time workout metrics display correctly during rowing

### Status: ✅ COMPLETE
See [PHASE1_COMPLETE.md](PHASE1_COMPLETE.md) for detailed completion notes.

---

## Phase 2: Data Recording & Storage

### Goals
Capture and persist workout data for later analysis

### Tasks
- [ ] Design workout data model (sessions, strokes, time-series data)
- [ ] Implement SQLite/Realm database setup
- [ ] Parse PM5 BLE data packets into structured format
- [ ] Record workout sessions with timestamp
- [ ] Store time-series data (power, pace, stroke rate, distance over time)
- [ ] Implement workout start/stop/pause controls
- [ ] Add workout summary calculations (avg power, total distance, calories, etc.)
- [ ] Create workout history list view

### Success Criteria
- Workouts are saved automatically
- Historical workouts can be retrieved and viewed
- Data integrity maintained across app restarts

---

## Phase 3: TrainerRoad-Style Visualization

### Goals
Create real-time workout visualization similar to TrainerRoad

### Tasks
- [ ] Design UI mockups for workout screen
- [ ] Implement real-time power/pace line graph
- [ ] Add workout zones visualization (colors for intensity zones)
- [ ] Create metrics dashboard (current power, pace, distance, time, calories, stroke rate)
- [ ] Implement graph scrolling/zooming for live data
- [ ] Add visual feedback for workout intensity
- [ ] Style UI to match TrainerRoad aesthetic
- [ ] Optimize rendering performance for 60fps

### TrainerRoad-Inspired Features
- Large, prominent real-time graph
- Color-coded intensity zones
- Clean, minimalist metrics display
- Dark mode support
- Professional data visualization

### Success Criteria
- Smooth real-time graph updates during workout
- Clear, readable metrics at a glance
- Responsive UI that doesn't lag during data streaming

---

## Phase 4: Enhanced Features (Future)

### Workout Analysis
- [ ] Post-workout detailed analytics
- [ ] Personal records tracking
- [ ] Trends over time (weekly/monthly stats)
- [ ] Export workouts (CSV, TCX, FIT formats)

### Workout Builder
- [ ] Create structured interval workouts
- [ ] Pre-defined workout templates
- [ ] Custom workout editor
- [ ] Workout library/catalog

### Advanced Features
- [ ] Heart rate monitor integration (separate BLE device)
- [ ] Workout sharing/social features
- [ ] Cloud sync across devices
- [ ] Training calendar
- [ ] Performance predictions

---

## Development Notes

### PM5 Data Points Available
- Power (watts)
- Pace (time/500m)
- Distance (meters)
- Stroke rate (strokes/min)
- Calories
- Heart rate (if connected)
- Split times
- Force curve (if supported)

### Technical Considerations
- BLE permissions (location on Android, Bluetooth on iOS)
- Background mode for workout recording
- Battery optimization during BLE scanning
- Handle BLE disconnections gracefully
- Data buffering for smooth graph rendering
