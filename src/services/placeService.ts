import { PlaceProperties } from '../data/placeProperties';
import { PlaceType } from '../data/placeType';
import { ApiService } from './apiService';

export class PlaceService extends ApiService {
    public getPlaces(name: string, limit: number = 5): Promise<PlaceProperties[]> {
        return this.makeGetRequest('/places', { name, limit });
    }

    public getPlaceHierarchy(id: string | number, type: PlaceType): Promise<PlaceProperties> {
        return this.makeGetRequest(`/places/${id}`, { type });
    }
}
