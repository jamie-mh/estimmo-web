import { FeatureCollection, Geometry } from 'geojson';

import
{
    DepartmentProperties, RegionProperties, SectionProperties, TownProperties,
} from '../data/featureProperties';
import { ApiService } from './apiService';

export class CadastreService extends ApiService {
    public getDepartments(regionId: string): Promise<FeatureCollection<Geometry, DepartmentProperties>> {
        return this.makeGetRequest(`/regions/${regionId}/departments`);
    }

    public getRegions(): Promise<FeatureCollection<Geometry, RegionProperties>> {
        return this.makeGetRequest('/regions');
    }

    public getSections(townId: string): Promise<FeatureCollection<Geometry, SectionProperties>> {
        return this.makeGetRequest(`/towns/${townId}/sections`);
    }

    public getTowns(departmentId: string): Promise<FeatureCollection<Geometry, TownProperties>> {
        return this.makeGetRequest(`/departments/${departmentId}/towns`);
    }
}
