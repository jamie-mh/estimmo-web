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
    medianValues: string;
    postCode?: string;
}

export interface MedianValueProperties {
    medianValues: Record<PropertyType, number> | null;
    medianValuesByYear: Record<PropertyType, Record<number, number> | undefined> | null;
    valueStats: [number, number, number] | null;
}

export interface CountryProperties extends MedianValueProperties {
    name: string;
}

export interface RegionProperties extends MedianValueProperties {
    id: string;
    name: string;
}

export interface DepartmentProperties extends MedianValueProperties {
    id: string;
    name: string;
}

export interface TownProperties extends MedianValueProperties {
    id: string;
    name: string;
    postCode: string;
}

export interface SectionProperties extends MedianValueProperties {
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
