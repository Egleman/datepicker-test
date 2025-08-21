<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch, useTemplateRef } from 'vue'
import Calendar from './Calendar.vue'
import type { WeekdayIndex, DatePickerEmits } from '../types'

const { locale = 'ru-RU', weekStart = 1, placeholder = 'YYYY-MM-DD', disabled = false, readonly = false } = defineProps<{
	locale?: string
	weekStart?: WeekdayIndex
	placeholder?: string
	disabled?: boolean
	readonly?: boolean
}>()

const modelValue = defineModel<string | undefined>()
const emit = defineEmits<DatePickerEmits>()

const isOpen = ref<boolean>(false)
const inputRef = useTemplateRef<HTMLInputElement>('input')
const rootRef = useTemplateRef<HTMLDivElement>('root')
const panelRef = useTemplateRef<HTMLDivElement>('panel')
const placement = ref<'top' | 'bottom'>('bottom')

const updatePlacement = (): void => {
	const input = inputRef.value
	const panel = panelRef.value
	if (!input || !panel) return
	const rect = input.getBoundingClientRect()
	const panelHeight = panel.offsetHeight || 0
	const viewportH = window.innerHeight
	const spaceBelow = viewportH - rect.bottom - 8
	const spaceAbove = rect.top - 8
	placement.value = (spaceBelow >= panelHeight || spaceBelow >= spaceAbove) ? 'bottom' : 'top'
}

const open = (): void => {
	if (disabled || readonly) return
	if (!isOpen.value) {
		isOpen.value = true
		emit('open')
		nextTick(() => updatePlacement())
	}
}

const close = (): void => {
	if (isOpen.value) {
		isOpen.value = false
		emit('close')
	}
}

const onInputFocus = (): void => open()
const onInputClick = (): void => open()

const onKeydown = (e: KeyboardEvent): void => {
	if (e.key === 'Escape') {
		e.preventDefault()
		close()
	}
	if (e.key === 'Enter') {
		const val = inputRef.value?.value || ''
		if (isCompleteIso(val) && isValidIso(val)) {
			modelValue.value = val
			close()
		}
	}
}

const onDocumentPointerDown = (e: Event): void => {
	const root = rootRef.value
	if (!root) return
	const target = e.target as Node | null
	if (target && root.contains(target)) return
	close()
}

const onWindowResizeOrScroll = (): void => {
	if (!isOpen.value) return
	updatePlacement()
}

onMounted(() => {
	document.addEventListener('pointerdown', onDocumentPointerDown, { capture: true })
	window.addEventListener('keydown', onKeydown)
	window.addEventListener('resize', onWindowResizeOrScroll)
	window.addEventListener('scroll', onWindowResizeOrScroll, true)
})

onBeforeUnmount(() => {
	document.removeEventListener('pointerdown', onDocumentPointerDown, { capture: true } as any)
	window.removeEventListener('keydown', onKeydown)
	window.removeEventListener('resize', onWindowResizeOrScroll)
	window.removeEventListener('scroll', onWindowResizeOrScroll, true)
})

watch(() => modelValue.value, (val) => {
	if (inputRef.value) {
		inputRef.value.value = val ?? ''
	}
}, { immediate: true })

const onSelect = (dateIso: string): void => {
	emit('select', dateIso)
	close()
	inputRef.value?.focus()
}

const isCompleteIso = (value: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(value)

const isValidIso = (value: string): boolean => {
	if (!isCompleteIso(value)) return false
	const [y, m, d] = value.split('-').map(Number)
	const dt = new Date(y, m - 1, d)
	return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d
}

const formatMasked = (value: string): string => {
	const digits = value.replace(/\D/g, '').slice(0, 8)
	const y = digits.slice(0, 4)
	const m = digits.slice(4, 6)
	const d = digits.slice(6, 8)
	let out = y
	if (m) out += '-' + m
	if (d) out += '-' + d
	return out
}

const onMaskedInput = (): void => {
	const el = inputRef.value
	if (!el) return
	const raw = el.value
	el.value = formatMasked(raw)
}
</script>

<template>
	<div :class="$style.picker" ref="root">
		<input
			ref="input"
			:class="$style.input"
			type="text"
			:placeholder="placeholder"
			:disabled="disabled"
			:readonly="readonly"
			:value="modelValue ?? ''"
			@focus="onInputFocus"
			@click="onInputClick"
			@input="onMaskedInput"
		/>
		<div v-show="isOpen" :class="[$style.panel, $style[placement]]" ref="panel">
			<Calendar
				v-model="modelValue"
				:locale="locale"
				:weekStart="weekStart"
				:autofocus="true"
				@select="onSelect"
			/>
		</div>
	</div>
</template>

<style module>
.picker {
	position: relative;
	display: inline-block;
}

.input {
	appearance: none;
	border: 1px solid #dcdfe3;
	border-radius: 4px;
	padding: 6px 8px;
	font-size: 13px;
	line-height: 18px;
	width: 200px;
	background: #fff;
}

.input:focus {
	outline: none;
	border-color: #60a5f6;
	box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.15);
}

.panel {
	position: absolute;
	left: 0;
	z-index: 20;
	border-radius: 6px;
}

.bottom {
	top: calc(100% + 4px);
	bottom: auto;
}

.top {
	top: auto;
	bottom: calc(100% + 4px);
}
</style> 