export function toast(msg: string) {
  if (typeof window !== 'undefined') alert(msg);
}
