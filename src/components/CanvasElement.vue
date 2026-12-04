<script setup lang="ts">
import { computed, inject, ref } from 'vue'
import type { ElementNode, ElementPath } from '../types'
import { getElementDefinition } from '../registry/elementRegistry'
import { useSelection, useElementActions, useDocumentStore, useDragDrop } from '../composables'
import { CANVAS_CONTEXT_KEY, findAncestors, pt } from './canvasContext'
import DropZone from './DropZone.vue'

const props = defineProps<{
  node: ElementNode
  path: ElementPath
  inColumns?: boolean
}>()

const selection = useSelection()
const actions = useElementActions()
const store = useDocumentStore()
const { isDragging } = useDragDrop()
const canvas = inject(CANVAS_CONTEXT_KEY, null)
const elRef = ref<HTMLElement | null>(null)

const definition = computed(() => getElementDefinition(props.node.type))
const isSelected = computed(() => selection.selectedId.value === props.node.id)
const isHovered = computed(() => canvas?.hoveredId.value === props.node.id)
const showGuide = computed(() =>
  !!definition.value?.isContainer && (!!canvas?.showOutlines.value || isDragging.value),
)

function onHover(): void {
  if (canvas) canvas.hoveredId.value = props.node.id
}

function selectParent(): void {
  const ancestors = findAncestors(store.document.content, props.node.id)
  const parent = ancestors?.[ancestors.length - 1]
  if (parent) selection.select(parent.id)
}

const hasParent = computed(() => props.path.length > 1)

function duplicate(): void {
  const clone = actions.duplicateElement(props.node.id)
  if (clone) selection.select(clone.id)
}

function remove(): void {
  selection.deselect()
  actions.removeElement(props.node.id)
}

// The `width` the converter hands to pdfmake (undefined if none / on error).
const pdfWidth = computed<unknown>(() => {
  if (!definition.value) return undefined
  try {
    const out = definition.value.toPdfmake(props.node, () => []) as { width?: unknown } | null
    return out?.width
  } catch {
    return undefined
  }
})

// Inside columns, mirror pdfmake: a column takes the `width` its converter
// emits ('auto' or a number) and only width-less / '*' columns share the rest.
const isFixedColumn = computed(() =>
  !!props.inColumns && pdfWidth.value !== undefined && pdfWidth.value !== '*',
)

// pdfmake aligns fixed-width nodes (image, svg) by offsetting them inside the
// width left after margins (ElementWriter.alignImage); text-align can't do that
// for a box that is exactly as wide as its content, so offset via margin-left.
const alignedMarginLeft = computed(() => {
  const align = props.node.style.alignment
  const width = pdfWidth.value
  // Off while dragging, as in the published 0.4.2 alignment fix.
  if (isDragging.value || props.inColumns || typeof width !== 'number' || (align !== 'center' && align !== 'right')) return undefined
  const [left, , right] = props.node.style.margin ?? [0, 0, 0, 0]
  return align === 'center'
    ? `calc(${pt(left)} + (100% - ${pt(width + left + right)}) / 2)`
    : `calc(100% - ${pt(width + right)})`
})

const elementStyle = computed(() => {
  const { style, props: nodeProps } = props.node
  const margin = style.margin
  return {
    width: typeof style.width === 'number' ? pt(style.width) :
           nodeProps.width ? pt(nodeProps.width as number) : style.width,
    height: style.height ? pt(style.height) :
            nodeProps.height ? pt(nodeProps.height as number) : undefined,
    marginTop: margin ? pt(margin[1]) : undefined,
    marginRight: margin ? pt(margin[2]) : undefined,
    marginBottom: margin ? pt(margin[3]) : undefined,
    marginLeft: alignedMarginLeft.value ?? (margin ? pt(margin[0]) : undefined),
    textAlign: style.alignment,
  }
})

const hasWidth = computed(() => {
  if (!definition.value) return false
  return definition.value.propertyFields.some(f => f.key === 'props.width' || f.key === 'style.width')
})

const hasHeight = computed(() => {
  if (!definition.value) return false
  return definition.value.propertyFields.some(f => f.key === 'props.height' || f.key === 'style.height')
})

function onSelect(e: MouseEvent): void {
  e.stopPropagation()
  selection.select(props.node.id)
}

/** Screen pixels -> PDF points at the current zoom. */
function toPt(px: number): number {
  return Math.round(px / (canvas?.pxPerPt.value || 1))
}

