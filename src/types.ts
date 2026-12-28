/**
 * @description Vincolo generico compatibile sia con `interface` sia con `type`:
 * garantisce che ogni proprietà della palette `T` abbia valore `string`.
 */
export type ColorMap<T> = Readonly<Record<keyof T, string>>;

/**
 * @description Chiave stringa tipizzata estratta dinamicamente dalla palette `T`.
 */
export type ColorKey<T extends ColorMap<T>> = Extract<keyof T, string>;

/**
 * @description Callback invocato ogni volta che due colori vengono scambiati.
 */
export type PaletteChangeHandler<T extends ColorMap<T>> = (nextPalette: T) => void;
