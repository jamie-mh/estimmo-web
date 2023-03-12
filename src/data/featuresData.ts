import { FeatureCollection, Geometry } from 'geojson';

import { PropertyType } from './propertyType';

export interface FeaturesData<T> {
    medianValues: Record<PropertyType, number>;
    medianValuesByYear: Record<PropertyType, Record<number, number> | undefined>;
    geojson: FeatureCollection<Geometry, T>;
}
