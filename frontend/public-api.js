/* Nishant Enterprises - Public API client v1 */
(function publicClient() {
    'use strict';
    const liveBase = "" /* NE_PUBLIC_API_BASE */;
    const localHosts = ['localhost', '127.0.0.1', '[::1]'];
    const local = localHosts.includes(location.hostname) && location.port === '8000' && location.protocol === 'http:';
    const base = local ? location.origin + '/api' : location.protocol === 'https:' && !localHosts.includes(location.hostname) ? liveBase : '';
    const reads = Object.freeze({ health: 'health', services: 'services', gallery: 'gallery', reviews: 'reviews', settings: 'business-settings' });
    const writes = Object.freeze({ enquiry: 'enquiries', booking: 'bookings', review: 'reviews' });
    const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
    class PublicApiError extends Error {
        constructor(code, message, status = 0) {
            super(message); this.name = 'PublicApiError'; this.code = code; this.status = status;
        }
    }
    async function attempt(route, method, body) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 10000);
        try {
            const options = { method, signal: controller.signal, credentials: 'omit', cache: 'no-store', redirect: 'error', headers: { Accept: 'application/json' } };
            if (method === 'POST') {
                options.headers['Content-Type'] = 'application/json';
                options.body = JSON.stringify(body);
            }
            const response = await fetch(base + '/' + route, options);
            if (!response.ok) {
                const status = response.status;
                throw new PublicApiError('http', status === 429 ? 'Too many requests. Please wait and try again.' : status >= 500 ? 'The service is temporarily unavailable.' : 'The request could not be completed.', status);
            }
            if (!/application\/json\b/i.test(response.headers.get('content-type') || '')) {
                throw new PublicApiError('invalid-response', 'The server returned an unexpected response.');
            }
            let data;
            try { data = await response.json(); }
            catch (err) {
                if (controller.signal.aborted) throw err;
                throw new PublicApiError('invalid-response', 'The server returned invalid JSON.');
            }
            if (!data || data.success !== true) throw new PublicApiError('invalid-response', 'The server did not confirm success.');
            return data;
        } catch (err) {
            if (err instanceof PublicApiError) throw err;
            throw new PublicApiError(controller.signal.aborted ? 'timeout' : 'network', controller.signal.aborted ? 'The request timed out.' : 'Unable to connect to the service.');
        } finally { clearTimeout(timer); }
    }
    async function request(route, method, body, onState) {
        const emit = (state, detail = {}) => {
            if (typeof onState === 'function') {
                try { onState(Object.freeze({ state, ...detail })); }
                catch (err) { console.error('Public website state listener failed.'); }
            }
        };
        emit('loading');
        try {
            if (!base) throw new PublicApiError('unconfigured', 'Online services are not configured yet.');
            let result;
            try { result = await attempt(route, method, body); }
            catch (err) {
                const retryable = ['timeout','network'].includes(err.code) || [502,503,504].includes(err.status);
                if (method !== 'GET' || !retryable) throw err;
                emit('retrying');
                await new Promise(resolve => setTimeout(resolve, 500));
                result = await attempt(route, method, body);
            }
            const list = ['services', 'gallery', 'reviews'].includes(route);
            if (method === 'GET' && route !== 'health' &&
                (list ? !Array.isArray(result.data) : !result.data || typeof result.data !== 'object' || Array.isArray(result.data))) {
                throw new PublicApiError('invalid-response', 'The server returned unexpected data.');
            }
            emit(method === 'GET' && Array.isArray(result.data) && result.data.length === 0 ? 'empty' : 'success', { result });
            return result;
        } catch (err) {
            emit('error', { error: err });
            throw err;
        }
    }
    const read = (key, options = {}) => {
        if (!own(reads, key)) return Promise.reject(new PublicApiError('invalid-request','Unknown public resource.'));
        return request(reads[key], 'GET', undefined, options.onState);
    };
    const service = (slug, options = {}) => {
        if (typeof slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return Promise.reject(new PublicApiError('invalid-request','Invalid service.'));
        return request('services/' + encodeURIComponent(slug), 'GET', undefined, options.onState);
    };
    function submit(key, body, options = {}) {
        if (!own(writes, key) || !body || typeof body !== 'object' || Array.isArray(body)) return Promise.reject(new PublicApiError('invalid-request','Invalid submission.'));
        // POST never retries automatically: a server may have saved it before losing the response.
        return request(writes[key], 'POST', body, options.onState);
    }
    window.NEPublicApi = Object.freeze({ enabled: Boolean(base), environment: local ? 'development' : base ? 'production' : 'unconfigured', read, service, submit });
})();
