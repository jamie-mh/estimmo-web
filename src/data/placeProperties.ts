import { PlaceType } from './placeType';

export interface PlaceProperties {
    type: PlaceType;
    id: string;
    name: string;
    shortName: string;
    postCode: string | null;
    parent: PlaceProperties | null;
}
