let count = 0
export const uid = (prefix = 'e') => prefix + Date.now().toString(36) + (count++).toString(36)
