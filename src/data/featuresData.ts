import { FeatureCollection, Geometry } from 'geojson';

import { PropertyType } from './propertyType';

export interface FeaturesData<T> {
    averageValues: Record<PropertyType, number>;
    geojson: FeatureCollection<Geometry, T>;
}
