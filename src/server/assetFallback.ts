// Shared by worker.ts: detects the SPA index.html served in place of a missing file.
/** True when a request for a file (has an extension, not .html) got the SPA index.html. */
export function isMissingFileFallback(pathname: string, response: Response): boolean {
  const lastSegment = pathname.slice(pathname.lastIndexOf("/") + 1);
  const hasFileExtension = /\.[a-z0-9]{1,8}$/i.test(lastSegment);
  if (!hasFileExtension || /\.html?$/i.test(lastSegment)) return false;
  const type = response.headers.get("Content-Type") || "";
  return response.status === 200 && type.toLowerCase().startsWith("text/html");
}
