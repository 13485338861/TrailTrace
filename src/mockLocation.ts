import { registerPlugin } from '@capacitor/core';

export interface MockLocationOptions {
  lat: number;
  lng: number;
  accuracy?: number;
}

export interface MockLocationState {
  enabled: boolean;
  canMock: boolean;
}

export interface MockLocationPlugin {
  startMockLocation(options: MockLocationOptions): Promise<MockLocationState>;
  stopMockLocation(): Promise<MockLocationState>;
  isMockLocationEnabled(): Promise<MockLocationState>;
}

export const MockLocation = registerPlugin<MockLocationPlugin>('MockLocation');
