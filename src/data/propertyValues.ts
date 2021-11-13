import { PropertyType } from './propertyType';

export type PropertyValuesByType = {
    [type in PropertyType]: number;
};

export interface PropertyValues {
    [id: string]: PropertyValuesByType;
}
