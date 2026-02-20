export const PropertyType = {
    ALL: 0,
    HOUSE: 1,
    APARTMENT: 2,
} as const;

export type PropertyType = (typeof PropertyType)[keyof typeof PropertyType];
