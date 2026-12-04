<script setup lang="ts">
import { ref, watch, nextTick } from 'vue'
import { useSelection, useDocumentStore } from '../composables'
import ToolbarElementList from './ToolbarElementList.vue'
import PropertyEditor from './PropertyEditor.vue'
import LayerTree from './LayerTree.vue'

const selection = useSelection()
const store = useDocumentStore()
const tab = ref<'elements' | 'layers'>('elements')
const layersEl = ref<HTMLElement | null>(null)

// Keep the selected element visible in the layers list.
watch([() => selection.selectedId.value, tab], async ([id]) => {
  if (!id || tab.value !== 'layers') return
  await nextTick()
  layersEl.value?.querySelector(`[data-layer-id="${id}"]`)?.scrollIntoView({ block: 'nearest' })
})
</script>

<template>
  <div class="brick-toolbar">
    <div class="brick-toolbar__section">
      <div class="brick-toolbar__tabs" role="tablist">
        <button
          type="button"
          role="tab"
          class="brick-toolbar__tab"
          :class="{ 'brick-toolbar__tab--active': tab === 'elements' }"
          :aria-selected="tab === 'elements'"
          @click="tab = 'elements'"
        >Elements</button>
        <button
          type="button"
          role="tab"
          class="brick-toolbar__tab"
          :class="{ 'brick-toolbar__tab--active': tab === 'layers' }"
          :aria-selected="tab === 'layers'"
          @click="tab = 'layers'"
        >Layers</button>
      </div>
      <!-- v-show keeps the Sortable instance of the element list alive across tab switches -->
      <ToolbarElementList v-show="tab === 'elements'" />
      <div v-show="tab === 'layers'" ref="layersEl" class="brick-toolbar__layers">
        <LayerTree v-if="store.document.content.length" :nodes="store.document.content" />
        <p v-else class="brick-toolbar__empty">No elements yet.</p>
      </div>
    </div>

    <div v-if="selection.selectedNode.value" class="brick-toolbar__section">
      <h3 class="brick-toolbar__title">Properties</h3>
      <PropertyEditor />
    </div>
  </div>
</template>

<style scoped>
.brick-toolbar {
  width: 460px;
  background: white;
  border-left: 1px solid #e0e0e0;
  overflow-y: auto;
  flex-shrink: 0;
}

.brick-toolbar__section {
  border-bottom: 1px solid #eee;
  padding: 12px;
}

.brick-toolbar__tabs {
  display: flex;
  gap: 2px;
  margin-bottom: 10px;
  padding: 2px;
  background: #f1f3f5;
  border-radius: 6px;
}

.brick-toolbar__tab {
  flex: 1;
  padding: 5px 0;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: #666;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.brick-toolbar__tab--active {
  background: #fff;
  color: #1976d2;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

.brick-toolbar__layers {
  max-height: 45vh;
  overflow-y: auto;
}

.brick-toolbar__empty {
  margin: 8px 0;
  color: #999;
  font-size: 12px;
}

.brick-toolbar__title {
  margin: 0 0 8px 0;
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #666;
}
</style>
