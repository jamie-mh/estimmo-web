import axios from 'axios';
import { FeatureCollection, Point } from 'geojson';

import { constants } from '../constants';
import { AddressProperties } from '../data/addressProperties';

export class AddressService {
    public async searchAddress(address: string, limit: number = 5): Promise<FeatureCollection<Point, AddressProperties>> {
        const response = await axios.get<FeatureCollection<Point, AddressProperties>>(`${constants.AddressApiUrl}/search`, {
            params: {
                q: address,
                limit,
                type: 'housenumber',
            },
        });

        return response.data;
    }

    public async searchPosition(latitude: number, longitude: number): Promise<FeatureCollection<Point, AddressProperties>> {
        const response = await axios.get<FeatureCollection<Point, AddressProperties>>(`${constants.AddressApiUrl}/reverse`, {
            params: {
                lat: latitude,
                lon: longitude,
            },
        });

        return response.data;
    }
}
