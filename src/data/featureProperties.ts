import { PropertyType } from './propertyType';

export interface SelectedFeature {
    country: CountryProperties | null;
    region: RegionProperties | null;
    department: DepartmentProperties | null;
    town: TownProperties | null;
    section: SectionProperties | null;
}

export interface MapBoxProperties {
    id: string;
    name: string;
    averageValues: string;
    postCode?: string;
}

export interface AverageValueProperties {
    averageValues: Record<PropertyType, number> | null;
    averageValuesByYear: Record<PropertyType, Record<number, number> | undefined> | null;
    valueStats: [number, number, number] | null;
}

export interface CountryProperties extends AverageValueProperties {
    name: string;
}

export interface RegionProperties extends AverageValueProperties {
    id: string;
    name: string;
}

export interface DepartmentProperties extends AverageValueProperties {
    id: string;
    name: string;
}

export interface TownProperties extends AverageValueProperties {
    id: string;
    name: string;
    postCode: string;
}

export interface SectionProperties extends AverageValueProperties {
    id: string;
}

export interface SaleProperties {
    date: Date;
    streetNumber: number;
    streetNumberSuffix: string;
    streetName: string;
    postCode: number;
    type: PropertyType;
    buildingSurfaceArea: number;
    landSurfaceArea: number;
    roomCount: number;
    value: number;
}
