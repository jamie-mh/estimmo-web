import axios from "axios";
import {Feature, FeatureCollection} from "geojson";
import {constants} from "../constants";


async function getResponse<T>(path: string): Promise<T> {
    let response = await axios.get<T>(constants.ApiUrl + path);
    return response.data;
}

export async function getRegions(): Promise<FeatureCollection> {
    return getResponse("/regions");
}

export async function getDepartments(regionId: string): Promise<FeatureCollection> {
    return getResponse("/regions/" + regionId + "/departments");
}

export async function getTowns(departmentId: string): Promise<FeatureCollection> {
    return getResponse("/departments/" + departmentId + "/towns");
}

export async function getTown(townId: string): Promise<Feature> {
    return getResponse("/towns/" + townId);
}

export async function getSections(townId: string): Promise<FeatureCollection> {
    return getResponse("/towns/" + townId + "/sections");
}

export async function getParcels(sectionId: string): Promise<FeatureCollection> {
    return getResponse("/sections/" + sectionId + "/parcels");
}
