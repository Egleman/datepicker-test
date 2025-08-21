export const toIsoDateString = (date: Date): string => {
	const y = date.getFullYear()
	const m = String(date.getMonth() + 1).padStart(2, '0')
	const d = String(date.getDate()).padStart(2, '0')
	return `${y}-${m}-${d}`
}

export const normalizeToMidday = (date: Date): Date => {
	const clone = new Date(date)
	clone.setHours(12, 0, 0, 0)
	return clone
}

export const isParsableIsoDate = (value: string | undefined): value is string => {
	if (!value) return false
	return /^\d{4}-\d{2}-\d{2}$/.test(value)
}

export const parseIsoToDate = (value?: string): Date => {
	if (isParsableIsoDate(value)) {
		const [y, m, d] = value.split('-').map(Number)
		return normalizeToMidday(new Date(y, m - 1, d))
	}
	return normalizeToMidday(new Date())
}

export const addDays = (date: Date, days: number): Date => {
	const next = new Date(date)
	next.setDate(next.getDate() + days)
	return normalizeToMidday(next)
} 