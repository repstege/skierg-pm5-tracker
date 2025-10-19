import React, {useState, useEffect} from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  SafeAreaView,
  StatusBar,
  Alert,
  ScrollView,
} from 'react-native';
import PM5BLEService from './src/services/PM5BLEService';
import type {PM5Device, PM5DeviceInfo, WorkoutMetrics, DebugData} from './src/types/pm5';

function App() {
  const [scanning, setScanning] = useState(false);
  const [devices, setDevices] = useState<PM5Device[]>([]);
  const [connected, setConnected] = useState(false);
  const [deviceInfo, setDeviceInfo] = useState<PM5DeviceInfo | null>(null);
  const [metrics, setMetrics] = useState<WorkoutMetrics | null>(null);
  const [debugData, setDebugData] = useState<DebugData | null>(null);
  const [showDebug, setShowDebug] = useState(false);

  useEffect(() => {
    return () => {
      PM5BLEService.destroy();
    };
  }, []);

  const handleScan = async () => {
    try {
      setDevices([]);
      setScanning(true);

      await PM5BLEService.scanForPM5Devices(
        device => {
          setDevices(prev => [...prev, device]);
        },
        10000,
      );

      setTimeout(() => {
        setScanning(false);
      }, 10000);
    } catch (error) {
      setScanning(false);
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to scan');
    }
  };

  const handleConnect = async (deviceId: string) => {
    try {
      PM5BLEService.stopScan();
      setScanning(false);

      await PM5BLEService.connect(deviceId);
      setConnected(true);

      // Read device information
      const info = await PM5BLEService.readDeviceInfo();
      setDeviceInfo(info);

      // Subscribe to workout data
      await PM5BLEService.subscribeToGeneralStatus((data, debug) => {
        setMetrics(data);
        if (debug) {
          setDebugData(debug);
        }
      });

      Alert.alert('Success', 'Connected to PM5!');
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to connect');
    }
  };

  const handleDisconnect = async () => {
    try {
      await PM5BLEService.disconnect();
      setConnected(false);
      setDeviceInfo(null);
      setMetrics(null);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to disconnect');
    }
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatPace = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}/500m`;
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <Text style={styles.title}>SkiErg PM5 Tracker</Text>
      </View>

      {!connected ? (
        <>
          <View style={styles.section}>
            <TouchableOpacity
              style={[styles.button, scanning && styles.buttonDisabled]}
              onPress={handleScan}
              disabled={scanning}>
              <Text style={styles.buttonText}>
                {scanning ? 'Scanning...' : 'Scan for PM5'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Available Devices</Text>
            {devices.length === 0 ? (
              <Text style={styles.noDevices}>
                {scanning ? 'Looking for devices...' : 'No devices found'}
              </Text>
            ) : (
              <FlatList
                data={devices}
                keyExtractor={item => item.id}
                renderItem={({item}) => (
                  <TouchableOpacity
                    style={styles.deviceItem}
                    onPress={() => handleConnect(item.id)}>
                    <Text style={styles.deviceName}>
                      {item.name || 'PM5 Device'}
                    </Text>
                    <Text style={styles.deviceId}>
                      {item.id}
                    </Text>
                    {item.rssi && (
                      <Text style={styles.deviceRssi}>
                        Signal: {item.rssi} dBm
                      </Text>
                    )}
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        </>
      ) : (
        <>
          <View style={styles.section}>
            <View style={styles.buttonRow}>
              <TouchableOpacity style={styles.disconnectButton} onPress={handleDisconnect}>
                <Text style={styles.buttonText}>Disconnect</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.button, showDebug && styles.buttonActive]}
                onPress={() => setShowDebug(!showDebug)}>
                <Text style={styles.buttonText}>{showDebug ? 'Normal' : 'Debug'}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {deviceInfo && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Device Information</Text>
              <View style={styles.infoContainer}>
                <Text style={styles.infoText}>Model: {deviceInfo.modelNumber}</Text>
                <Text style={styles.infoText}>Serial: {deviceInfo.serialNumber}</Text>
                <Text style={styles.infoText}>Firmware: {deviceInfo.firmwareRevision}</Text>
              </View>
            </View>
          )}

          {showDebug && debugData ? (
            <ScrollView style={styles.section}>
              <Text style={styles.sectionTitle}>Debug Data</Text>

              <Text style={styles.debugLabel}>General Status Bytes:</Text>
              <Text style={styles.debugText}>[{debugData.generalStatusBytes.join(', ')}]</Text>

              <Text style={styles.debugLabel}>Additional Status Bytes:</Text>
              <Text style={styles.debugText}>[{debugData.additionalStatusBytes.join(', ')}]</Text>

              <Text style={styles.debugLabel}>Stroke Data Bytes:</Text>
              <Text style={styles.debugText}>[{debugData.strokeDataBytes.join(', ')}]</Text>

              <Text style={styles.debugLabel}>Power Tests (bytes):</Text>
              {Object.entries(debugData.powerTests).map(([key, value]) => (
                <Text key={key} style={styles.debugText}>
                  {key}: {value}W
                </Text>
              ))}

              <Text style={styles.debugLabel}>Calories Tests (bytes):</Text>
              {Object.entries(debugData.caloriesTests).map(([key, value]) => (
                <Text key={key} style={styles.debugText}>
                  {key}: {value}
                </Text>
              ))}

              {metrics && (
                <>
                  <Text style={styles.debugLabel}>Current Metrics:</Text>
                  <Text style={styles.debugText}>Time: {formatTime(metrics.elapsedTime)}</Text>
                  <Text style={styles.debugText}>Distance: {metrics.distance.toFixed(1)}m</Text>
                  <Text style={styles.debugText}>Pace: {formatPace(metrics.pace)}</Text>
                  <Text style={styles.debugText}>Stroke Rate: {metrics.strokeRate} spm</Text>
                </>
              )}
            </ScrollView>
          ) : (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Live Workout Data</Text>
              {metrics ? (
              <View style={styles.metricsContainer}>
                <View style={styles.metricRow}>
                  <View style={styles.metricBox}>
                    <Text style={styles.metricLabel}>Time</Text>
                    <Text style={styles.metricValue}>
                      {formatTime(metrics.elapsedTime)}
                    </Text>
                  </View>
                  <View style={styles.metricBox}>
                    <Text style={styles.metricLabel}>Distance</Text>
                    <Text style={styles.metricValue}>
                      {metrics.distance.toFixed(0)}m
                    </Text>
                  </View>
                </View>

                <View style={styles.metricRow}>
                  <View style={styles.metricBox}>
                    <Text style={styles.metricLabel}>Pace</Text>
                    <Text style={styles.metricValue}>
                      {formatPace(metrics.pace)}
                    </Text>
                  </View>
                  <View style={styles.metricBox}>
                    <Text style={styles.metricLabel}>Power</Text>
                    <Text style={styles.metricValue}>
                      {metrics.power}W
                    </Text>
                  </View>
                </View>

                <View style={styles.metricRow}>
                  <View style={styles.metricBox}>
                    <Text style={styles.metricLabel}>Calories</Text>
                    <Text style={styles.metricValue}>
                      {metrics.calories}
                    </Text>
                  </View>
                  <View style={styles.metricBox}>
                    <Text style={styles.metricLabel}>Stroke Rate</Text>
                    <Text style={styles.metricValue}>
                      {metrics.strokeRate.toFixed(0)}/min
                    </Text>
                  </View>
                </View>
                </View>
              ) : (
                <Text style={styles.noDevices}>
                  Start rowing to see data...
                </Text>
              )}
            </View>
          )}
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  header: {
    padding: 20,
    backgroundColor: '#2a2a2a',
    borderBottomWidth: 2,
    borderBottomColor: '#00d9ff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#00d9ff',
    textAlign: 'center',
  },
  section: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 15,
  },
  button: {
    backgroundColor: '#00d9ff',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#555',
  },
  disconnectButton: {
    backgroundColor: '#ff4444',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#1a1a1a',
    fontSize: 16,
    fontWeight: 'bold',
  },
  noDevices: {
    color: '#888',
    textAlign: 'center',
    padding: 20,
    fontSize: 14,
  },
  deviceItem: {
    backgroundColor: '#2a2a2a',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
  },
  deviceName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 5,
  },
  deviceId: {
    color: '#888',
    fontSize: 12,
    marginBottom: 3,
  },
  deviceRssi: {
    color: '#00d9ff',
    fontSize: 12,
  },
  infoContainer: {
    backgroundColor: '#2a2a2a',
    padding: 15,
    borderRadius: 8,
  },
  infoText: {
    color: '#fff',
    fontSize: 14,
    marginBottom: 5,
  },
  metricsContainer: {
    backgroundColor: '#2a2a2a',
    padding: 15,
    borderRadius: 8,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  metricBox: {
    flex: 1,
    marginHorizontal: 5,
    padding: 15,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#00d9ff',
  },
  metricLabel: {
    color: '#888',
    fontSize: 12,
    marginBottom: 5,
    textTransform: 'uppercase',
  },
  metricValue: {
    color: '#00d9ff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
  },
  buttonActive: {
    backgroundColor: '#00ff88',
  },
  debugLabel: {
    color: '#00d9ff',
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 15,
    marginBottom: 5,
  },
  debugText: {
    color: '#fff',
    fontSize: 12,
    fontFamily: 'Courier',
    marginBottom: 2,
  },
});

export default App;
