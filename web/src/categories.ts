// Site categories, each backed by a top-level folder in `millynotes vault/`. The order here is
// the sidebar order, and `id` is the URL slug.

export type CategoryDef = {
  id: string
  name: string
  vaultFolder: string
}

export const CATEGORIES: CategoryDef[] = [
  {
    id: 'database-intro',
    name: 'Database intro',
    vaultFolder: 'Database intro',
  },
  {
    id: 'database-systems-internals',
    name: 'Database Systems Internals',
    vaultFolder: 'CSE 444',
  },
  {
    id: 'systems-programming',
    name: 'Systems Programming',
    vaultFolder: 'CSE 333',
  },
  {
    id: 'server-side-development',
    name: 'Server-side Development',
    vaultFolder: 'INFO 441',
  },
  {
    id: 'ios-development',
    name: 'iOS Development',
    vaultFolder: 'INFO 449',
  },
  {
    id: 'dump',
    name: 'dump',
    vaultFolder: 'dump',
  },
  {
    id: 'dsa',
    name: 'DSA',
    vaultFolder: 'DSA',
  },
]

export function getCategoryById(id: string): CategoryDef | undefined {
  return CATEGORIES.find((c) => c.id === id)
}
