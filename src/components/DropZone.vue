<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useDragDrop } from '../composables'
import Sortable from 'sortablejs'

const props = defineProps<{
  parentId: string | null
  layout?: 'vertical' | 'horizontal'
  empty?: boolean
}>()

const el = ref<HTMLElement | null>(null)
let sortable: Sortable | null = null
const dragDrop = useDragDrop()
const { isDragging } = dragDrop

onMounted(() => {
  if (el.value) {
    sortable = dragDrop.initContainer(el.value, props.parentId)
  }
})

onBeforeUnmount(() => {
  sortable?.destroy()
})
</script>

<template>
  <div
    ref="el"
    class="brick-dropzone"
    :class="{
      'brick-dropzone--horizontal': layout === 'horizontal',
      'brick-dropzone--drag-active': isDragging && layout === 'horizontal',
      'brick-dropzone--empty': empty,
    }"
  >
    <slot />
  </div>
</template>

<style scoped>
.brick-dropzone {
  /* Flex items' margins don't collapse, matching pdfmake where margins add up. */
  display: flex;
  flex-direction: column;
}

.brick-dropzone--horizontal {
  flex-direction: row;
}

/* Empty containers keep a drop target; the hint is a pseudo-element so it
   never becomes a Sortable item or shifts drop indexes. */
.brick-dropzone--empty {
  min-height: 40px;
}

.brick-dropzone--empty::before {
  content: 'Drop elements here';
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 36px;
  border: 2px dashed #ddd;
  border-radius: 4px;
  color: #aaa;
  font-size: 13px;
  box-sizing: border-box;
}

.brick-dropzone--horizontal > :deep(*) {
  flex: 1;
  min-width: 0;
}

/* Columns with an explicit pdfmake width ('auto' or a number) don't stretch. */
.brick-dropzone--horizontal > :deep(.brick-canvas-element--col-auto) {
  flex: 0 0 auto;
}

.brick-dropzone--horizontal.brick-dropzone--drag-active > :deep(*) {
  flex: 0 1 auto;
  max-width: 35%;
  transition: max-width 0.2s ease;
}

.brick-dropzone--horizontal > :deep(.brick-sortable-ghost) {
  flex: 1;
  max-width: none;
  min-height: 40px;
  border: 2px dashed #1976d2;
  border-radius: 4px;
  background: rgba(25, 118, 210, 0.08);
  opacity: 0.4;
  overflow: hidden;
}

.brick-dropzone:not(.brick-dropzone--horizontal) > :deep(.brick-sortable-ghost) {
  min-height: 40px;
  border: 2px dashed #1976d2;
  border-radius: 4px;
  background: rgba(25, 118, 210, 0.08);
}
</style>
