# Step 1 — ErgometerJS Port Screen

Goal: Showcase a SkiErg live-data screen powered by a port of ErgometerJS’s Concept2 monitor logic so we can compare its derived metrics against the app’s in-house parsing.

## Background
- [ErgometerJS](https://github.com/tijmenvangulik/ErgometerJS) already implements rich decoding for the PM5, including workout states, stroke events, force curve samples, and summary data.
- Porting the relevant pieces (licensed under MIT) lets us stand up a comprehensive data model quickly and acts as a reference point for later phases.
- This step focuses on integrating the port while keeping the existing BLE plumbing unchanged.

## Implementation Tasks
1. **Source Audit & Attribution**
   - Review the ErgometerJS repository (focus on `ergometer-monitor.ts`, `ergometer/pm5.ts`, and associated models).
   - Note any utilities (EventEmitter, Buffer helpers) needed for the port.
   - Record the commit hash and retain MIT license headers in the copied files.

2. **Porting Layer**
   - Create `src/services/ergometerPort/pm5Bridge.ts`.
   - Copy/adapt the parser/state-machine code to TypeScript suitable for React Native (avoid Node-specific API usage).
   - Replace the original event emitter with a lightweight observer interface (callbacks or RxJS-style subject).
   - Export a `createErgometerPort()` factory that accepts characteristic packets (`base64` strings) and emits typed events or snapshots.

3. **Adapter Into BLE Service**
   - Update `PM5BLEService` to feed the Ergometer port with raw packets from the General Status, Additional Status, Additional Status 2, Stroke Data, and Multiplexed (if required) characteristics.
   - Ensure the adapter is initialised on connect and torn down on disconnect; reuse existing `Subscription` handles.
   - Emit a consolidated `ErgometerSnapshot` (define in `src/types/pm5.ts`) containing at least: elapsed time, distance, pace, power, stroke rate, stroke count, drag factor, workout state, stroke timings, force curve array.

4. **Screen Implementation**
   - Add `src/screens/ErgometerPortView.tsx`.
   - Layout ideas:
     - Top row: Time, Distance, Pace, Power (sourced from ErgometerJS snapshot).
     - Middle: Force curve mini-chart (SVG polyline using `react-native-svg` or a simple canvas fallback). Aim for proof-of-concept accuracy rather than perfection.
     - Bottom: Event log list (last 5 ErgometerJS events such as `strokeStart`, `strokeEnd`, `workoutStateChanged`).
     - Include a label “Powered by ErgometerJS port” for clarity.

5. **Navigation Toggle**
   - Introduce a way in `App.tsx` to switch between the baseline view and this new Ergometer screen (e.g., segmented control or tab buttons).
   - Ensure switching views does not reinstantiate the port unnecessarily; memoise the adapter instance.

6. **Debugging Aids**
   - Surface a collapsible debug panel showing the raw packets fed into the port and any warnings from the state machine.
   - Log mismatches between ErgometerJS output and the PM5 console for manual validation.

## Acceptance Criteria
- After connecting, users can switch to “ErgometerJS View” and see live metrics, force curve preview, and event log sourced from the port.
- Parser runs without runtime errors across a five-minute rowing session (including rest phases).
- Disconnecting clears the view and releases all listeners.

## Testing Notes
- Add Jest tests comparing sample packets against ErgometerJS’s original implementation to ensure parity.
- Capture at least two row sessions (steady and interval) to verify event sequencing and force curve rendering.
