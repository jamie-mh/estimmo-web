import { type FeatureCollection, type Geometry } from 'geojson';

import { type PropertyType } from './propertyType';

export interface FeaturesData<T> {
    medianValues: Record<PropertyType, number>;
    medianValuesByYear: Record<PropertyType, Record<number, number>>;
    geojson: FeatureCollection<Geometry, T>;
}
