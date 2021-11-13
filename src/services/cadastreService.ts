import { Feature, FeatureCollection } from 'geojson';

import { ApiService } from './apiService';

export class CadastreService extends ApiService {
    public getDepartments(regionId: string): Promise<FeatureCollection> {
        return this.makeGetRequest(`/regions/${regionId}/departments`);
    }

    public getParcels(sectionId: string): Promise<FeatureCollection> {
        return this.makeGetRequest(`/sections/${sectionId}/parcels`);
    }

    public getRegions(): Promise<FeatureCollection> {
        return this.makeGetRequest('/regions');
    }

    public getSections(townId: string): Promise<FeatureCollection> {
        return this.makeGetRequest(`/towns/${townId}/sections`);
    }

    public getTown(townId: string): Promise<Feature> {
        return this.makeGetRequest(`/towns/${townId}`);
    }

    public getTowns(departmentId: string): Promise<FeatureCollection> {
        return this.makeGetRequest(`/departments/${departmentId}/towns`);
    }
}
