# palette-swapper

Zero-dependency, framework-agnostic TypeScript devtool to swap color palette roles live via **Pointer Events drag-and-drop (desktop + mobile)** or **2-click swap**.

Works with any palette shape (`3`, `4`, `5`, `6+` colors) and any stack (**Vanilla TS, Vite, React, Next.js, Vue, Webpack**).

---

## Install directly from GitHub

```bash
npm install -D github:YOUR_USERNAME/palette-swapper
```

Or locally from a sibling folder during development:

```bash
npm install -D ../palette-swapper
```

---

## Quick Start (Vanilla TypeScript / Vite)

```typescript
import { PaletteSwapperTool } from 'palette-swapper';
import 'palette-swapper/style.css';

interface MyPalette {
  readonly background: string;
  readonly surface: string;
  readonly text: string;
  readonly primary: string;
  readonly secondary: string;
}

const initialPalette: MyPalette = {
  background: '#F6EFE6',
  surface: '#E9DDD0',
  text: '#2C221E',
  primary: '#C85A32',
  secondary: '#3F7D63',
};

if (import.meta.env.DEV) {
  const swapper = new PaletteSwapperTool<MyPalette>({
    initialPalette,
    labels: {
      background: 'BG',
      surface: 'Card',
      text: 'Text',
      primary: 'Acc 1',
      secondary: 'Acc 2',
    },
    onChange: (nextPalette) => {
      const root = document.documentElement.style;
      root.setProperty('--c-bg', nextPalette.background);
      root.setProperty('--c-surface', nextPalette.surface);
      root.setProperty('--c-text', nextPalette.text);
      root.setProperty('--c-primary', nextPalette.primary);
      root.setProperty('--c-secondary', nextPalette.secondary);
    },
  });

  swapper.mount();
}
```

---

## Usage with React / Next.js

```tsx
import { useEffect, useRef } from 'react';
import { PaletteSwapperTool, type ColorMap } from 'palette-swapper';
import 'palette-swapper/style.css';

export function usePaletteSwapper<T extends ColorMap<T>>(
  palette: T,
  onChange: (next: T) => void
) {
  const toolRef = useRef<PaletteSwapperTool<T> | null>(null);

  useEffect(() => {
    const tool = new PaletteSwapperTool<T>({
      enabled: process.env.NODE_ENV === 'development',
      initialPalette: palette,
      onChange,
    });

    tool.mount();
    toolRef.current = tool;

    return () => {
      tool.destroy();
      toolRef.current = null;
    };
  }, []);

  useEffect(() => {
    toolRef.current?.setPalette({ palette });
  }, [palette]);
}
```

---

## Public API

- `new PaletteSwapperTool<T>(options)`: creates the floating devtool typed on your palette `T`.
- `tool.mount({ parent? })`: mounts the widget (defaults to `document.body`). Does nothing if `enabled: false`.
- `tool.setPalette({ palette })`: syncs swatches when your app updates colors externally.
- `tool.destroy()`: removes the widget from the DOM.
- `swapPaletteRoles({ palette, sourceKey, targetKey })`: pure immutable helper usable standalone.
