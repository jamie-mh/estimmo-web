import { AddressLike } from '../data/addressLike';
import { ApiService } from './apiService';

export class SaidPlaceService extends ApiService {
    public async getSaidPlace(id: string): Promise<AddressLike> {
        return this.makeGetRequest(`/said-places/${id}`);
    }
}
