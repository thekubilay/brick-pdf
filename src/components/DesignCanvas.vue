<script setup lang="ts">
import { computed, inject, ref, watchEffect } from 'vue'
import { useElementSize } from '@vueuse/core'
import { useDocumentStore, useSelection } from '../composables'
import type { PageSize } from '../types'
import CanvasElement from './CanvasElement.vue'
import DropZone from './DropZone.vue'
import DocumentSettings from './DocumentSettings.vue'
import { CANVAS_CONTEXT_KEY } from './canvasContext'

const store = useDocumentStore()
const selection = useSelection()
const canvas = inject(CANVAS_CONTEXT_KEY, null)

// pdfmake point sizes for each page format
const pageDimensions: Record<PageSize, [number, number]> = {
  A3: [841.89, 1190.55],
  A4: [595.28, 841.89],
  A5: [419.53, 595.28],
  LETTER: [612, 792],
  LEGAL: [612, 1008],
}

const PX_PER_PT_AT_100 = 96 / 72
const SCROLL_PADDING = 24

const pageSizePt = computed<[number, number]>(() => {
  const [w, h] = pageDimensions[store.document.pageSize] ?? pageDimensions.A4
  return store.document.pageOrientation === 'landscape' ? [h, w] : [w, h]
})

// Everything inside the page is laid out in PDF points scaled by one factor
// (--brick-pt), so the canvas wraps text and sizes boxes like the PDF does.
const scrollEl = ref<HTMLElement | null>(null)
const { width: scrollWidth } = useElementSize(scrollEl)

const pxPerPt = computed(() => {
  const zoom = canvas?.zoom.value ?? 'fit'
  if (zoom !== 'fit') return zoom * PX_PER_PT_AT_100
  const available = scrollWidth.value - SCROLL_PADDING * 2
  if (available <= 0) return 0.75
  return Math.min(Math.max(available / pageSizePt.value[0], 0.5), 2 * PX_PER_PT_AT_100)
})

watchEffect(() => {
  if (canvas) canvas.pxPerPt.value = pxPerPt.value
})

const pageStyle = computed(() => {
  const s = pxPerPt.value
  const [w, h] = pageSizePt.value
  const [left, top, right, bottom] = store.document.pageMargins
  const fontSize = store.document.defaultStyle?.fontSize
  return {
    '--brick-pt': s + 'px',
    width: w * s + 'px',
    minHeight: h * s + 'px',
    paddingTop: top * s + 'px',
    paddingRight: right * s + 'px',
    paddingBottom: bottom * s + 'px',
    paddingLeft: left * s + 'px',
    fontSize: (fontSize ?? 12) * s + 'px',
  }
})

function onCanvasClick(e: MouseEvent): void {
  if (e.target === e.currentTarget || (e.target as HTMLElement).classList.contains('brick-canvas__page')) {
    selection.deselect()
  }
}
</script>

<template>
  <div class="brick-canvas">
    <DocumentSettings />
    <div ref="scrollEl" class="brick-canvas__scroll" @click="onCanvasClick" @mouseover="canvas && (canvas.hoveredId.value = null)">
      <div
        class="brick-canvas__page"
        :style="pageStyle"
      >
        <DropZone :parent-id="null" :empty="store.document.content.length === 0">
          <CanvasElement
            v-for="(node, index) in store.document.content"
            :key="node.id"
            :node="node"
            :path="[index]"
          />
        </DropZone>
      </div>
    </div>
  </div>
</template>

<style scoped>
.brick-canvas {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.brick-canvas__scroll {
  flex: 1;
  overflow: auto;
  padding: 24px;
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  flex-direction: column;
}

.brick-canvas__page {
  position: relative;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  margin: 0 auto;
  border-radius: 2px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  background: white;

}

.brick-canvas__page > :deep(.brick-dropzone) {
  flex: 1;
}
</style>
