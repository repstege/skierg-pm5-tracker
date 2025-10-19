# Step 2 — Multiplexed Characteristic Screen

Goal: Prototype a SkiErg screen that relies on the PM5 Multiplexed Info characteristic (`ce060080-43e5-11e4-916c-0800200c9a66`) so we can contrast the single-stream approach with the ErgometerJS-derived data.

## Background
- The Multiplexed Info stream is off by default. The app must send a control command via `TRANSMIT_TO_PM` to request which metrics should be included.
- Once enabled, the PM5 emits fixed-width packets at ~10 Hz containing essential workout metrics (elapsed time, distance, pace, power, stroke data, heart rate).
- This step adds a dedicated view that consumes only the multiplexed packets while keeping the baseline subscriptions intact for comparison.

## Implementation Tasks
1. **Control Command Helper**
   - Add a helper in `PM5BLEService` to write the “Enable Multiplexed Info” command as documented in the Concept2 spec (choose fields: elapsed time, distance, pace, power, calories, stroke rate, stroke count, heart rate).
   - Guard against duplicate writes by tracking whether the stream is already enabled for the current connection.

2. **Packet Subscription**
   - Subscribe to `PM5_CHARACTERISTICS.MULTIPLEXED_INFO`.
   - Parse the packet into a new `MultiplexedSnapshot` type (extend `src/types/pm5.ts`) that stores both raw bytes and friendly units.
   - Validate packet length and checksum; emit warnings if malformed frames are received.

3. **Screen Implementation**
   - Create `src/screens/MultiplexedView.tsx`.
   - Layout: mimic the main metrics grid (Time, Distance, Pace, Power, Calories, Stroke Rate) using only multiplexed data.
   - Display connection status (e.g., “Waiting for multiplex packets…”); flag stale data when no packet arrives for >500 ms.
   - Include a compact graph or sparkline to visualise one metric (optional stretch goal).

4. **Debug Panel**
   - Add an expandable panel showing the most recent raw packet in hex and a table of decoded fields.
   - Provide a button to copy/export the latest packet for fixture generation (optional).

5. **Lifecycle Management**
   - Store the subscription handle and clean it up on disconnect.
   - Ensure disabling the multiplex stream (if necessary) when tearing down the connection.

6. **Navigation**
   - Extend the view-switching mechanism added in Step 1 to include “Multiplexed View”.
   - Reuse existing connection state so switching views does not resubscribe unnecessarily.

## Acceptance Criteria
- After enabling the multiplex stream, the new screen displays accurate live metrics sourced solely from `MultiplexedSnapshot`.
- Debug information shows the raw packet and decoded fields.
- Disconnecting stops the stream, cleans up subscriptions, and resets the UI state.

## Testing Notes
- Capture at least one five-minute rowing session and ensure packet cadence remains near 10 Hz without gaps >200 ms.
- Cross-check pace and power against the PM5 console to verify accuracy within expected tolerances.
