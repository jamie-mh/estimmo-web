import axios from "axios";
import {FeatureCollection} from "geojson";
import {constants} from "../constants";


async function fetchFeatureCollection(path: string): Promise<FeatureCollection> {
    return new Promise<FeatureCollection>((resolve, reject) => {
        axios.get(constants.ApiUrl + path).then(async response => {
            resolve(response.data as FeatureCollection);
        }).catch(err => {
            reject(err);
        });
    });
}

export async function getRegions(): Promise<FeatureCollection> {
    return fetchFeatureCollection("/regions");
}

export async function getDepartments(regionId: string): Promise<FeatureCollection> {
    return fetchFeatureCollection("/regions/" + regionId + "/departments");
}

export async function getTowns(departmentId: string): Promise<FeatureCollection> {
    return fetchFeatureCollection("/departments/" + departmentId + "/towns");
}
