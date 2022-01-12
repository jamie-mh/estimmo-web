export interface AverageValueProperties {
    averageValue: number;
}

export interface RegionProperties extends AverageValueProperties {
    id: string;
    name: string;
}

export interface DepartmentProperties extends AverageValueProperties {
    id: string;
    regionId: string;
    name: string;
}

export interface TownProperties extends AverageValueProperties {
    id: string;
    name: string;
}

export interface SectionProperties extends AverageValueProperties {
    id: string;
}
