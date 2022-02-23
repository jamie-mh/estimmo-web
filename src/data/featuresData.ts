import { FeatureCollection, Geometry } from 'geojson';

export interface FeaturesData<T> {
    averageValues: {
        [id: string]: number;
    };
    geojson: FeatureCollection<Geometry, T>;
}
