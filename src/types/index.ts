export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6

export type CalendarCell = {
	date: Date
	inCurrentMonth: boolean
	isToday: boolean
	isSelected: boolean
	isFocused: boolean
}

export type CalendarEmits = {
	(e: 'select', value: string): void
}

export type DatePickerEmits = {
	(e: 'select', value: string): void
	(e: 'open'): void
	(e: 'close'): void
} 