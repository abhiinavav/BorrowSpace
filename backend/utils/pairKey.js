// One key per pair of users, whichever way round they are given.
export const pairKey = (a, b) => [String(a), String(b)].sort().join(":");
