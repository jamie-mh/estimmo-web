import { PlaceType } from './placeType';

export interface Place {
    type: PlaceType;
    id: string;
    name: string;
    shortName: string;
    postCode: string | null;
    parent: Place | null;
}
