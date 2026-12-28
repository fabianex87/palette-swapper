import type {
  MountSwapperParamsInterface,
  PaletteSwapperOptionsInterface,
  SetPaletteParamsInterface,
  SwapPaletteRolesParamsInterface,
} from './interfaces.js';
import type { ColorKey, ColorMap, PaletteChangeHandler } from './types.js';

const DRAG_THRESHOLD_PX = 6;
const DEFAULT_TITLE = 'DEV · Palette Swapper';
const DEFAULT_HINT = 'Drag (desktop & mobile) or click 2 colors to swap roles.';

/**
 * @description Funzione pura generica che scambia i valori tra due chiavi di qualsiasi mappa di colori `T`.
 * @param {SwapPaletteRolesParamsInterface<T>} params - Palette corrente e chiavi da scambiare.
 * @returns {T} Una nuova istanza immutabile di `T` con i due colori scambiati.
 * @example
 * const next = swapPaletteRoles({ palette, sourceKey: 'surface', targetKey: 'background' });
 */
export function swapPaletteRoles<T extends ColorMap<T>>({
  palette,
  sourceKey,
  targetKey,
}: SwapPaletteRolesParamsInterface<T>): T {
  if (sourceKey === targetKey) {
    return palette;
  }

  return {
    ...palette,
    [sourceKey]: palette[targetKey],
    [targetKey]: palette[sourceKey],
  } as T;
}

/**
 * @description Modulo plug-and-play generico (zero dipendenze esterne) per scambiare al volo i colori
 * di qualsiasi palette `T` tramite Pointer Events (desktop + mobile) o 2 clic.
 */
export class PaletteSwapperTool<T extends ColorMap<T>> {
  readonly #onChange: PaletteChangeHandler<T>;
  readonly #labels: Readonly<Partial<Record<ColorKey<T>, string>>> | undefined;
  readonly #enabled: boolean;
  readonly #root: HTMLElement;
  readonly #slotsContainer: HTMLElement;
  readonly #toggleBtn: HTMLButtonElement;

  #palette: T;
  #selectedKey: ColorKey<T> | null = null;
  #pointerSourceKey: ColorKey<T> | null = null;
  #startX = 0;
  #startY = 0;
  #isDragging = false;
  #suppressNextClick = false;
  #hoveredSlotEl: HTMLElement | null = null;
  #isCollapsed = false;
  #isMounted = false;

