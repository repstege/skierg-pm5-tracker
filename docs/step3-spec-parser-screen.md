# Step 3 — Spec-Driven Characteristic Screen

Goal: Build a screen that highlights metrics decoded strictly per the Concept2 BLE specification from the General Status (0x31), Additional Status (0x32), Additional Status 2 (0x33), and Stroke Data (0x35) characteristics, providing a baseline for accuracy comparisons against the ErgometerJS port and Multiplexed stream.

## Background
- The official Concept2 documentation defines byte-by-byte layouts and scaling factors for each characteristic.
- Implementing our own spec-compliant parser ensures we understand the protocol, can validate ErgometerJS parity, and maintain control over future extensions.
- This view will leverage the existing characteristic subscriptions but will emphasise where each metric originates.

## Implementation Tasks
1. **Parser Extraction**
   - Move parsing logic from `PM5BLEService` into a pure module `src/services/pm5Parser.ts`.
   - Implement functions `parseGeneralStatus`, `parseAdditionalStatus`, `parseAdditionalStatus2`, `parseStrokeData` returning typed frames (`GeneralStatusFrame`, etc.) declared in `src/types/pm5.ts`.
   - Apply correct unit conversions (centiseconds → seconds, decimeters → meters, 0.1 N → newtons) and preserve raw bytes for debugging.

2. **Composite Metrics Builder**
   - Add a `buildSpecMetrics` helper that combines the frames into a single `SpecDecodedMetrics` structure (time, distance, pace, power, calories, stroke rate, heart rate, workout state, interval info, drag factor, stroke timings).
   - Handle partial updates gracefully when packets arrive at different cadences.

3. **Unit Tests & Fixtures**
   - Capture base64 packets from real sessions and store them under `__tests__/fixtures/pm5/`.
   - Write Jest tests covering nominal rowing, rest intervals, countdown, and workout termination.
   - Include assertions for interval metadata, drag factor, and stroke timing to guard against regressions.

4. **Service Integration**
   - Update `PM5BLEService` to use the parser module, emit the composite metrics, and share them with the UI via callbacks/observers.
   - Track subscription handles and ensure clean teardown on disconnect (aligning with previous steps).

5. **Screen Implementation**
   - Create `src/screens/SpecParserView.tsx`.
   - Layout suggestions:
     - Header cards: Workout State, Interval Type, Drag Factor, Stroke Rate.
     - Metric grid: Time, Distance, Pace, Power, Calories, Heart Rate.
     - Tabs or collapsible sections for Stroke Details (drive/recovery times, forces) and Interval Summary (split averages, interval count, remaining rest/work time).
   - Display small tags (e.g., “from 0x31”, “from 0x32”) next to values to reinforce the data source.

6. **Navigation**
   - Extend the screen switcher to include “Spec Parser View” as the third option.
   - Ensure switching views does not spawn duplicate subscriptions; reuse the shared metrics stream.

7. **Debugging Support**
   - Provide a debug drawer showing the latest packets for each characteristic plus parsed fields for manual verification.

## Acceptance Criteria
- Screen updates in real time using only the spec-parsed characteristics.
- Metrics align with the PM5 monitor display within the tolerance specified in the documentation.
- Jest tests for the parser module pass with meaningful fixture coverage.
- Disconnecting resets the view and removes listeners.

## Testing Notes
- During manual sessions, note any discrepancies between spec-derived metrics and ErgometerJS output to inform reconciliation work.
- Capture datasets for diverse workout modes (Just Row, Fixed Distance, Variable Intervals) to broaden fixture coverage.
