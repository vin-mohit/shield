/** Recognises a single website address without ever requesting that address. */
export function getStandaloneWebUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;

  const candidate = trimmed
    .replace(/^[<([{\"']+/, "")
    .replace(/[.,!?;:)\]}>'\"]+$/, "");
  if (!candidate) return null;

  const withProtocol = /^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`;

  try {
    const url = new URL(withProtocol);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!url.hostname.includes(".") && url.hostname !== "localhost") return null;
    return withProtocol;
  } catch {
    return null;
  }
}