function startWidthResize(e: PointerEvent): void {
  e.stopPropagation()
  e.preventDefault()
  const startX = e.clientX
  const startWidth = elRef.value?.offsetWidth ?? 200

  function onMove(ev: PointerEvent): void {
    const dx = ev.clientX - startX
    const newWidth = Math.max(20, startWidth + dx)
    // Update props.width if element uses it, otherwise style.width
    const usesPropWidth = definition.value?.propertyFields.some(f => f.key === 'props.width')
    if (usesPropWidth) {
      actions.updateProps(props.node.id, { width: toPt(newWidth) })
    } else {
      actions.updateStyle(props.node.id, { width: toPt(newWidth) })
    }
  }

  function onUp(): void {
    document.removeEventListener('pointermove', onMove)
    document.removeEventListener('pointerup', onUp)
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
  }

  document.body.style.cursor = 'ew-resize'
  document.body.style.userSelect = 'none'
  document.addEventListener('pointermove', onMove)
  document.addEventListener('pointerup', onUp)
}

function startHeightResize(e: PointerEvent): void {
  e.stopPropagation()
  e.preventDefault()
  const startY = e.clientY
  const startHeight = elRef.value?.offsetHeight ?? 100

  function onMove(ev: PointerEvent): void {
    const dy = ev.clientY - startY
    const newHeight = Math.max(20, startHeight + dy)
    const usesPropHeight = definition.value?.propertyFields.some(f => f.key === 'props.height')
    if (usesPropHeight) {
      actions.updateProps(props.node.id, { height: toPt(newHeight) })
    } else {
      actions.updateStyle(props.node.id, { height: toPt(newHeight) })
    }
  }

  function onUp(): void {
    document.removeEventListener('pointermove', onMove)
    document.removeEventListener('pointerup', onUp)
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
  }

  document.body.style.cursor = 'ns-resize'
  document.body.style.userSelect = 'none'
  document.addEventListener('pointermove', onMove)
  document.addEventListener('pointerup', onUp)
}

function startCornerResize(e: PointerEvent): void {
  e.stopPropagation()
  e.preventDefault()
  const startX = e.clientX
  const startY = e.clientY
  const startWidth = elRef.value?.offsetWidth ?? 200
  const startHeight = elRef.value?.offsetHeight ?? 100

  function onMove(ev: PointerEvent): void {
    const dx = ev.clientX - startX
    const dy = ev.clientY - startY
    const newWidth = Math.max(20, startWidth + dx)
    const newHeight = Math.max(20, startHeight + dy)

    const usesPropWidth = definition.value?.propertyFields.some(f => f.key === 'props.width')
    const usesPropHeight = definition.value?.propertyFields.some(f => f.key === 'props.height')

    if (usesPropWidth) {
      actions.updateProps(props.node.id, { width: toPt(newWidth) })
    } else {
      actions.updateStyle(props.node.id, { width: toPt(newWidth) })
    }
    if (usesPropHeight) {
      actions.updateProps(props.node.id, { height: toPt(newHeight) })
    } else {
      actions.updateStyle(props.node.id, { height: toPt(newHeight) })
    }
  }

  function onUp(): void {
    document.removeEventListener('pointermove', onMove)
    document.removeEventListener('pointerup', onUp)
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
  }

  document.body.style.cursor = 'nwse-resize'
  document.body.style.userSelect = 'none'
  document.addEventListener('pointermove', onMove)
  document.addEventListener('pointerup', onUp)
}
</script>