  /**
   * @description Inizializza il widget con la palette iniziale e il callback di notifica (Dependency Inversion).
   * @param {PaletteSwapperOptionsInterface<T>} options - Configurazione del tool.
   */
  constructor({
    initialPalette,
    onChange,
    labels,
    title = DEFAULT_TITLE,
    hint = DEFAULT_HINT,
    enabled = true,
  }: PaletteSwapperOptionsInterface<T>) {
    this.#palette = initialPalette;
    this.#onChange = onChange;
    this.#labels = labels;
    this.#enabled = enabled;

    this.#slotsContainer = this.#createEl('div', 'palette-swapper__slots');
    this.#toggleBtn = this.#createEl('button', 'palette-swapper__toggle', '−');
    this.#toggleBtn.type = 'button';
    this.#toggleBtn.addEventListener('click', () => {
      this.#isCollapsed = !this.#isCollapsed;
      this.#root.classList.toggle('is-collapsed', this.#isCollapsed);
      this.#toggleBtn.textContent = this.#isCollapsed ? '+' : '−';
    });

    const head = this.#createEl('div', 'palette-swapper__head');
    head.append(this.#createEl('span', 'palette-swapper__title', title), this.#toggleBtn);

    const hintEl = this.#createEl('p', 'palette-swapper__hint', hint);

    this.#root = this.#createEl('aside', 'palette-swapper');
    this.#root.setAttribute('aria-label', title);
    this.#root.append(head, this.#slotsContainer, hintEl);
  }

  /**
   * @description Monta il widget nel DOM (se `enabled` è `false`, non fa nulla).
   * @param {MountSwapperParamsInterface} [params={}] - Contenitore DOM genitore.
   */
  public mount({ parent = document.body }: MountSwapperParamsInterface = {}): void {
    if (!this.#enabled || this.#isMounted) {
      return;
    }
    parent.appendChild(this.#root);
    this.#isMounted = true;
    this.#renderSlots();
  }

  /**
   * @description Aggiorna la palette mostrata nel widget quando viene modificata dall'esterno.
   * @param {SetPaletteParamsInterface<T>} params - Nuova palette da sincronizzare.
   */
  public setPalette({ palette }: SetPaletteParamsInterface<T>): void {
    this.#palette = palette;
    if (this.#isMounted) {
      this.#renderSlots();
    }
  }

  /**
   * @description Rimuove completamente il widget dal DOM.
   */
  public destroy(): void {
    this.#clearDropHighlight();
    this.#root.remove();
    this.#isMounted = false;
  }

  #createEl<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className: string,
    text?: string
  ): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    node.className = className;
    if (text !== undefined) {
      node.textContent = text;
    }
    return node;
  }

  #getKeys(): readonly ColorKey<T>[] {
    return Object.keys(this.#palette) as ColorKey<T>[];
  }

  #isValidKey(value: string | undefined): value is ColorKey<T> {
    return value !== undefined && Object.prototype.hasOwnProperty.call(this.#palette, value);
  }

  #swapRoles(sourceKey: ColorKey<T>, targetKey: ColorKey<T>): void {
    if (sourceKey === targetKey) {
      return;
    }

    const nextPalette = swapPaletteRoles({
      palette: this.#palette,
      sourceKey,
      targetKey,
    });

    this.#palette = nextPalette;
    this.#renderSlots();
    this.#onChange(nextPalette);
  }

  #handleSlotClick(clickedKey: ColorKey<T>): void {
    if (this.#selectedKey === null) {
      this.#selectedKey = clickedKey;
      this.#renderSlots();
      return;
    }

    if (this.#selectedKey === clickedKey) {
      this.#selectedKey = null;
      this.#renderSlots();
      return;
    }

    const sourceKey = this.#selectedKey;
    this.#selectedKey = null;
    this.#swapRoles(sourceKey, clickedKey);
  }

  #findSlotAtPoint(clientX: number, clientY: number): HTMLElement | null {
    const elementUnderPointer = document.elementFromPoint(clientX, clientY);
    return elementUnderPointer?.closest<HTMLElement>('[data-color-key]') ?? null;
  }

  #clearDropHighlight(): void {
    this.#hoveredSlotEl?.classList.remove('is-drop-target');
    this.#hoveredSlotEl = null;
  }

  #renderSlots(): void {
    const keys = this.#getKeys();
    const cols = Math.max(1, Math.min(keys.length, 6));
    this.#slotsContainer.style.setProperty('--swapper-cols', String(cols));

    const nodes = keys.map((key) => this.#createInteractiveSlot(key, this.#palette[key] ?? ''));
    this.#slotsContainer.replaceChildren(...nodes);
  }

  #createInteractiveSlot(key: ColorKey<T>, colorValue: string): HTMLElement {
    const isSelected = this.#selectedKey === key;
    const labelText = this.#labels?.[key] ?? key;

    const swatch = this.#createEl('span', 'swap-slot__swatch');
    swatch.style.backgroundColor = colorValue;

    const slot = this.#createEl('div', `swap-slot ${isSelected ? 'is-selected' : ''}`);
    slot.dataset['colorKey'] = key;
    slot.setAttribute('role', 'button');
    slot.setAttribute('tabindex', '0');
    slot.setAttribute('title', `${key}: ${colorValue}`);
    slot.append(
      swatch,
      this.#createEl('span', 'swap-slot__label', labelText),
      this.#createEl('code', 'swap-slot__hex', colorValue.toUpperCase())
    );

    slot.addEventListener('click', () => {
      if (this.#suppressNextClick) {
        this.#suppressNextClick = false;
        return;
      }
      this.#handleSlotClick(key);
    });

    slot.addEventListener('pointerdown', (event: PointerEvent) => {
      if (event.button !== 0 && event.pointerType === 'mouse') {
        return;
      }
      this.#pointerSourceKey = key;
      this.#startX = event.clientX;
      this.#startY = event.clientY;
      this.#isDragging = false;
      slot.setPointerCapture(event.pointerId);
    });

    slot.addEventListener('pointermove', (event: PointerEvent) => {
      if (this.#pointerSourceKey !== key) {
        return;
      }

      const movedDistance = Math.hypot(
        event.clientX - this.#startX,
        event.clientY - this.#startY
      );

      if (!this.#isDragging && movedDistance < DRAG_THRESHOLD_PX) {
        return;
      }

      if (!this.#isDragging) {
        this.#isDragging = true;
        slot.classList.add('is-dragging');
      }

      const targetSlot = this.#findSlotAtPoint(event.clientX, event.clientY);
      if (targetSlot !== this.#hoveredSlotEl) {
        this.#clearDropHighlight();
        if (targetSlot && targetSlot !== slot) {
          targetSlot.classList.add('is-drop-target');
          this.#hoveredSlotEl = targetSlot;
        }
      }
    });

    const finishPointer = (event: PointerEvent): void => {
      if (this.#pointerSourceKey !== key) {
        return;
      }

      const wasDragging = this.#isDragging;
      const sourceKey = this.#pointerSourceKey;

      this.#pointerSourceKey = null;
      this.#isDragging = false;
      slot.classList.remove('is-dragging');
      this.#clearDropHighlight();

      if (slot.hasPointerCapture(event.pointerId)) {
        slot.releasePointerCapture(event.pointerId);
      }

      if (wasDragging) {
        this.#suppressNextClick = true;
        const targetSlot = this.#findSlotAtPoint(event.clientX, event.clientY);
        const targetKey = targetSlot?.dataset['colorKey'];
        if (this.#isValidKey(targetKey) && targetKey !== sourceKey) {
          this.#selectedKey = null;
          this.#swapRoles(sourceKey, targetKey);
        }
      }
    };

    slot.addEventListener('pointerup', finishPointer);
    slot.addEventListener('pointercancel', finishPointer);

    return slot;
  }
}
