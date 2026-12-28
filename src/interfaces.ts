import type { ColorKey, ColorMap, PaletteChangeHandler } from './types.js';

/**
 * @description Opzioni di configurazione per inizializzare `PaletteSwapperTool` in qualsiasi progetto.
 */
export interface PaletteSwapperOptionsInterface<T extends ColorMap<T>> {
  /** Palette iniziale da mostrare nei quadratini interattivi. */
  readonly initialPalette: T;
  /** Callback invocato a ogni swap con la nuova palette immutabile. */
  readonly onChange: PaletteChangeHandler<T>;
  /** Etichette brevi opzionali per ciascuna chiave colore (default: nome della chiave). */
  readonly labels?: Readonly<Partial<Record<ColorKey<T>, string>>>;
  /** Titolo mostrato nell'intestazione del widget. */
  readonly title?: string;
  /** Testo di aiuto mostrato sotto i quadratini. */
  readonly hint?: string;
  /** Se `false`, `mount()` non inserisce nulla nel DOM (feature flag integrato). */
  readonly enabled?: boolean;
}

/**
 * @description Parametri per il montaggio del widget nel DOM.
 */
export interface MountSwapperParamsInterface {
  /** Nodo genitore in cui montare la barra flottante (default: `document.body`). */
  readonly parent?: HTMLElement;
}

/**
 * @description Parametri per sincronizzare il widget quando la palette cambia dall'esterno.
 */
export interface SetPaletteParamsInterface<T extends ColorMap<T>> {
  /** Nuova palette aggiornata dall'app ospite. */
  readonly palette: T;
}

/**
 * @description Parametri per la funzione pura generica di scambio tra due ruoli colore.
 */
export interface SwapPaletteRolesParamsInterface<T extends ColorMap<T>> {
  /** Palette corrente (immutabile). */
  readonly palette: T;
  /** Chiave del primo colore da scambiare. */
  readonly sourceKey: ColorKey<T>;
  /** Chiave del secondo colore da scambiare. */
  readonly targetKey: ColorKey<T>;
}
