// A property declared on a class applies to that class AND to all its subclasses
// (e.g. a range of E31 Document accepts E31, E32 Authority Document, ...).
// `subClasses` of an entity card lists its parents.

// A property whose domain/range is E1 applies to any entity
const UNIVERSAL_CLASS = 'E1 CRM Entity'

type EntityLike = { about: string; subClasses?: unknown }
type PropertyLike = { domain?: unknown; range?: unknown }

const toArray = (v: unknown): string[] =>
  Array.isArray(v) ? v : typeof v === 'string' && v ? [v] : []

export function createInheritance(entities: EntityLike[]) {
  const parentsOf = new Map<string, string[]>(
    entities.map((e): [string, string[]] => [e.about, toArray(e.subClasses)]),
  )

  // The entity itself + all its ancestors (every parent is followed, multiple inheritance included)
  const ancestorsCache = new Map<string, Set<string>>()
  const ancestorsOrSelf = (about: string): Set<string> => {
    const cached = ancestorsCache.get(about)
    if (cached) return cached

    const result = new Set<string>()
    const stack = [about]
    while (stack.length) {
      const current = stack.pop()!
      if (result.has(current)) continue
      result.add(current)
      stack.push(...(parentsOf.get(current) ?? []))
    }
    ancestorsCache.set(about, result)
    return result
  }

  /**
   * Can this entity be used for the property (as its domain or range if `role` is omitted)?
   * An entity with an empty subClasses list (E1, E2, E59...) is a root class: always valid.
   */
  const isEntityValidFor = (
    entity: EntityLike,
    property: PropertyLike,
    role?: 'domain' | 'range',
  ): boolean => {
    if (toArray(entity.subClasses).length === 0) return true

    const classes = role
      ? toArray(property[role])
      : [...toArray(property.domain), ...toArray(property.range)]
    const ancestors = ancestorsOrSelf(entity.about)
    return classes.some((c) => c === UNIVERSAL_CLASS || ancestors.has(c))
  }

  return { isEntityValidFor }
}
