<script setup lang="ts">
import type { ElementNode } from '../../types'

defineProps<{
  node: ElementNode
}>()
</script>

<template>
  <div class="brick-el-list" :style="{ fontSize: node.style.fontSize ? 'calc(' + node.style.fontSize + ' * var(--brick-pt, 1px))' : undefined, color: node.style.color }">
    <component :is="(node.props.ordered as boolean) ? 'ol' : 'ul'">
      <li v-for="(item, i) in (node.props.items as string[])" :key="i">{{ item }}</li>
    </component>
  </div>
</template>

<style scoped>
/* Reset browser list margins (pdfmake adds none); marker gap is about the width of "9. ". */
.brick-el-list > ul,
.brick-el-list > ol {
  margin: 0;
  padding-left: 1.2em;
}
</style>
