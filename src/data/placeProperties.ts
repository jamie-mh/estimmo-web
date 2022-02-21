import { PlaceType } from './placeType';

export interface PlaceProperties {
    type: PlaceType;
    id: string;
    name: string;
    postCode: string | null;
    parent: PlaceProperties | null;
}
