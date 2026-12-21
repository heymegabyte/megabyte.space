// Minimal json-render — a validated JSON component tree rendered through a theme.tools component
// catalog. This mirrors @theme-tools/agent-ui's `validateJsonRenderComponentTree(root, catalog,
// maxDepth)` + <AgentUiRenderer/> API so the public homepage's data-driven directory is a real
// catalog-driven surface (not bespoke JSX). SWAP TARGET: once `@theme-tools/agent-ui` is vendored
// (its distribution build is fixed upstream), replace this module with the package import — the
// node shape + validation contract are intentionally identical.
import { createElement, type ReactNode } from 'react'

/** A node in a json-render tree: a catalog component + typed props + optional children. */
export interface JsonRenderNode {
  readonly component: string
  readonly props?: Readonly<Record<string, unknown>>
  readonly children?: readonly JsonRenderNode[]
  /** Terminal text content for leaf text nodes. */
  readonly text?: string
}

export interface JsonRenderPropSpec {
  readonly type: 'string' | 'number' | 'boolean' | 'array' | 'object'
  readonly required?: boolean
  readonly enumValues?: readonly (string | number | boolean)[]
}

export interface JsonRenderCatalogEntry {
  readonly component: string
  readonly props?: Readonly<Record<string, JsonRenderPropSpec>>
  readonly allowChildren?: boolean
}

export interface JsonRenderValidationResult {
  readonly isValid: boolean
  readonly errors: readonly string[]
}

/**
 * Validate a json-render tree against a component catalog: every component is registered, required
 * props are present + correctly typed, enum props are in range, and depth is bounded.
 *
 * @throws never — returns a typed result instead.
 * @example const { isValid } = validateJsonRenderComponentTree(tree, CATALOG)
 */
export function validateJsonRenderComponentTree(
  root: JsonRenderNode,
  catalog: readonly JsonRenderCatalogEntry[],
  maxAllowedDepth = 12,
): JsonRenderValidationResult {
  const byName = new Map(catalog.map((c) => [c.component, c]))
  const errors: string[] = []
  const walk = (node: JsonRenderNode, depth: number, path: string): void => {
    if (depth > maxAllowedDepth) {
      errors.push(`${path}: exceeds max depth ${maxAllowedDepth}`)
      return
    }
    const entry = byName.get(node.component)
    if (!entry) {
      errors.push(`${path}: unknown component "${node.component}"`)
      return
    }
    const props = node.props ?? {}
    for (const [key, spec] of Object.entries(entry.props ?? {})) {
      const val = (props as Record<string, unknown>)[key]
      if (val === undefined) {
        if (spec.required) errors.push(`${path}.${key}: required prop missing`)
        continue
      }
      const actual = Array.isArray(val) ? 'array' : typeof val
      if (actual !== spec.type) errors.push(`${path}.${key}: expected ${spec.type}, got ${actual}`)
      if (spec.enumValues && !spec.enumValues.includes(val as string)) {
        errors.push(`${path}.${key}: "${String(val)}" not in enum`)
      }
    }
    if (node.children?.length && !entry.allowChildren) {
      errors.push(`${path}: "${node.component}" does not allow children`)
    }
    node.children?.forEach((c, i) => walk(c, depth + 1, `${path}.${node.component}[${i}]`))
  }
  walk(root, 0, '$')
  return { isValid: errors.length === 0, errors }
}

/** name → React component; the renderer resolves catalog nodes against this registry. */
export type JsonRenderRegistry = Readonly<Record<string, (props: Record<string, unknown> & { children?: ReactNode }) => ReactNode>>

interface JsonRenderProps {
  readonly tree: JsonRenderNode
  readonly catalog: readonly JsonRenderCatalogEntry[]
  readonly registry: JsonRenderRegistry
  readonly fallback?: ReactNode
}

/** Render a validated json-render tree through a theme.tools component registry. */
export function JsonRender({ tree, catalog, registry, fallback = null }: JsonRenderProps): ReactNode {
  const result = validateJsonRenderComponentTree(tree, catalog)
  if (!result.isValid) {
    if (import.meta.env?.DEV) console.warn('[json-render] invalid tree:', result.errors)
    return fallback
  }
  const render = (node: JsonRenderNode, key: number): ReactNode => {
    const Comp = registry[node.component]
    if (!Comp) return null
    const children = node.text ?? node.children?.map((c, i) => render(c, i)) ?? undefined
    return createElement(Comp as never, { key, ...(node.props ?? {}) }, children as never)
  }
  return render(tree, 0)
}
