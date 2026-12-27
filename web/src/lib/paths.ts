// Site route builders, shared by the app and the build-time graph plugin.

export function categoryPath(categoryId: string): string {
  return `/category/${encodeURIComponent(categoryId)}`
}

export function noteViewPath(categoryId: string, relativePath: string): string {
  return `${categoryPath(categoryId)}/note/${encodeURIComponent(relativePath)}`
}
