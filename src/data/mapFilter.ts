import { PropertyType } from './propertyType';

export interface MapFilter {
    type: PropertyType | null;
    year: number | null;
}
