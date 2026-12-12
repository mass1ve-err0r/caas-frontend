//
// Created by Saadat Baig, 09.12.2026
//

export function format_bytes(value) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
    if (value >= 1024 ** 3) return `${(value / 1024 ** 3).toFixed(2)} GiB`
    if (value >= 1024 ** 2) return `${(value / 1024 ** 2).toFixed(1)} MiB`
    if (value >= 1024) return `${(value / 1024).toFixed(0)} KiB`
    return `${value} B`
}

export function format_limit(value, formatter = String) {
    if (value == null) return '—'
    return value === 'max' ? '∞' : formatter(value)
}

export function function_path(name) {
    return `/admin/functions/${encodeURIComponent(name)}`
}
