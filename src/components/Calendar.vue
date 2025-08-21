<script setup lang="ts">
import { computed, onMounted, ref, watch, useTemplateRef } from 'vue'
import type { WeekdayIndex, CalendarCell, CalendarEmits } from '../types'
import { addDays, isParsableIsoDate, normalizeToMidday, parseIsoToDate, toIsoDateString } from '../utils/date'

const { date, locale = 'ru-RU', weekStart = 1, autofocus = false } = defineProps<{
	date?: string
	locale?: string
	weekStart?: WeekdayIndex
	autofocus?: boolean
}>()

const modelValue = defineModel<string | undefined>()
const emit = defineEmits<CalendarEmits>()

const displayYear = ref<number>(0)
const displayMonth = ref<number>(0)
const selectedDate = ref<Date | null>(null)
const focusedDate = ref<Date | null>(null)
const rootEl = useTemplateRef<HTMLDivElement>('root')

const setDisplayToDate = (date: Date): void => {
	displayYear.value = date.getFullYear()
	displayMonth.value = date.getMonth()
}

const initFromModel = (): void => {
	const source = modelValue.value ?? date
	const initial = parseIsoToDate(source)
	selectedDate.value = initial
	focusedDate.value = initial
	setDisplayToDate(initial)
}

onMounted(() => {
	initFromModel()
	if (autofocus) {
		rootEl.value?.focus()
	}
})

watch(() => [modelValue.value, date], ([mv, dt]) => {
	const source = mv ?? dt
	const effective = source ? parseIsoToDate(source) : normalizeToMidday(new Date())
	selectedDate.value = effective
	focusedDate.value = effective
	setDisplayToDate(effective)
})

const goToPreviousMonth = (): void => {
	if (displayMonth.value === 0) {
		displayMonth.value = 11
		displayYear.value -= 1
	} else {
		displayMonth.value -= 1
	}
}

const goToNextMonth = (): void => {
	if (displayMonth.value === 11) {
		displayMonth.value = 0
		displayYear.value += 1
	} else {
		displayMonth.value += 1
	}
}

const monthLabel = computed<string>(() => {
	const formatter = new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' })
	return formatter.format(new Date(displayYear.value, displayMonth.value, 1))
})

const weekdayLabels = computed<string[]>(() => {
	const base = new Date(2021, 7, 1)
	const labels: string[] = []
	for (let i = 0; i < 7; i++) {
		const day = new Date(base)
		day.setDate(base.getDate() + ((weekStart + i) % 7))
		labels.push(new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(day))
	}
	return labels
})

const startOfWeek = (date: Date, ws: WeekdayIndex): Date => {
	const d = new Date(date)
	const day = (d.getDay() + 7 - ws) % 7
	d.setDate(d.getDate() - day)
	return normalizeToMidday(d)
}

const endOfWeek = (date: Date, ws: WeekdayIndex): Date => {
	const start = startOfWeek(date, ws)
	return addDays(start, 6)
}

const calendarGrid = computed<CalendarCell[]>(() => {
	const firstOfMonth = new Date(displayYear.value, displayMonth.value, 1)
	const startWeekday = (firstOfMonth.getDay() + 7 - weekStart) % 7
	const gridStart = new Date(firstOfMonth)
	gridStart.setDate(1 - startWeekday)

	const cells: CalendarCell[] = []
	const todayIso = toIsoDateString(normalizeToMidday(new Date()))
	const selectedIso = selectedDate.value ? toIsoDateString(selectedDate.value) : null
	const focusedIso = focusedDate.value ? toIsoDateString(focusedDate.value) : null

	for (let i = 0; i < 42; i++) {
		const cellDate = new Date(gridStart)
		cellDate.setDate(gridStart.getDate() + i)
		const cellIso = toIsoDateString(cellDate)
		cells.push({
			date: cellDate,
			inCurrentMonth: cellDate.getMonth() === displayMonth.value,
			isToday: cellIso === todayIso,
			isSelected: selectedIso === cellIso,
			isFocused: focusedIso === cellIso,
		})
	}
	return cells
})

const onDayClick = (cell: CalendarCell): void => {
	selectedDate.value = normalizeToMidday(cell.date)
	focusedDate.value = selectedDate.value
	setDisplayToDate(selectedDate.value)
	const iso = toIsoDateString(selectedDate.value)
	modelValue.value = iso
	emit('select', iso)
}

const ensureVisible = (date: Date): void => {
	const m = date.getMonth()
	const y = date.getFullYear()
	if (m !== displayMonth.value || y !== displayYear.value) {
		setDisplayToDate(date)
	}
}

