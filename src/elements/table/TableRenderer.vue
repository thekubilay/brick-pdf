<script setup lang="ts">
import { computed } from 'vue'
import type { ElementNode } from '../../types'

const props = defineProps<{
  node: ElementNode
}>()

// pdfmake 0.2.x built-in layouts. Anything else ('grid', 'none', unset) falls
// back to pdfmake's default layout: 1pt black lines around every cell.
const BUILTIN_LAYOUTS = ['noBorders', 'headerLineOnly', 'lightHorizontalLines']

const body = computed(() => (props.node.props.body as string[][] | undefined) ?? [])
const headerRows = computed(() => (props.node.props.headerRows as number | undefined) || 0)
const widths = computed(() => props.node.props.widths as (number | string)[] | undefined)
const layout = computed(() => {
  const value = props.node.props.layout as string | undefined
  return value && BUILTIN_LAYOUTS.includes(value) ? value : 'default'
})
const columnCount = computed(() => widths.value?.length ?? body.value[0]?.length ?? 0)

const pt = (n: number): string => `calc(${n} * var(--brick-pt, 1px))`

// Fixed layout shares the remaining width equally between width-less columns,
// like pdfmake's '*'; 'auto' columns need the browser's auto layout instead.
const tableStyle = computed(() => {
  const w = widths.value
  const hasAuto = !!w?.some(x => x === 'auto')
  const hasStar = !w || w.some(x => x === '*')
  return { tableLayout: hasAuto ? 'auto' : 'fixed', width: hasStar ? '100%' : undefined } as const
})

function colWidth(w: number | string): string | undefined {
  return typeof w === 'number' ? pt(w) : undefined
}

// Cell padding per pdfmake layout (paddingTop/Bottom stay at the default 2pt).
function cellStyle(ri: number, ci: number): Record<string, string> {
  const last = ci === columnCount.value - 1
  let left = 4
  let right = 4
  if (layout.value === 'noBorders') {
    left = ci === 0 ? 0 : 4
    right = last ? 0 : 4
  } else if (layout.value !== 'default') {
    left = ci === 0 ? 0 : 8
    right = last ? 0 : 8
  }
  const style: Record<string, string> = {
    padding: `${pt(2)} ${pt(right)} ${pt(2)} ${pt(left)}`,
  }
  // Horizontal line i is drawn above row i; pdfmake skips the outer lines here.
  if (ri > 0 && (layout.value === 'lightHorizontalLines' || layout.value === 'headerLineOnly')) {
    const width = ri === headerRows.value ? 2 : layout.value === 'lightHorizontalLines' ? 1 : 0
    const color = layout.value === 'lightHorizontalLines' && ri !== 1 ? '#aaa' : 'black'
    if (width) style.borderTop = `${pt(width)} solid ${color}`
  }
  return style
}
</script>

<template>
  <div
    class="brick-el-table"
    :class="'brick-el-table--' + layout"
    :style="{ fontSize: node.style.fontSize ? pt(node.style.fontSize) : undefined, color: node.style.color }"
  >
    <table :style="tableStyle">
      <colgroup v-if="widths">
        <col v-for="(w, ci) in widths" :key="ci" :style="{ width: colWidth(w) }" />
      </colgroup>
      <tbody>
        <tr v-for="(row, ri) in body" :key="ri">
          <td v-for="(cell, ci) in row" :key="ci" :style="cellStyle(ri, ci)">{{ cell }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.brick-el-table table {
  border-collapse: collapse;
}

.brick-el-table td {
  text-align: left;
  vertical-align: top;
  white-space: pre-wrap;
  word-break: break-word;
}

/* pdfmake default layout ('grid', 'none' or unset): 1pt black grid. */
.brick-el-table--default td {
  border: calc(1 * var(--brick-pt, 1px)) solid black;
}
</style>
