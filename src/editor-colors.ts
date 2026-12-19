import {COLORS_DARK_MODE_DEFAULT, COLORS_DEFAULT, type BlockNoteEditor} from '@blocknote/core';

export const editorColors = ['gray', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink'] as const;
const channels = ['text', 'background'] as const;
type ColorChannel = (typeof channels)[number];

export function themedEditorColor(color: string | undefined, channel: ColorChannel): string | null {
  if (!color || !Object.hasOwn(COLORS_DEFAULT, color)) {
    return null;
  }

  const light = COLORS_DEFAULT[color][channel];
  const dark = COLORS_DARK_MODE_DEFAULT[color][channel];
  return `light-dark(${light}, ${dark})`;
}

const palette = editorColors.flatMap((color) => channels.map((channel) => ({
  property: `--ngx-blocknote-taiga-${channel}-${color}`,
  value: themedEditorColor(color, channel),
})));
const editorClass = 'ngx-blocknote-taiga-colors';

export function bindEditorColors(editor: BlockNoteEditor): () => void {
  let root: HTMLElement | undefined;

  const clear = () => {
    if (root) {
      root.classList.remove(editorClass);
      for (const {property} of palette) {
        root.style.removeProperty(property);
      }
      root = undefined;
    }
  };

  const apply = () => {
    const element = editor.domElement;
    if (!element || element === root) {
      return;
    }
    clear();
    root = element;
    for (const {property, value} of palette) {
      root.style.setProperty(property, value);
    }
    root.classList.add(editorClass);
  };

  const offMount = editor.onMount(apply);
  const offUnmount = editor.onUnmount(clear);
  apply();
  return () => {
    offMount();
    offUnmount();
    clear();
  };
}
