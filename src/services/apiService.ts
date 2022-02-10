import axios from 'axios';

import { constants } from '../constants';

export abstract class ApiService {
    protected async makeGetRequest<T>(path: string): Promise<T> {
        const response = await axios.get<T>(constants.ApiUrl + path);
        return response.data;
    }

    protected async makePostRequest<T, U>(path: string, data: U): Promise<T> {
        const response = await axios.post(constants.ApiUrl + path, data);
        return response.data as T;
    }
}
