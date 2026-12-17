/**
 * Converts a standard Figma file/design/proto URL into a safe Figma iframe embed URL.
 * Returns null if the input is not a valid figma.com HTTPS URL.
 */
export function toFigmaEmbedUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (
      parsed.protocol !== "https:" ||
      (host !== "www.figma.com" && host !== "figma.com" && host !== "embed.figma.com")
    ) {
      return null;
    }

    if (host === "embed.figma.com" || parsed.pathname === "/embed") {
      return trimmed;
    }

    return `https://www.figma.com/embed?embed_host=agency_hq&url=${encodeURIComponent(trimmed)}`;
  } catch {
    return null;
  }
}
