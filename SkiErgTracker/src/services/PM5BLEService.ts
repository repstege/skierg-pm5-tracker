import {BleManager, Device, State, Subscription} from 'react-native-ble-plx';
import {PermissionsAndroid, Platform} from 'react-native';
import {Buffer} from 'buffer';
import {PM5_SERVICES, PM5_CHARACTERISTICS} from '../constants/pm5';
import type {PM5Device, PM5DeviceInfo, WorkoutMetrics, DebugData} from '../types/pm5';

class PM5BLEService {
  private manager: BleManager;
  private connectedDevice: Device | null = null;
  private subscription: Subscription | null = null;

  constructor() {
    this.manager = new BleManager();
  }

  /**
   * Request Bluetooth permissions (Android only)
   */
  async requestPermissions(): Promise<boolean> {
    if (Platform.OS === 'android') {
      if (Platform.Version >= 31) {
        // Android 12+
        const granted = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        ]);

        return (
          granted['android.permission.BLUETOOTH_SCAN'] ===
            PermissionsAndroid.RESULTS.GRANTED &&
          granted['android.permission.BLUETOOTH_CONNECT'] ===
            PermissionsAndroid.RESULTS.GRANTED
        );
      } else {
        // Android < 12
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      }
    }
    return true; // iOS permissions handled via Info.plist
  }

  /**
   * Check if Bluetooth is powered on
   */
  async checkBluetoothState(): Promise<boolean> {
    const state = await this.manager.state();
    return state === State.PoweredOn;
  }

  /**
   * Scan for PM5 devices
   * @param onDeviceFound - Callback when a PM5 device is found
   * @param timeoutMs - Scan timeout in milliseconds (default: 10 seconds)
   */
  async scanForPM5Devices(
    onDeviceFound: (device: PM5Device) => void,
    timeoutMs: number = 10000,
  ): Promise<void> {
    const hasPermissions = await this.requestPermissions();
    if (!hasPermissions) {
      throw new Error('Bluetooth permissions not granted');
    }

    const isBluetoothOn = await this.checkBluetoothState();
    if (!isBluetoothOn) {
      throw new Error('Bluetooth is not powered on');
    }

    const foundDevices = new Set<string>();

    console.log('Starting PM5 scan...');

    this.manager.startDeviceScan(
      [PM5_SERVICES.DEVICE_DISCOVERY],
      {allowDuplicates: false},
      (error, device) => {
        if (error) {
          console.error('Scan error:', error);
          return;
        }

        if (device && !foundDevices.has(device.id)) {
          foundDevices.add(device.id);
          console.log('Found PM5 device:', device.name, device.id);

          onDeviceFound({
            id: device.id,
            name: device.name,
            rssi: device.rssi,
          });
        }
      },
    );

    // Stop scanning after timeout
    setTimeout(() => {
      this.stopScan();
    }, timeoutMs);
  }

  /**
   * Stop scanning for devices
   */
  stopScan(): void {
    console.log('Stopping PM5 scan...');
    this.manager.stopDeviceScan();
  }

  /**
   * Connect to a PM5 device
   */
  async connect(deviceId: string): Promise<void> {
    console.log('Connecting to PM5:', deviceId);

    const device = await this.manager.connectToDevice(deviceId);
    await device.discoverAllServicesAndCharacteristics();

    this.connectedDevice = device;
    console.log('Connected to PM5:', device.name);
  }

  /**
   * Disconnect from the current device
   */
  async disconnect(): Promise<void> {
    if (this.subscription) {
      this.subscription.remove();
      this.subscription = null;
    }

    if (this.connectedDevice) {
      await this.connectedDevice.cancelConnection();
      this.connectedDevice = null;
      console.log('Disconnected from PM5');
    }
  }

  /**
   * Read device information
   */
  async readDeviceInfo(): Promise<PM5DeviceInfo> {
    if (!this.connectedDevice) {
      throw new Error('No device connected');
    }

    const readCharacteristic = async (uuid: string): Promise<string> => {
      const characteristic = await this.connectedDevice!.readCharacteristicForService(
        PM5_SERVICES.DEVICE_INFORMATION,
        uuid,
      );
      return characteristic.value
        ? Buffer.from(characteristic.value, 'base64').toString('utf-8')
        : '';
    };

    const [modelNumber, serialNumber, hardwareRevision, firmwareRevision, manufacturerName] =
      await Promise.all([
        readCharacteristic(PM5_CHARACTERISTICS.MODEL_NUMBER),
        readCharacteristic(PM5_CHARACTERISTICS.SERIAL_NUMBER),
        readCharacteristic(PM5_CHARACTERISTICS.HARDWARE_REVISION),
        readCharacteristic(PM5_CHARACTERISTICS.FIRMWARE_REVISION),
        readCharacteristic(PM5_CHARACTERISTICS.MANUFACTURER_NAME),
      ]);

    return {
      modelNumber,
      serialNumber,
      hardwareRevision,
      firmwareRevision,
      manufacturerName,
    };
  }

  /**
   * Subscribe to general status updates (real-time workout data)
   */
  async subscribeToGeneralStatus(
    onData: (metrics: WorkoutMetrics, debug?: DebugData) => void,
  ): Promise<void> {
    if (!this.connectedDevice) {
      throw new Error('No device connected');
    }

    console.log('Subscribing to PM5 characteristics...');

    // Store partial metrics from different characteristics
    let currentMetrics: Partial<WorkoutMetrics> = {
      elapsedTime: 0,
      distance: 0,
      pace: 0,
      power: 0,
      calories: 0,
      strokeRate: 0,
      strokeCount: 0,
      workoutState: 0,
    };

    // Store debug data
    let debugData: DebugData = {
      generalStatusBytes: [],
      additionalStatusBytes: [],
      strokeDataBytes: [],
      powerTests: {},
      caloriesTests: {},
    };

    // Smoothing for stroke rate (keep last 3 values)
    const strokeRateHistory: number[] = [];

    // Subscribe to General Status (time, distance, workout state)
    this.connectedDevice.monitorCharacteristicForService(
      PM5_SERVICES.ROWING,
      PM5_CHARACTERISTICS.GENERAL_STATUS,
      (error, characteristic) => {
        if (error) {
          console.error('General Status error:', error);
          return;
        }

        if (characteristic?.value) {
          const buffer = Buffer.from(characteristic.value, 'base64');
          debugData.generalStatusBytes = Array.from(buffer);

          const data = this.parseGeneralStatus(characteristic.value);
          currentMetrics = { ...currentMetrics, ...data };
          onData(currentMetrics as WorkoutMetrics, debugData);
        }
      },
    );

    // Subscribe to Additional Status (power, calories, pace)
    this.connectedDevice.monitorCharacteristicForService(
      PM5_SERVICES.ROWING,
      PM5_CHARACTERISTICS.ADDITIONAL_STATUS,
      (error, characteristic) => {
        if (error) {
          console.error('Additional Status error:', error);
          return;
        }

        if (characteristic?.value) {
          const buffer = Buffer.from(characteristic.value, 'base64');
          debugData.additionalStatusBytes = Array.from(buffer);

          const {data, powerTests, caloriesTests} = this.parseAdditionalStatus(characteristic.value);
          debugData.powerTests = powerTests;
          debugData.caloriesTests = caloriesTests;

          currentMetrics = { ...currentMetrics, ...data };
          onData(currentMetrics as WorkoutMetrics, debugData);
        }
      },
    );

    // Subscribe to Stroke Data (stroke rate, stroke count)
    this.connectedDevice.monitorCharacteristicForService(
      PM5_SERVICES.ROWING,
      PM5_CHARACTERISTICS.STROKE_DATA,
      (error, characteristic) => {
        if (error) {
          console.error('Stroke Data error:', error);
          return;
        }

        if (characteristic?.value) {
          const buffer = Buffer.from(characteristic.value, 'base64');
          debugData.strokeDataBytes = Array.from(buffer);

          const data = this.parseStrokeData(characteristic.value);

          // Smooth stroke rate to prevent jumping
          if (data.strokeRate !== undefined) {
            strokeRateHistory.push(data.strokeRate);
            if (strokeRateHistory.length > 3) {
              strokeRateHistory.shift();
            }
            // Average the last 3 values
            const avgStrokeRate = strokeRateHistory.reduce((a, b) => a + b, 0) / strokeRateHistory.length;
            data.strokeRate = Math.round(avgStrokeRate);
          }

          currentMetrics = { ...currentMetrics, ...data };
          onData(currentMetrics as WorkoutMetrics, debugData);
        }
      },
    );
  }

  /**
   * Parse general status characteristic data
   * Reference: PM5 BLE Interface Definition
   *
   * Based on actual data analysis:
   * Raw bytes: [197, 42, 0, 113, 8, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 128, 131]
   *
   * PM5 General/Status0x31 characteristic (C2 Protocol):
   * Byte 0: Elapsed Time Lo (1/100 sec)
   * Byte 1: Elapsed Time Mid
   * Byte 2: Elapsed Time Hi
   * Byte 3: Distance Lo (decimeters)
   * Byte 4: Distance Mid
   * Byte 5: Distance Hi
   * Byte 6: Workout Type
   * Byte 7: Interval Type
   * Byte 8: Workout State
   * Byte 9: Rowing State
   * Byte 10: Stroke State
   * Byte 11: Stroke Rate (strokes/min)
   * Byte 12: Heart Rate (BPM)
   * Byte 13: Pace Lo (seconds per 500m)
   * Byte 14: Pace Hi
   * Byte 15: Avg Pace Lo
   * Byte 16: Avg Pace Hi
   * Byte 17: Rest Distance Lo
   * Byte 18: Rest Distance Hi
   */
  private parseGeneralStatus(base64Data: string): WorkoutMetrics {
    const buffer = Buffer.from(base64Data, 'base64');

    // DEBUG: Log raw data to understand PM5 format
    console.log('Buffer length:', buffer.length);
    console.log('Raw hex:', buffer.toString('hex'));
    console.log('Raw bytes:', Array.from(buffer));

    // Parse elapsed time (3 bytes, little-endian, in centiseconds)
    const elapsedTimeCs = buffer[0] | (buffer[1] << 8) | (buffer[2] << 16);
    const elapsedTime = elapsedTimeCs / 100; // Convert to seconds

    // Parse distance (3 bytes, little-endian, in decimeters)
    const distanceDm = buffer[3] | (buffer[4] << 8) | (buffer[5] << 16);
    const distance = distanceDm / 10; // Convert to meters

    // Parse workout/rowing states
    const workoutState = buffer[8];
    const rowingState = buffer[9];
    const strokeState = buffer[10];

    // Parse stroke rate (1 byte, strokes per minute)
    const strokeRate = buffer[11];

    // Parse heart rate (1 byte, BPM)
    const heartRate = buffer[12];

    // Calculate pace from time and distance (more reliable than parsing)
    // Pace = (time / distance) * 500 (seconds per 500m)
    const pace = distance > 0 ? (elapsedTime / distance) * 500 : 0;

    console.log('Parsed - Time:', elapsedTime, 's, Distance:', distance, 'm, Pace:', pace.toFixed(1), 's/500m, SR:', strokeRate, 'spm');

    return {
      elapsedTime,
      distance,
      pace,
      power: 0, // Will be parsed from additional status characteristic
      calories: 0, // Will be parsed from additional status characteristic
      strokeRate,
      strokeCount: 0, // Will be parsed from stroke data characteristic
      workoutState,
    };
  }

  /**
   * Parse additional status characteristic data
   * Contains power, calories, and other metrics
   */
  private parseAdditionalStatus(base64Data: string): {
    data: Partial<WorkoutMetrics>;
    powerTests: {[key: string]: number};
    caloriesTests: {[key: string]: number};
  } {
    const buffer = Buffer.from(base64Data, 'base64');

    // Test all reasonable byte positions for power (should be 50-300W for SkiErg)
    const powerTests: {[key: string]: number} = {
      '[3]': buffer.length >= 4 ? buffer.readUInt8(3) : 0,
      '[4]': buffer.length >= 5 ? buffer.readUInt8(4) : 0,
      '[5]': buffer.length >= 6 ? buffer.readUInt8(5) : 0,
      '[6]': buffer.length >= 7 ? buffer.readUInt8(6) : 0,
      '[7]': buffer.length >= 8 ? buffer.readUInt8(7) : 0,
      '[8]': buffer.length >= 9 ? buffer.readUInt8(8) : 0,
      '[3-4]': buffer.length >= 5 ? buffer.readUInt16LE(3) : 0,
      '[4-5]': buffer.length >= 6 ? buffer.readUInt16LE(4) : 0,
      '[5-6]': buffer.length >= 7 ? buffer.readUInt16LE(5) : 0,
    };

    // Test all reasonable byte positions for calories (should be 0-100 for short workout)
    const caloriesTests: {[key: string]: number} = {
      '[3]': buffer.length >= 4 ? buffer.readUInt8(3) : 0,
      '[4]': buffer.length >= 5 ? buffer.readUInt8(4) : 0,
      '[5]': buffer.length >= 6 ? buffer.readUInt8(5) : 0,
      '[6]': buffer.length >= 7 ? buffer.readUInt8(6) : 0,
      '[7]': buffer.length >= 8 ? buffer.readUInt8(7) : 0,
      '[8]': buffer.length >= 9 ? buffer.readUInt8(8) : 0,
      '[9]': buffer.length >= 10 ? buffer.readUInt8(9) : 0,
      '[3-4]': buffer.length >= 5 ? buffer.readUInt16LE(3) : 0,
      '[7-8]': buffer.length >= 9 ? buffer.readUInt16LE(7) : 0,
    };

    return {
      data: {
        power: 0,
        calories: 0,
        pace: 0,
      },
      powerTests,
      caloriesTests,
    };
  }

  /**
   * Parse stroke data characteristic
   * Contains stroke rate and stroke count
   */
  private parseStrokeData(base64Data: string): Partial<WorkoutMetrics> {
    const buffer = Buffer.from(base64Data, 'base64');

    console.log('Stroke Data - Length:', buffer.length, 'Hex:', buffer.toString('hex'));

    // Stroke Data format:
    // Bytes 0-1: Stroke Count (little-endian)
    // Bytes 2-3: Distance per Stroke (meters, little-endian, scaled by 100)
    // Bytes 4-5: Time per Stroke (centiseconds, little-endian)
    // Byte 6: Stroke Rate (strokes/min)
    // Bytes 7-8: Drive Time (centiseconds, little-endian)
    // Bytes 9-10: Recovery Time (centiseconds, little-endian)
    // Bytes 11-12: Avg Force (newtons, little-endian)
    // Bytes 13-14: Peak Force (newtons, little-endian)

    const strokeCount = buffer.length >= 2 ? buffer.readUInt16LE(0) : 0;
    const strokeRate = buffer.length >= 7 ? buffer.readUInt8(6) : 0;

    console.log('Stroke Data - Count:', strokeCount, 'Rate:', strokeRate, 'spm');

    return {
      strokeRate,
      strokeCount,
    };
  }

  /**
   * Check if currently connected to a device
   */
  isConnected(): boolean {
    return this.connectedDevice !== null;
  }

  /**
   * Get the currently connected device
   */
  getConnectedDevice(): Device | null {
    return this.connectedDevice;
  }

  /**
   * Destroy the BLE manager
   */
  destroy(): void {
    this.disconnect();
    this.manager.destroy();
  }
}

// Export singleton instance
export default new PM5BLEService();
