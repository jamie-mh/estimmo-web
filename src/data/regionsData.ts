import { FeatureCollection, Geometry } from 'geojson';
import { RegionProperties } from './featureProperties';


export interface RegionsData {
    averageValues: {
        [id: string]: number;
    } | null;
    geojson: FeatureCollection<Geometry, RegionProperties>;
}
