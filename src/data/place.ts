import { Geometry } from 'geojson';
import { PlaceType } from './placeType';

export interface Place<T extends Geometry> {
    type: PlaceType;
    id: string;
    name: string;
    shortName: string;
    postCode: string | null;
    parent: Place<Geometry> | null;
    geometry: T | null;
}
