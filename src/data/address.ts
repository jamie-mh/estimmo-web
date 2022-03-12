import { Coordinates } from "./coordinates";

export interface Address {
    id: string;
    name: string;
    postCode: string;
    coordinates: Coordinates;
}
