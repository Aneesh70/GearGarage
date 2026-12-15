// Our own pictures live under /products and are optimised by next/image. An admin may also paste
// an https address; those are shown as they are, so no host list needs to be configured.
export function isExternalImage(url: string): boolean {
  return !url.startsWith("/")
}
