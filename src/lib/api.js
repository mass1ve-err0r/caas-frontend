//
// Created by Saadat Baig, 09.12.2026
//

export class ApiError extends Error {
    constructor(status, message) {
        super(message)
        this.status = status
    }
}

export async function api_request(path, { method = 'GET', body, csrf_token, headers = {}, signal } = {}) {
    const request_headers = new Headers(headers)
    request_headers.set('Accept', 'application/json')
    if (body instanceof FormData) {
        request_headers.delete('Content-Type')
    } else if (body !== undefined) {
        request_headers.set('Content-Type', 'application/json')
    }
    if (csrf_token) {
        request_headers.set('X-CSRF-Token', csrf_token)
    }

    const response = await fetch(path, {
        method,
        headers: request_headers,
        body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body),
        credentials: 'same-origin',
        cache: 'no-store',
        signal
    })

    if (response.status === 204) {
        return null
    }

    const data = await response.json().catch(() => null)
    if (!response.ok) {
        throw new ApiError(response.status, data?.error || `HTTP ${response.status}`)
    }
    if (data === null) {
        throw new ApiError(response.status, 'Invalid API response')
    }
    return data
}
