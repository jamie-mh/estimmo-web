import { Coordinates } from './coordinates';

export interface AddressLike {
    id: string;
    name: string;
    postCode: string;
    coordinates: Coordinates;
}
