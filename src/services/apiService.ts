import axios from 'axios';

import { constants } from '../constants';

export abstract class ApiService {
    protected async makeGetRequest<T>(path: string): Promise<T> {
        const response = await axios.get<T>(constants.ApiUrl + path);
        return response.data;
    }
}
