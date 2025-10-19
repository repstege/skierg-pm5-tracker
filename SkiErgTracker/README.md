# SkiErg PM5 Tracker

A React Native app for connecting to Concept2 SkiErg PM5 monitors via Bluetooth LE and tracking workout data in real-time.

## Features (Phase 1 - POC)

- ✅ Scan for PM5 devices via Bluetooth LE
- ✅ Connect to PM5 monitor
- ✅ Read device information (model, serial, firmware)
- ✅ Display real-time workout metrics:
  - Time
  - Distance
  - Pace (per 500m)
  - Power (watts)
  - Calories
  - Stroke rate

## Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Xcode (for iOS development)
- Android Studio (for Android development)
- A Concept2 SkiErg with PM5 monitor

## Installation

1. Navigate to the project:
```bash
cd SkiErgTracker
```

2. Install dependencies:
```bash
npm install
```

3. Install iOS pods (iOS only):
```bash
cd ios && bundle install && bundle exec pod install && cd ..
```

## Running the App

### iOS
```bash
npm run ios
```

### Android
```bash
npm run android
```

## Usage

1. Turn on your SkiErg and ensure Bluetooth is enabled on your phone
2. Open the app and tap "Scan for PM5"
3. Select your PM5 device from the list
4. Once connected, start rowing to see live data!

## Project Structure

```
SkiErgTracker/
├── src/
│   ├── constants/
│   │   └── pm5.ts           # PM5 BLE UUIDs and constants
│   ├── services/
│   │   └── PM5BLEService.ts # BLE connection service
│   └── types/
│       └── pm5.ts           # TypeScript type definitions
├── App.tsx                   # Main app component
└── IMPLEMENTATION_PLAN.md    # Full implementation roadmap
```

## Bluetooth Permissions

### iOS
The app requests Bluetooth permissions automatically. Ensure location services are enabled.

### Android
- Android 12+: BLUETOOTH_SCAN and BLUETOOTH_CONNECT
- Android < 12: ACCESS_FINE_LOCATION

All permissions are requested at runtime.

## Troubleshooting

### Cannot find PM5 device
- Ensure Bluetooth is enabled on your phone
- Make sure the PM5 is powered on (wake it up by pressing a button)
- Try moving closer to the device
- On Android, ensure location services are enabled (required for BLE scanning)

### Connection fails
- Restart the PM5 monitor
- Force close and reopen the app
- Check that no other app is connected to the PM5

### No data showing
- Make sure you've started a workout on the PM5
- The PM5 needs to be actively rowing or in a workout mode
- Try disconnecting and reconnecting

## Next Steps (See IMPLEMENTATION_PLAN.md)

Phase 1 is complete! Next phases include:
- **Phase 2**: Workout recording and storage
- **Phase 3**: TrainerRoad-style visualization
- **Phase 4**: Advanced features (workout builder, analysis, etc.)

## References

- [PM5 Bluetooth Interface Specification](http://www.concept2.com/files/pdf/us/monitors/PM5_BluetoothSmartInterfaceDefinition.pdf)
- [react-native-ble-plx Documentation](https://github.com/dotintent/react-native-ble-plx)
- [Concept2 Software Development](https://www.concept2.com/support/software-development)

## License

MIT
