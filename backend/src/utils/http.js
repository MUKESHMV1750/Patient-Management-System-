export const ok = (res, data, message = 'Success', status = 200) => res.status(status).json({ success: true, message, data });
export const fail = (res, message, status = 400) => res.status(status).json({ success: false, message });
export function asyncHandler(fn) { return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next); }
