import axios from 'axios';
import { FeatureCollection, Point } from 'geojson';

import { constants } from '../constants';
import { AddressProperties } from '../data/addressProperties';

export class AddressService {
    public async searchAddress(address: string): Promise<FeatureCollection<Point, AddressProperties>> {
        const response = await axios.get<FeatureCollection<Point, AddressProperties>>(`${constants.AddressApiUrl}/search`, {
            params: {
                q: address,
                type: 'housenumber',
            },
        });

        return response.data;
    }
}
