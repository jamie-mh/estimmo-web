import { AddressLike } from '../data/addressLike';
import { ApiService } from './apiService';

export class AddressService extends ApiService {
    public async searchAddress(name: string, limit: number = 5): Promise<AddressLike[]> {
        return this.makeGetRequest('/addresses', {
            name,
            limit,
        });
    }

    public async searchPosition(latitude: number, longitude: number): Promise<AddressLike[]> {
        return this.makeGetRequest('/addresses', {
            latitude,
            longitude,
        });
    }

    public async getAddress(id: string): Promise<AddressLike> {
        return this.makeGetRequest(`/addresses/${id}`);
    }
}
