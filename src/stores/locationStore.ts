import { create } from 'zustand';

interface LocationState {
  latitude: number | null;
  longitude: number | null;
  heading: number | null;
  accuracy: number | null;
  isTracking: boolean;
  permissionGranted: boolean;

  setLocation: (lat: number, lng: number, heading?: number | null, accuracy?: number | null) => void;
  setTracking: (isTracking: boolean) => void;
  setPermission: (granted: boolean) => void;
}

export const useLocationStore = create<LocationState>((set) => ({
  latitude: null,
  longitude: null,
  heading: null,
  accuracy: null,
  isTracking: false,
  permissionGranted: false,

  setLocation: (latitude, longitude, heading = null, accuracy = null) =>
    set({ latitude, longitude, heading, accuracy }),

  setTracking: (isTracking) => set({ isTracking }),
  setPermission: (permissionGranted) => set({ permissionGranted }),
}));
