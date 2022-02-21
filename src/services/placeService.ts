import { Coordinates } from '../data/coordinates';
import { PlaceProperties } from '../data/placeProperties';
import { PlaceType } from '../data/placeType';
import { ApiService } from './apiService';

export class PlaceService extends ApiService {
    public getPlacesByName(name: string, limit: number = 5): Promise<PlaceProperties[]> {
        return this.makeGetRequest('/places', { name, limit });
    }

    public getPlacesAtCoordinates(coordinates: Coordinates, limit: number = 5): Promise<PlaceProperties[]> {
        return this.makeGetRequest('/places', { latitude: coordinates.latitude, longitude: coordinates.longitude, limit });
    }

    public getPlaceHierarchy(id: string | number, type: PlaceType): Promise<PlaceProperties> {
        return this.makeGetRequest(`/places/${id}`, { type });
    }
}