const onKeydown = (e: KeyboardEvent): void => {
	if (!focusedDate.value) return
	let next: Date | null = null
	switch (e.key) {
		case 'ArrowLeft': next = addDays(focusedDate.value, -1); break
		case 'ArrowRight': next = addDays(focusedDate.value, 1); break
		case 'ArrowUp': next = addDays(focusedDate.value, -7); break
		case 'ArrowDown': next = addDays(focusedDate.value, 7); break
		case 'PageUp': {
			const delta = e.shiftKey ? -12 : -1
			next = normalizeToMidday(new Date(focusedDate.value.getFullYear(), focusedDate.value.getMonth() + delta, focusedDate.value.getDate()))
			break
		}
		case 'PageDown': {
			const delta = e.shiftKey ? 12 : 1
			next = normalizeToMidday(new Date(focusedDate.value.getFullYear(), focusedDate.value.getMonth() + delta, focusedDate.value.getDate()))
			break
		}
		case 'Home': next = startOfWeek(focusedDate.value, weekStart); break
		case 'End': next = endOfWeek(focusedDate.value, weekStart); break
		case 'Enter':
		case ' ': {
			const cell = { date: focusedDate.value, inCurrentMonth: true, isToday: false, isSelected: false, isFocused: true }
			onDayClick(cell)
			break
		}
		default:
			return
	}
	e.preventDefault()
	if (next) {
		focusedDate.value = next
		ensureVisible(next)
	}
}
</script>

<template>
	<div :class="$style.calendar" ref="root" tabindex="0" @keydown.stop.prevent="onKeydown">
		<div :class="$style.calendar__header">
			<button :class="$style.calendar__nav" type="button" @click="goToPreviousMonth">◀</button>
			<div :class="$style.calendar__title">{{ monthLabel }}</div>
			<button :class="$style.calendar__nav" type="button" @click="goToNextMonth">▶</button>
		</div>

		<div :class="$style.calendar__weekdays">
			<div v-for="(label, index) in weekdayLabels" :key="index" :class="$style.calendar__weekday">{{ label }}</div>
		</div>

		<div :class="$style.calendar__grid">
			<button
				v-for="(cell, index) in calendarGrid"
				:key="index"
				type="button"
				:class="[
					$style.calendar__day,
					{ 
						[$style['is-outside']]: !cell.inCurrentMonth,
						[$style['is-today']]: cell.isToday,
						[$style['is-selected']]: cell.isSelected,
						[$style['is-focused']]: cell.isFocused,
					}
				]"
				@click="onDayClick(cell)"
			>
				{{ cell.date.getDate() }}
			</button>
		</div>
	</div>
</template>

<style module>
.calendar {
	--calendar-bg: #ffffff;
	--calendar-border: #e5e7eb;
	--calendar-text: #111827;
	--calendar-muted: #6b7280;
	--calendar-blue: #60a5f6;
	background: var(--calendar-bg);
	border: 1px solid #dcdfe3;
	border-radius: 6px;
	padding: 8px;
	width: 240px;
}

.calendar__header {
	display: grid;
	grid-template-columns: 24px 1fr 24px;
	align-items: center;
	margin-bottom: 6px;
}

.calendar__title {
	justify-self: center;
	font-weight: 500;
	color: var(--calendar-text);
	font-size: 14px;
}

.calendar__nav {
	appearance: none;
	border: 1px solid #dcdfe3;
	background: #fff;
	color: #111;
	border-radius: 4px;
	width: 24px;
	height: 24px;
	line-height: 1;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	cursor: pointer;
}

.calendar__nav:hover {
	background: #f5f5f5;
}

.calendar__weekdays {
	display: grid;
	grid-template-columns: repeat(7, 1fr);
	gap: 2px;
	margin: 6px 0;
}

.calendar__weekday {
	text-align: center;
	font-size: 11px;
	color: var(--calendar-muted);
	padding: 2px 0;
	user-select: none;
}

.calendar__grid {
	display: grid;
	grid-template-columns: repeat(7, 1fr);
	gap: 2px;
}

.calendar__day {
	appearance: none;
	border: 1px solid transparent;
	background: #fff;
	border-radius: 4px;
	padding: 6px 0;
	text-align: center;
	cursor: pointer;
	color: var(--calendar-text);
	font-size: 13px;
}

.is-outside {
	opacity: 0.55;
}

.is-today:not(.is-selected) {
	border-color: var(--calendar-blue);
}

.is-selected {
	background: transparent;
	border-color: var(--calendar-blue);
	color: var(--calendar-text);
}

.calendar__day:not(.is-selected):hover {
	background: transparent;
	border-color: #93c5fd;
}

.is-selected:hover {
	background: transparent;
	border-color: var(--calendar-blue);
}

.is-focused {
	box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.35) inset;
}
</style> 