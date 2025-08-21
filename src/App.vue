<script setup lang="ts">
import { ref } from 'vue'
import DatePicker from './components/DatePicker.vue'

const selected = ref<string | undefined>(undefined)
const locale = ref<'ru-RU' | 'en-US'>('ru-RU')

const toggleLocale = () => {
  locale.value = locale.value === 'ru-RU' ? 'en-US' : 'ru-RU'
}
</script>

<template>
  <div>
    <h1>Calendar</h1>
    <div style="margin: 8px 0; display: flex; gap: 8px; align-items: center;">
      <button @click="toggleLocale">{{ locale === 'ru-RU' ? 'EN' : 'RU' }}</button>
      <div>Selected: {{ selected ?? '—' }}</div>
    </div>
    <DatePicker v-model="selected" :locale="locale" />
  </div>
</template>

<style scoped>
button {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 6px 10px;
  background: #f9fafb;
  cursor: pointer;
}
button:hover { background: #f3f4f6; }
</style>
