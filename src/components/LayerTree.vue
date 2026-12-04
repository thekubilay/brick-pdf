<script setup lang="ts">
import { inject, reactive } from 'vue'
import type { ElementNode } from '../types'
import { getElementDefinition } from '../registry/elementRegistry'
import { useSelection } from '../composables'
import { CANVAS_CONTEXT_KEY } from './canvasContext'

defineOptions({ name: 'LayerTree' })

defineProps<{
  nodes: ElementNode[]
  depth?: number
}>()

const selection = useSelection()
const canvas = inject(CANVAS_CONTEXT_KEY, null)
const collapsed = reactive(new Set<string>())

function summary(node: ElementNode): string {
  if (node.key) return node.key
  const text = node.props.text
  if (typeof text === 'string' && text.trim()) return text.trim().split('\n')[0]!
  return ''
}

function onSelect(node: ElementNode, e: MouseEvent): void {
  selection.select(node.id)
  const root = (e.currentTarget as HTMLElement).closest('.brick-pdf')
  root?.querySelector(`.brick-canvas [data-element-id="${node.id}"]`)
    ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
}

function toggle(id: string): void {
  if (collapsed.has(id)) collapsed.delete(id)
  else collapsed.add(id)
}
</script>

<template>
  <ul class="brick-layers">
    <li v-for="node in nodes" :key="node.id">
      <div
        class="brick-layers__row"
        :data-layer-id="node.id"
        :class="{
          'brick-layers__row--selected': selection.selectedId.value === node.id,
          'brick-layers__row--hovered': canvas?.hoveredId.value === node.id,
        }"
        :style="{ paddingLeft: 4 + (depth ?? 0) * 14 + 'px' }"
        @click="onSelect(node, $event)"
        @mouseenter="canvas && (canvas.hoveredId.value = node.id)"
        @mouseleave="canvas && (canvas.hoveredId.value = null)"
      >
        <button
          v-if="node.children.length"
          type="button"
          class="brick-layers__caret"
          :class="{ 'brick-layers__caret--collapsed': collapsed.has(node.id) }"
          @click.stop="toggle(node.id)"
        >▾</button>
        <span v-else class="brick-layers__caret-spacer" />
        <span class="brick-layers__icon">{{ getElementDefinition(node.type)?.icon ?? '?' }}</span>
        <span class="brick-layers__type">{{ getElementDefinition(node.type)?.label ?? node.type }}</span>
        <span class="brick-layers__summary">{{ summary(node) }}</span>
      </div>
      <LayerTree
        v-if="node.children.length && !collapsed.has(node.id)"
        :nodes="node.children"
        :depth="(depth ?? 0) + 1"
      />
    </li>
  </ul>
</template>

<style scoped>
.brick-layers {
  list-style: none;
  margin: 0;
  padding: 0;
}

.brick-layers__row {
  display: flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding-right: 6px;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  user-select: none;
}

.brick-layers__row--hovered {
  background: #f0f6fd;
}

.brick-layers__row--selected {
  background: #e3f2fd;
  color: #0d47a1;
}

.brick-layers__caret,
.brick-layers__caret-spacer {
  flex: 0 0 16px;
  width: 16px;
}

.brick-layers__caret {
  height: 16px;
  padding: 0;
  border: none;
  background: none;
  color: #888;
  font-size: 11px;
  cursor: pointer;
  transition: transform 0.1s;
}

.brick-layers__caret--collapsed {
  transform: rotate(-90deg);
}

.brick-layers__icon {
  flex: 0 0 16px;
  text-align: center;
  color: #777;
}

.brick-layers__type {
  flex: 0 0 auto;
  font-weight: 500;
}

.brick-layers__summary {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #888;
}
</style>
