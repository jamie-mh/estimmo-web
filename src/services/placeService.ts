import { Geometry } from 'geojson';

import { ApiService } from './apiService';
import { Coordinates } from '../data/coordinates';
import { Place } from '../data/place';
import { PlaceType } from '../data/placeType';

export class PlaceService extends ApiService {
    public getPlacesByName(name: string, limit: number = 5): Promise<Place<Geometry>[]> {
        return this.makeGetRequest('/places', { name, limit });
    }

    public getPlacesAtCoordinates(coordinates: Coordinates, limit: number = 5): Promise<Place<Geometry>[]> {
        return this.makeGetRequest('/places', { latitude: coordinates.latitude, longitude: coordinates.longitude, limit });
    }

    public getPlaceHierarchy(id: string | number, type: PlaceType): Promise<Place<Geometry>> {
        return this.makeGetRequest(`/places/${id}`, { type });
    }
}
