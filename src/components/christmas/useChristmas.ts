"use client";
import { useSyncExternalStore } from "react";
import { isChristmasDecorSeason } from "@/lib/season";

const subscribe = () => () => {};

/**
 * true solo en el navegador y en temporada. En el servidor (y en el primer pintado) es false,
 * así las páginas estáticas no se quedan con la decoración «congelada» tras el 6 de enero.
 */
export function useChristmas(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => isChristmasDecorSeason(new Date()),
    () => false,
  );
}
