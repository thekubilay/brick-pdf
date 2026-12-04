<script setup lang="ts">
import type { ElementNode } from '../../types'

defineProps<{
  node: ElementNode
}>()
</script>

<template>
  <div
    class="brick-el-svg"
    :style="{
      width: 'calc(' + (node.props.width as number) + ' * var(--brick-pt, 1px))',
      height: 'calc(' + (node.props.height as number) + ' * var(--brick-pt, 1px))',
    }"
    v-html="node.props.svg as string"
  />
</template>

<style scoped>
.brick-el-svg {
  display: inline-block;
  vertical-align: top;
  overflow: hidden;
}
.brick-el-svg :deep(svg) {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
