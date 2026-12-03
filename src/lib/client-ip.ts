/** Reads the client IP from the header the reverse proxy overwrites. */
export function clientIp(headers: Headers, headerName: string) {
  return headers.get(headerName)?.split(",")[0]?.trim() || "unknown";
}
