const INLINE_FILE_TYPES = new Set([
  "image/jpeg", "image/png", "image/gif", "image/webp", "image/avif",
  "image/apng", "image/bmp", "image/x-icon", "image/vnd.microsoft.icon",
  "video/mp4", "video/webm", "video/ogg", "video/quicktime",
  "audio/mpeg", "audio/mp4", "audio/ogg", "audio/wav", "audio/webm",
  "application/pdf",
]);

export function notionFileResponseHeaders(contentType: string | null) {
  const type = contentType?.split(";", 1)[0].trim().toLowerCase() || "application/octet-stream";
  return new Headers({
    "Content-Type": type,
    "Content-Disposition": INLINE_FILE_TYPES.has(type) ? "inline" : "attachment",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "X-Content-Type-Options": "nosniff",
  });
}
