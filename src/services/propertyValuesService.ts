import { PropertyValues } from '../data/propertyValues';
import { ApiService } from './apiService';

export class PropertyValuesService extends ApiService {
    public getForRegions(): Promise<PropertyValues> {
        return this.makeGetRequest('/region-property-values');
    }

    public getForDepartments(regionId: string): Promise<PropertyValues> {
        return this.makeGetRequest(`/regions/${regionId}/department-property-values`);
    }

    public getForTowns(departmentId: string): Promise<PropertyValues> {
        return this.makeGetRequest(`/departments/${departmentId}/town-property-values`);
    }

    public getForSections(townId: string): Promise<PropertyValues> {
        return this.makeGetRequest(`/towns/${townId}/section-property-values`);
    }
}
