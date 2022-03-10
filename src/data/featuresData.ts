import { FeatureCollection, Geometry } from 'geojson';

import { PropertyType } from './propertyType';

export interface FeaturesData<T> {
    averageValues: Record<PropertyType, number>;
    averageValuesByYear: Record<PropertyType, Record<number, number> | undefined>;
    geojson: FeatureCollection<Geometry, T>;
}
