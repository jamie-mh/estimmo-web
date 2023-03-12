import { Point } from 'geojson';

import { ApiService } from './apiService';
import { Place } from '../data/place';

export class AddressService extends ApiService {
    public async searchAddress(name: string, limit: number = 5): Promise<Place<Point>[]> {
        return this.makeGetRequest('/addresses', {
            name,
            limit,
        });
    }

    public async searchPosition(latitude: number, longitude: number): Promise<Place<Point>[]> {
        return this.makeGetRequest('/addresses', {
            latitude,
            longitude,
        });
    }
}
