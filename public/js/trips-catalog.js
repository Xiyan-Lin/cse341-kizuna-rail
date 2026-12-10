const fetchTrips = async (options = {}, fetcher = fetch) => {
    const params = new URLSearchParams({ page: String(options.page ?? 1), limit: String(options.limit ?? 10) });
    for (const key of ['q', 'region', 'season']) {
        if (options[key] && (key === 'q' || options[key] !== 'all')) params.set(key, options[key]);
    }
    const response = await fetcher('/api/trips?' + params.toString());
    if (!response.ok) throw new Error(`Trips request failed (${response.status})`);
    const payload = await response.json();
    if (!Array.isArray(payload.data) || !payload.pagination ||
        !Number.isInteger(payload.pagination.totalItems) ||
        !Number.isInteger(payload.pagination.totalPages) ||
        !Number.isInteger(payload.pagination.page) ||
        typeof payload.pagination.hasNextPage !== 'boolean' ||
        typeof payload.pagination.hasPreviousPage !== 'boolean') throw new Error('Invalid trips response');
    return payload;
};
const renderTrips = (trips, list, template) => {
    const fragment = document.createDocumentFragment();
    for (const trip of trips) {
        const card = template.content.cloneNode(true);
        const field = (name) => card.querySelector(`[data-field="${name}"]`);
        for (const name of ['name', 'region', 'startStation', 'endStation', 'duration', 'description']) {
            field(name).textContent = trip[name] || '';
        }
        field('distance').textContent = `${trip.distance} km`;
        const season = field('bestSeason');
        season.textContent = `Best in ${trip.bestSeason}`;
        if (/^[a-z-]+$/i.test(trip.bestSeason)) season.classList.add(`season-${trip.bestSeason}`);
        if (/^[a-z-]+$/i.test(trip.region)) card.querySelector('.route-card').classList.add(trip.region);
        for (const highlight of trip.highlights || []) {
            const tag = document.createElement('span');
            tag.className = 'highlight-tag';
            tag.textContent = highlight;
            field('highlights').appendChild(tag);
        }
        field('details').href = `/trips/${encodeURIComponent(trip.id)}`;
        fragment.appendChild(card);
    }
    list.replaceChildren(fragment);
};

const initTripsCatalog = () => {
    const list = document.getElementById('trips-list');
    const template = document.getElementById('trip-card-template');
    if (!list || !template) return;
    const loading = document.getElementById('trips-loading');
    const errorMessage = document.getElementById('trips-error');
    const empty = document.getElementById('trips-empty');
    const previous = document.getElementById('trips-previous');
    const next = document.getElementById('trips-next');
    const summary = document.getElementById('trips-page-summary');
    const form = document.getElementById('trip-search-form');
    const keyword = document.getElementById('trip-keyword');
    const region = document.getElementById('trip-region-filter');
    const season = document.getElementById('trip-season-filter');
    let criteria = {};
    let page = 1;
    let requestId = 0;
    const load = async (requestedPage) => {
        const id = ++requestId;
        loading.hidden = false;
        errorMessage.hidden = true;
        empty.hidden = true;
        previous.disabled = true;
        next.disabled = true;
        try {
            const { data, pagination } = await fetchTrips({ page: requestedPage, limit: 10, ...criteria });
            if (id !== requestId) return;
            page = pagination.page;
            renderTrips(data, list, template);
            empty.hidden = data.length !== 0;
            summary.textContent = `Page ${pagination.totalPages ? page : 0} of ${pagination.totalPages} — ${pagination.totalItems} trips`;
            previous.disabled = !pagination.hasPreviousPage;
            next.disabled = !pagination.hasNextPage;
        } catch (error) {
            if (id !== requestId) return;
            list.replaceChildren();
            summary.textContent = '';
            errorMessage.hidden = false;
            errorMessage.textContent = 'Unable to load trips. Please refresh and try again.';
        } finally {
            if (id === requestId) loading.hidden = true;
        }
    };
    previous.addEventListener('click', () => load(page - 1));
    next.addEventListener('click', () => load(page + 1));
    const applyFilters = () => {
        criteria = { q: keyword.value.trim(), region: region.value, season: season.value };
        load(1);
    };
    form.addEventListener('submit', event => {
        event.preventDefault();
        applyFilters();
    });
    region.addEventListener('change', applyFilters);
    season.addEventListener('change', applyFilters);
    document.getElementById('trip-clear').addEventListener('click', () => {
        form.reset();
        applyFilters();
    });
    load(1);
};
if (typeof document !== 'undefined') initTripsCatalog();
export { fetchTrips };
