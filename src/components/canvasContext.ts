import type { InjectionKey, Ref } from 'vue'
import type { ElementNode } from '../types'

/** Editor-only view state shared by the canvas, its elements and the layers panel. */
export interface CanvasContext {
  hoveredId: Ref<string | null>
  showOutlines: Ref<boolean>
  /** 'fit' fits the page to the canvas width; a number is a zoom factor (1 = 100%, 96dpi). */
  zoom: Ref<'fit' | number>
  /** Screen pixels per PDF point at the current zoom. */
  pxPerPt: Ref<number>
}

/** CSS length for `value` PDF points, scaled by the canvas `--brick-pt` variable. */
export function pt(value: number): string {
  return `calc(${value} * var(--brick-pt, 1px))`
}

export const CANVAS_CONTEXT_KEY: InjectionKey<CanvasContext> = Symbol('brick-pdf-canvas')

/** Ancestors of the node with `id`, outermost first; null if not found. */
export function findAncestors(nodes: ElementNode[], id: string): ElementNode[] | null {
  for (const node of nodes) {
    if (node.id === id) return []
    const found = findAncestors(node.children, id)
    if (found) return [node, ...found]
  }
  return null
}
