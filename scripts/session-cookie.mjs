export function sessionCookie(headers) {
  const values = typeof headers?.getSetCookie === "function"
    ? headers.getSetCookie()
    : [headers?.get("set-cookie") || ""];
  for (const value of values) {
    const match = String(value).match(/(?:^|[,;\\s])(k23_session=[^;,\\s]+)/);
    if (match) return match[1];
  }
  return null;
}
