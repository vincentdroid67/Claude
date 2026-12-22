// Files in and out of the game: saving to the phone and picking one.

import { h } from './dom';

export function download(name: string, data: Blob): void {
  const url = URL.createObjectURL(data);
  const a = h('a', { href: url, download: name, hidden: true });
  document.body.append(a);
  a.click();
  a.remove();
  // the browser still reads from it for a moment
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Opens the phone's file picker. Never answers when the player cancels. */
export function pickFile(onFile: (file: File) => void): void {
  // no "accept": some Android file pickers would grey out .json files
  const input = h('input', { type: 'file', hidden: true });
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    input.remove();
    if (file) onFile(file);
  });
  input.addEventListener('cancel', () => input.remove());
  document.body.append(input);
  input.click();
}