<template>
  <div
    ref="elRef"
    class="brick-canvas-element"
    :class="{
      'brick-canvas-element--selected': isSelected,
      'brick-canvas-element--hovered': isHovered && !isSelected && !isDragging,
      'brick-canvas-element--guide': showGuide,
      'brick-canvas-element--col-auto': isFixedColumn,
    }"
    :data-element-id="node.id"
    :data-element-type="node.type"
    :style="elementStyle"
    @click="onSelect"
    @mouseover.stop="onHover"
  >
    <component
      v-if="definition"
      :is="definition.rendererComponent"
      :node="node"
      :path="path"
    >
      <template v-if="definition.isContainer">
        <DropZone
          :parent-id="node.id"
          :layout="node.type === 'columns' ? 'horizontal' : 'vertical'"
          :empty="node.children.length === 0"
        >
          <CanvasElement
            v-for="(child, index) in node.children"
            :key="child.id"
            :node="child"
            :path="[...path, index]"
            :in-columns="node.type === 'columns'"
          />
        </DropZone>
      </template>
    </component>
    <div v-else class="brick-canvas-element__unknown">
      Unknown element: {{ node.type }}
    </div>

    <!-- Selection chip: type label + quick actions, so nested nodes need no pixel hunting -->
    <div v-if="isSelected && definition && !isDragging" class="brick-canvas-element__chip" @click.stop>
      <span class="brick-canvas-element__chip-label">{{ definition.icon }} {{ definition.label }}</span>
      <button v-if="hasParent" type="button" title="Select parent (Esc)" @click="selectParent">↑</button>
      <button type="button" title="Duplicate" @click="duplicate">⧉</button>
      <button type="button" title="Delete" class="brick-canvas-element__chip-danger" @click="remove">✕</button>
    </div>

    <!-- Resize handles — only shown when selected -->
    <template v-if="isSelected">
      <div
        v-if="hasWidth"
        class="brick-resize-handle brick-resize-handle--e"
        @pointerdown="startWidthResize"
      />
      <div
        v-if="hasHeight"
        class="brick-resize-handle brick-resize-handle--s"
        @pointerdown="startHeightResize"
      />
      <div
        v-if="hasWidth && hasHeight"
        class="brick-resize-handle brick-resize-handle--se"
        @pointerdown="startCornerResize"
      />
    </template>
  </div>
</template>

<style scoped>
.brick-canvas-element {
  position: relative;
  cursor: default;
}

/* Only the innermost hovered element is highlighted (state-driven, not :hover). */
.brick-canvas-element--hovered {
  outline: 1px solid #64b5f6;
  outline-offset: 0;
}

.brick-canvas-element--selected {
  outline: 2px solid #1976d2;
  outline-offset: 0;
  z-index: 1;
}

/* Container guides: inset shadow so they never change layout. */
.brick-canvas-element--guide {
  box-shadow: inset 0 0 0 1px rgba(25, 118, 210, 0.22);
}

.brick-canvas-element__chip {
  position: absolute;
  bottom: 100%;
  left: -2px;
  z-index: 20;
  display: flex;
  align-items: center;
  gap: 1px;
  padding: 0 2px 0 6px;
  height: 20px;
  background: #1976d2;
  color: #fff;
  border-radius: 4px 4px 0 0;
  font: 500 11px/20px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  white-space: nowrap;
  text-align: left;
  letter-spacing: normal;
  font-style: normal;
}

.brick-canvas-element__chip-label {
  margin-right: 4px;
}

.brick-canvas-element__chip button {
  width: 20px;
  height: 18px;
  padding: 0;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: inherit;
  font-size: 11px;
  line-height: 18px;
  cursor: pointer;
}

.brick-canvas-element__chip button:hover {
  background: rgba(255, 255, 255, 0.2);
}

.brick-canvas-element__chip .brick-canvas-element__chip-danger:hover {
  background: #d32f2f;
}

.brick-canvas-element__unknown {
  padding: 8px;
  background: #fff3e0;
  border: 1px dashed #ff9800;
  color: #e65100;
  font-size: 12px;
}

/* Resize handles */
.brick-resize-handle {
  position: absolute;
  z-index: 10;
  background: #1976d2;
}

.brick-resize-handle--e {
  top: 0;
  right: -3px;
  width: 6px;
  height: 100%;
  cursor: ew-resize;
  opacity: 0;
  transition: opacity 0.15s;
}

.brick-resize-handle--s {
  bottom: -3px;
  left: 0;
  width: 100%;
  height: 6px;
  cursor: ns-resize;
  opacity: 0;
  transition: opacity 0.15s;
}

.brick-resize-handle--se {
  bottom: -4px;
  right: -4px;
  width: 10px;
  height: 10px;
  cursor: nwse-resize;
  border-radius: 2px;
  opacity: 0.8;
}

.brick-canvas-element--selected .brick-resize-handle--e,
.brick-canvas-element--selected .brick-resize-handle--s {
  opacity: 0.3;
}

.brick-resize-handle--e:hover,
.brick-resize-handle--s:hover,
.brick-resize-handle--se:hover {
  opacity: 1 !important;
}
</style>
