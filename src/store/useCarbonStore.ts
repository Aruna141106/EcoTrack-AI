import { create } from "zustand";

interface CarbonState {
  distance: number;
  fuel: number;
  electricity: number;

  setDistance: (v: number) => void;
  setFuel: (v: number) => void;
  setElectricity: (v: number) => void;
}

export const useCarbonStore = create<CarbonState>((set) => ({
  distance: 0,
  fuel: 0,
  electricity: 0,

  setDistance: (v) => set({ distance: v }),
  setFuel: (v) => set({ fuel: v }),
  setElectricity: (v) => set({ electricity: v }),
}));