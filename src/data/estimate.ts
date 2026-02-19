import { type Coordinates } from './coordinates';
import { type PropertyType } from './propertyType';

export interface EstimateRequest {
    type: PropertyType;
    coordinates: Coordinates;
    buildingSurfaceArea: number;
    landSurfaceArea: number;
    rooms: number;
}

export interface EstimateResult {
    value: number;
}
