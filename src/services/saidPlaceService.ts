import { ApiService } from './apiService';
import { AddressLike } from '../data/addressLike';

export class SaidPlaceService extends ApiService {
    public async getSaidPlace(id: string): Promise<AddressLike> {
        return this.makeGetRequest(`/said-places/${id}`);
    }
}
