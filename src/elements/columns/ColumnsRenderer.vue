<script setup lang="ts">
import type { ElementNode, ElementPath } from '../../types'

defineProps<{
  node: ElementNode
  path: ElementPath
}>()
</script>

<template>
  <div class="brick-el-columns" :style="{ '--column-gap': 'calc(' + (node.props.columnGap as number ?? 10) + ' * var(--brick-pt, 1px))' }">
    <slot />
  </div>
</template>

<style scoped>
.brick-el-columns > :deep(.brick-dropzone--horizontal) {
  gap: var(--column-gap, 10px);
}
</style>
