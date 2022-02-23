import { FeatureCollection, Geometry } from 'geojson';

import
{
    DepartmentProperties, RegionProperties, SaleProperties, SectionProperties, TownProperties,
} from '../data/featureProperties';
import { FeaturesData } from '../data/featuresData';
import { ApiService } from './apiService';

export class CadastreService extends ApiService {
    public getDepartments(regionId: string): Promise<FeaturesData<DepartmentProperties>> {
        return this.makeGetRequest(`/regions/${regionId}/departments`);
    }

    public getRegions(): Promise<FeaturesData<RegionProperties>> {
        return this.makeGetRequest('/regions');
    }

    public getSections(townId: string): Promise<FeaturesData<SectionProperties>> {
        return this.makeGetRequest(`/towns/${townId}/sections`);
    }

    public getTowns(departmentId: string): Promise<FeaturesData<TownProperties>> {
        return this.makeGetRequest(`/departments/${departmentId}/towns`);
    }

    public getSales(sectionId: string): Promise<FeatureCollection<Geometry, SaleProperties>> {
        return this.makeGetRequest(`/sections/${sectionId}/property-sales`);
    }
}
