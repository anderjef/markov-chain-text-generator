export default function fastHash(str: string) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    // Convert to 32-bit integer.
    hash |= 0;
  }
  return hash;
}
