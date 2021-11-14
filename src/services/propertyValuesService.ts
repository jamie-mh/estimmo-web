import { PropertyType } from '../data/propertyType';
import { PropertyValues } from '../data/propertyValues';
import { ApiService } from './apiService';

export class PropertyValuesService extends ApiService {
    public getForRegions(type: PropertyType): Promise<PropertyValues> {
        return this.makeGetRequest(`/region-property-values?type=${type.valueOf()}`);
    }

    public getForDepartments(regionId: string, type: PropertyType): Promise<PropertyValues> {
        return this.makeGetRequest(`/regions/${regionId}/department-property-values?type=${type.valueOf()}`);
    }

    public getForTowns(departmentId: string, type: PropertyType): Promise<PropertyValues> {
        return this.makeGetRequest(`/departments/${departmentId}/town-property-values?type=${type.valueOf()}`);
    }

    public getForSections(townId: string, type: PropertyType): Promise<PropertyValues> {
        return this.makeGetRequest(`/towns/${townId}/section-property-values?type=${type.valueOf()}`);
    }
}
