<script setup lang="ts">
import type { ElementNode } from '../../types'

defineProps<{
  node: ElementNode
}>()
</script>

<template>
  <div
    class="brick-el-text"
    :style="{
      fontSize: node.style.fontSize ? 'calc(' + node.style.fontSize + ' * var(--brick-pt, 1px))' : undefined,
      fontWeight: node.style.bold ? 'bold' : 'normal',
      fontStyle: node.style.italics ? 'italic' : 'normal',
      color: node.style.color,
      textAlign: node.style.alignment,
      lineHeight: node.style.lineHeight,
      textDecorationLine: node.style.decoration === 'lineThrough' ? 'line-through' : node.style.decoration,
      textDecorationStyle: node.style.decorationStyle,
      textDecorationColor: node.style.decorationColor,
      letterSpacing: node.style.characterSpacing ? 'calc(' + node.style.characterSpacing + ' * var(--brick-pt, 1px))' : undefined,
      opacity: node.style.opacity,
    }"
  >
    <!-- pdfmake paints `background` behind each line's text only, not the whole block. -->
    <span
      v-if="node.style.background"
      class="brick-el-text__bg"
      :style="{ backgroundColor: node.style.background }"
    >{{ node.props.text }}</span>
    <template v-else>{{ node.props.text }}</template>
  </div>
</template>

<style scoped>
.brick-el-text {
  min-height: 1em;
  white-space: pre-wrap;
  word-break: break-word;
}

.brick-el-text__bg {
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
}
</style>
