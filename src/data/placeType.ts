export const PlaceType = {
    REGION: 1,
    DEPARTMENT: 2,
    TOWN: 3,
    SECTION: 4,
    STREET: 5,
    SAID_PLACE: 6,
    ADDRESS: 7,
} as const;

export type PlaceType = (typeof PlaceType)[keyof typeof PlaceType];
