import Trip from './schemas/trips.js';
export const getTripById = async (id) => Trip.findOne({ id }, { _id: 0 }).lean();
export const getPaginatedTrips = async ({ page, limit, sort, order, filter = {} }) => {
    const sortOptions = sort === 'id' ? { id: order } : { [sort]: order, id: 1 };
    const [data, totalItems] = await Promise.all([
        Trip.find(filter, { _id: 0 }).sort(sortOptions).skip((page - 1) * limit).limit(limit).lean(),
        Trip.countDocuments(filter)
    ]);
    return { data, totalItems };
};
