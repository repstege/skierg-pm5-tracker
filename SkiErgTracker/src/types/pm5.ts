import {WorkoutState, WorkoutType, RowIntervalType} from '../constants/pm5';

export interface PM5Device {
  id: string;
  name: string | null;
  rssi: number | null;
}

export interface PM5DeviceInfo {
  modelNumber: string;
  serialNumber: string;
  hardwareRevision: string;
  firmwareRevision: string;
  manufacturerName: string;
}

export interface GeneralStatus {
  elapsedTime: number; // in 0.01 seconds
  distance: number; // in 0.1 meters
  workoutType: WorkoutType;
  intervalType: RowIntervalType;
  workoutState: WorkoutState;
  rowingState: number;
  strokeState: number;
  totalWorkDistance: number;
  workoutDuration: number;
  dragFactor: number;
}

export interface AdditionalStatus {
  intervalCount: number;
  averagePower: number; // watts
  totalCalories: number;
  splitAveragePace: number; // time per 500m in 0.01 seconds
  splitAveragePower: number; // watts
  splitAverageCalories: number;
  lastSplitTime: number;
  lastSplitDistance: number;
}

export interface StrokeData {
  strokeTime: number; // in ms
  strokeDistance: number; // in 0.01 meters
  driveLength: number; // in 0.01 meters
  driveTime: number; // in 0.01 seconds
  strokeRecoveryTime: number; // in 0.01 seconds
  strokeCount: number;
  strokePower: number; // watts
  strokeCalories: number;
  strokesPerMinute: number; // in 0.1 strokes/min
  peakDriveForce: number; // in 0.1 lbs or 0.1 N
  averageDriveForce: number; // in 0.1 lbs or 0.1 N
}

export interface WorkoutMetrics {
  elapsedTime: number; // seconds
  distance: number; // meters
  pace: number; // seconds per 500m
  power: number; // watts
  calories: number;
  strokeRate: number; // strokes per minute
  strokeCount: number;
  workoutState: WorkoutState;
  heartRate?: number;
}

export interface DebugData {
  generalStatusBytes: number[];
  additionalStatusBytes: number[];
  strokeDataBytes: number[];
  powerTests: {[key: string]: number};
  caloriesTests: {[key: string]: number};
}

export interface WorkoutSummary {
  totalTime: number;
  totalDistance: number;
  averagePace: number;
  averagePower: number;
  totalCalories: number;
  averageStrokeRate: number;
  totalStrokes: number;
  dragFactor: number;
}
