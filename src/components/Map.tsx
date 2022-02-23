import bbox from '@turf/bbox';
import {
    BBox, FeatureCollection, Geometry, Point,
} from 'geojson';
import mapbox, {
    AnySourceImpl, GeoJSONSource, LngLatBoundsLike, LngLatLike, Popup,
} from 'mapbox-gl';
import React from 'react';
import 'mapbox-gl/dist/mapbox-gl.css';
import './Map.scss';

import { constants } from '../constants';
import { EstimateRequest } from '../data/estimate';
import {
    AverageValueProperties,
    DepartmentProperties,
    MapBoxProperties,
    SectionProperties,
    SelectedFeature,
    TownProperties,
} from '../data/featureProperties';
import { PlaceProperties } from '../data/placeProperties';
import { PlaceType } from '../data/placeType';
import { CadastreService } from '../services/cadastreService';
import { EstimateService } from '../services/estimateService';
import { PlaceService } from '../services/placeService';
import { formatDate } from '../utils/date.utils';

mapbox.accessToken = constants.MapboxPublicToken;

interface MapProps {
    handleSelectedFeatureChange: (selectedFeatures: SelectedFeature) => void;
}

interface MapState extends SelectedFeature {
    regionsBounds: LngLatBoundsLike;
    departmentsBounds: LngLatBoundsLike | null;
    townsBounds: LngLatBoundsLike | null;

    hoveredFeatureIds: {
        [sourceId: string]: number | null;
    };
    onLayerClickHandlers: {
        [layerId: string]: ((event: MapClickEvent) => void) | null;
    };
}

type MapClickEvent = mapbox.MapMouseEvent & {
    features?: mapbox.MapboxGeoJSONFeature[] | undefined;
} & mapbox.EventData;

export default class Map extends React.Component<MapProps, MapState> {
    private numberFormat = new Intl.NumberFormat('fr-FR');
    private map: mapbox.Map | null = null;
    private readonly mapElement: React.RefObject<HTMLDivElement>;
    private readonly cadastreService: CadastreService;
    private readonly placeService: PlaceService;
    private readonly estimateService: EstimateService;

    public constructor(props: MapProps) {
        super(props);
        this.state = {
            country: null,
            region: null,
            department: null,
            town: null,
            section: null,

            regionsBounds: [[-5.92, 40.88], [10.91, 52.0]],
            departmentsBounds: null,
            townsBounds: null,

            hoveredFeatureIds: {},
            onLayerClickHandlers: {},
        };

        this.mapElement = React.createRef();
        this.cadastreService = new CadastreService();
        this.placeService = new PlaceService();
        this.estimateService = new EstimateService();
    }

    public componentDidMount(): void {
        if (!this.mapElement.current) {
            return;
        }

        const { regionsBounds } = this.state;

        this.map = new mapbox.Map({
            container: this.mapElement.current,
            style: 'mapbox://styles/jamiemh/ckzd02xxi005414p975hwdbkh',
            bounds: regionsBounds,
        });

        this.map.on('load', (event: mapbox.MapboxEvent) => {
            this.map?.loadImage(
                'marker-house.png',
                (error, image) => {
                    if (!image) {
                        return;
                    }

                    this.map?.addImage('marker-house', image);
                },
            );

            this.map?.loadImage(
                'marker-apartment.png',
                (error, image) => {
                    if (!image) {
                        return;
                    }

                    this.map?.addImage('marker-apartment', image);
                },
            );

            event.target.resize();

            (async (): Promise<void> => {
                await this.loadRegions();
            })().catch((err) => {
                // eslint-disable-next-line no-console
                console.log(err);
            });
        });
    }

    public render(): React.ReactElement {
        return (
            <div ref={this.mapElement} id="map" />
        );
    }

    private addOutlineLayer(id: string): void {
        if (!this.map) {
            return;
        }

        this.map.addLayer({
            id: `${id}-outline`,
            type: 'line',
            source: id,
            layout: {},
            paint: {
                'line-color': '#171717',
                'line-opacity': 0.6,
                'line-width': 2,
            },
        });
    }

    private addClickableLayer(id: string, handler: (event: MapClickEvent) => void): void {
        if (!this.map) {
            return;
        }

        const clickableId = `${id}-clickable`;

        this.map.addLayer({
            id: clickableId,
            type: 'fill',
            source: id,
            layout: {},
            paint: {
                'fill-color': '#171717',
                'fill-opacity': [
                    'case',
                    ['boolean', ['feature-state', 'hover'], false],
                    0.2,
                    0.0,
                ],
            },
        });

        this.map.on('click', clickableId, handler);
        const { onLayerClickHandlers } = this.state;
        onLayerClickHandlers[clickableId] = handler;
        this.setState({ onLayerClickHandlers });

        this.map.on('mousemove', clickableId, (e) => {
            e.target.getCanvas().style.cursor = 'pointer';
            const hoveredFeatureId = e.features?.[0].id;

            if (!hoveredFeatureId) {
                return;
            }

            const { hoveredFeatureIds } = this.state;
            const currentHoveredFeatureId = hoveredFeatureIds[id];

            if (currentHoveredFeatureId) {
                e.target.setFeatureState({
                    source: id,
                    id: currentHoveredFeatureId,
                }, {
                    hover: false,
                });
            }

            e.target.setFeatureState({
                source: id,
                id: hoveredFeatureId,
            }, {
                hover: true,
            });

            hoveredFeatureIds[id] = hoveredFeatureId as number | null;
            this.setState({ hoveredFeatureIds });
        });

        this.map.on('mouseleave', clickableId, (e) => {
            e.target.getCanvas().style.cursor = '';

            const { hoveredFeatureIds } = this.state;
            const currentHoveredFeatureId = hoveredFeatureIds[id];

            if (!currentHoveredFeatureId) {
                return;
            }

            e.target.setFeatureState({
                source: id,
                id: currentHoveredFeatureId,
            }, {
                hover: false,
            });

            hoveredFeatureIds[id] = null;
            this.setState({ hoveredFeatureIds });
        });
    }

    private addPropertyValuesLayer(id: string, min: number, max: number, avg: number): void {
        if (!this.map) {
            return;
        }

        this.map.addLayer({
            id,
            type: 'fill',
            source: id,
            layout: {},
            paint: {
                'fill-color': [
                    'interpolate',
                    ['linear'],
                    [
                        'case',
                        ['has', '1', ['get', 'averageValues']],
                        ['get', '1', ['get', 'averageValues']],
                        -1,
                    ],
                    -1,
                    '#000000',
                    min,
                    '#00ff00',
                    avg,
                    '#ff7f00',
                    max,
                    '#ff0000',
                ],
                'fill-opacity': 0.4,
            },
        });
    }

    private getMinMaxAveragePropertyValues(
        collection: FeatureCollection<Geometry, AverageValueProperties>,
        type: string = '1',
    ): [number, number, number] {
        let min = -1;
        let max = -1;
        let sum = 0;
        let count = 0;

        for (const feature of collection.features) {
            if (!feature.properties.averageValues || !feature.properties.averageValues[type]) {
                continue;
            }

            const value = feature.properties.averageValues[type];

            count += 1;
            sum += value;

            if (min === -1 || value < min) {
                min = value;
            }

            if (value > max) {
                max = value;
            }
        }

        if (count === 0) {
            return [0, 0, 0];
        }

        const average = sum / count;

        return [min, max, average];
    }

    private clearLayerAndSource(id: string): void {
        if (!this.map) {
            return;
        }

        const clickableId = `${id}-clickable`;
        const outlineId = `${id}-outline`;

        if (this.map.getLayer(clickableId) as mapbox.AnyLayer | undefined) {
            const { onLayerClickHandlers } = this.state;
            const handler = onLayerClickHandlers[clickableId];

            if (handler) {
                this.map.off('click', clickableId, handler);
            }

            this.map.removeLayer(clickableId);
        }

        if (this.map.getLayer(outlineId) as mapbox.AnyLayer | undefined) {
            this.map.removeLayer(outlineId);
        }

        if (this.map.getLayer(id) as mapbox.AnyLayer | undefined) {
            this.map.removeLayer(id);
        }

        const source = this.map.getSource(id) as AnySourceImpl | undefined;

        if (source) {
            this.map.removeSource(id);
        }
    }

    private boundingBoxToLatLngBounds(boundingBox: BBox): mapbox.LngLatBoundsLike {
        const [lat1, lon1, lat2, lon2] = boundingBox;

        return [
            [lat1, lon1],
            [lat2, lon2],
        ];
    }

    private fitToBoundingBox(boundingBox: BBox): void {
        if (!this.map) {
            return;
        }

        const latLngBbox = this.boundingBoxToLatLngBounds(boundingBox);
        const windowWidth = window.innerWidth;

        this.map.fitBounds(latLngBbox, {
            padding: {
                top: 20,
                right: (windowWidth >= 1000 ? 400 : 20),
                bottom: (windowWidth < 1000 ? 250 : 20),
                left: 20,
            },
        });
    }

    private async loadRegions(): Promise<void> {
        if (!this.map) {
            return;
        }

        const regionsData = await this.cadastreService.getRegions();

        this.map.addSource('regions', {
            type: 'geojson',
            data: regionsData.geojson,
        });

        const houseMinMaxAverage = this.getMinMaxAveragePropertyValues(regionsData.geojson, '1');
        const appartmentMinMaxAverage = this.getMinMaxAveragePropertyValues(regionsData.geojson, '2');
        const { country } = this.state;

        this.setState({
            country: {
                ...country,
                averageValues: regionsData.averageValues,
                minValues: {
                    1: houseMinMaxAverage[0],
                    2: appartmentMinMaxAverage[0],
                },
                maxValues: {
                    1: houseMinMaxAverage[1],
                    2: appartmentMinMaxAverage[1],
                },
                name: 'France',
            },
        });

        this.addOutlineLayer('regions');
        this.addClickableLayer('regions', this.onRegionClick.bind(this));
        this.addPropertyValuesLayer('regions', houseMinMaxAverage[0], houseMinMaxAverage[1], houseMinMaxAverage[2]);

        const { handleSelectedFeatureChange } = this.props;
        handleSelectedFeatureChange(this.state);
    }

    private onRegionClick(event: MapClickEvent): void {
        if (!this.map) {
            return;
        }

        const feature = event.features?.[0];

        if (!feature) {
            return;
        }

        this.clearLayerAndSource('departments');
        this.clearLayerAndSource('towns');
        this.fitToBoundingBox(bbox(feature.geometry));

        const properties = feature.properties as MapBoxProperties;

        (async (): Promise<void> => {
            const { region } = this.state;

            this.setState({
                region: {
                    ...region,
                    ...properties,
                    averageValues: JSON.parse(properties.averageValues) as AverageValueProperties['averageValues'],
                    minValues: region?.minValues || null,
                    maxValues: region?.maxValues || null,
                },
                department: null,
                town: null,
                section: null,
            });

            this.map?.setFilter('regions-clickable', ['!=', 'id', properties.id]);

            await this.loadDepartments(properties.id);
            this.setLayerVisibility('regions', false);
            this.clearLayerAndSource('sections');
            this.clearLayerAndSource('towns');

            const { handleSelectedFeatureChange } = this.props;
            handleSelectedFeatureChange(this.state);
        })().catch((err) => {
            // eslint-disable-next-line no-console
            console.log(err);
        });
    }

    private async loadDepartments(regionId: string, departments: FeatureCollection<Geometry, DepartmentProperties> | null = null): Promise<void> {
        if (!this.map) {
            return;
        }

        let loadedDepartments;

        if (!departments) {
            loadedDepartments = await this.cadastreService.getDepartments(regionId);
        } else {
            loadedDepartments = departments;
        }

        const existingSource = this.map.getSource('departments') as GeoJSONSource | undefined;

        if (existingSource) {
            this.clearLayerAndSource('departments');
        }

        this.map.addSource('departments', {
            type: 'geojson',
            data: loadedDepartments,
        });

        const houseMinMaxAverage = this.getMinMaxAveragePropertyValues(loadedDepartments, '1');
        const appartmentMinMaxAverage = this.getMinMaxAveragePropertyValues(loadedDepartments, '2');

        const { region } = this.state;

        if (region?.id) {
            this.setState({
                region: {
                    ...region,
                    averageValues: {
                        1: houseMinMaxAverage[2],
                        2: appartmentMinMaxAverage[2],
                    },
                    minValues: {
                        1: houseMinMaxAverage[0],
                        2: appartmentMinMaxAverage[0],
                    },
                    maxValues: {
                        1: houseMinMaxAverage[1],
                        2: appartmentMinMaxAverage[1],
                    },
                },
                departmentsBounds: loadedDepartments.bbox ? this.boundingBoxToLatLngBounds(loadedDepartments.bbox) : null,
            });
        }

        this.addOutlineLayer('departments');
        this.addClickableLayer('departments', this.onDepartmentClick.bind(this));
        this.addPropertyValuesLayer('departments', houseMinMaxAverage[0], houseMinMaxAverage[1], houseMinMaxAverage[2]);
    }

    private onDepartmentClick(event: MapClickEvent): void {
        if (!this.map) {
            return;
        }

        const feature = event.features?.[0];

        if (!feature) {
            return;
        }

        const { department } = this.state;
        const properties = feature.properties as MapBoxProperties;

        if (department?.id === properties.id) {
            return;
        }

        this.fitToBoundingBox(bbox(feature));

        (async (): Promise<void> => {
            if (!this.map) {
                return;
            }

            const { region } = this.state;

            this.setState({
                department: {
                    ...department,
                    ...properties,
                    averageValues: JSON.parse(properties.averageValues) as AverageValueProperties['averageValues'],
                    minValues: region?.minValues || null,
                    maxValues: region?.maxValues || null,
                },
                town: null,
                section: null,
            });

            this.map.setFilter('departments-clickable', ['!=', 'id', properties.id]);

            await this.loadTowns(properties.id);
            this.setLayerVisibility('departments', false);
            this.clearLayerAndSource('sections');

            const { handleSelectedFeatureChange } = this.props;
            handleSelectedFeatureChange(this.state);
        })().catch((err) => {
            // eslint-disable-next-line no-console
            console.log(err);
        });
    }

    private async loadTowns(departmentId: string, towns: FeatureCollection<Geometry, TownProperties> | null = null): Promise<void> {
        if (!this.map) {
            return;
        }

        let loadedTowns;

        if (!towns) {
            loadedTowns = await this.cadastreService.getTowns(departmentId);
        } else {
            loadedTowns = towns;
        }

        const existingSource = this.map.getSource('towns') as GeoJSONSource | undefined;

        if (existingSource) {
            this.clearLayerAndSource('towns');
        }

        this.map.addSource('towns', {
            type: 'geojson',
            data: loadedTowns,
        });

        const houseMinMaxAverage = this.getMinMaxAveragePropertyValues(loadedTowns, '1');
        const appartmentMinMaxAverage = this.getMinMaxAveragePropertyValues(loadedTowns, '2');

        const { department } = this.state;

        if (department?.id) {
            this.setState({
                department: {
                    ...department,
                    averageValues: {
                        1: houseMinMaxAverage[2],
                        2: appartmentMinMaxAverage[2],
                    },
                    minValues: {
                        1: houseMinMaxAverage[0],
                        2: appartmentMinMaxAverage[0],
                    },
                    maxValues: {
                        1: houseMinMaxAverage[1],
                        2: appartmentMinMaxAverage[1],
                    },
                },
                townsBounds: loadedTowns.bbox ? this.boundingBoxToLatLngBounds(loadedTowns.bbox) : null,
            });
        }

        this.addOutlineLayer('towns');
        this.addClickableLayer('towns', this.onTownClick.bind(this));
        this.addPropertyValuesLayer('towns', houseMinMaxAverage[0], houseMinMaxAverage[1], houseMinMaxAverage[2]);
    }

    private onTownClick(event: MapClickEvent): void {
        if (!this.map) {
            return;
        }

        const feature = event.features?.[0];

        if (!feature) {
            return;
        }

        this.fitToBoundingBox(bbox(feature.geometry));
        const properties = feature.properties as MapBoxProperties;

        (async (): Promise<void> => {
            if (!this.map) {
                return;
            }

            const { town } = this.state;

            this.setState({
                town: {
                    ...town,
                    ...properties,
                    averageValues: JSON.parse(properties.averageValues) as AverageValueProperties['averageValues'],
                    minValues: town?.minValues || null,
                    maxValues: town?.maxValues || null,
                    postCode: properties.postCode || '',
                },
                section: null,
            });

            this.map.setFilter('towns-clickable', ['!=', 'id', properties.id]);

            await this.loadSections(properties.id);
            this.setLayerVisibility('towns', false);

            const { handleSelectedFeatureChange } = this.props;
            handleSelectedFeatureChange(this.state);
        })().catch((err) => {
            // eslint-disable-next-line no-console
            console.log(err);
        });
    }

    private async loadSections(townId: string, sections: FeatureCollection<Geometry, SectionProperties> | null = null): Promise<void> {
        if (!this.map) {
            return;
        }

        let loadedSections;

        if (!sections) {
            loadedSections = await this.cadastreService.getSections(townId);
        } else {
            loadedSections = sections;
        }

        const existingSource = this.map.getSource('sections') as GeoJSONSource | undefined;

        if (existingSource) {
            this.clearLayerAndSource('sections');
        }

        this.map.addSource('sections', {
            type: 'geojson',
            data: loadedSections,
        });

        const houseMinMaxAverage = this.getMinMaxAveragePropertyValues(loadedSections, '1');
        const appartmentMinMaxAverage = this.getMinMaxAveragePropertyValues(loadedSections, '2');

        const { town } = this.state;

        if (town?.id) {
            this.setState({
                town: {
                    ...town,
                    averageValues: {
                        1: houseMinMaxAverage[2],
                        2: appartmentMinMaxAverage[2],
                    },
                    minValues: {
                        1: houseMinMaxAverage[0],
                        2: appartmentMinMaxAverage[0],
                    },
                    maxValues: {
                        1: houseMinMaxAverage[1],
                        2: appartmentMinMaxAverage[1],
                    },
                },
            });
        }

        this.addOutlineLayer('sections');
        this.addClickableLayer('sections', this.onSectionClick.bind(this));
        this.addPropertyValuesLayer('sections', houseMinMaxAverage[0], houseMinMaxAverage[1], houseMinMaxAverage[2]);
    }

    private onSectionClick(event: MapClickEvent): void {
        if (!this.map) {
            return;
        }

        const feature = event.features?.[0];

        if (!feature) {
            return;
        }

        this.fitToBoundingBox(bbox(feature.geometry));
        const properties = feature.properties as MapBoxProperties;

        this.setState({
            section: {
                ...properties,
                averageValues: JSON.parse(properties.averageValues) as AverageValueProperties['averageValues'],
                minValues: null,
                maxValues: null,
            },
        });

        const filter = ['!=', 'id', properties.id];
        this.map.setFilter('sections', filter);
        this.map.setFilter('sections-clickable', filter);
        this.clearLayerAndSource('property-sales');

        (async (): Promise<void> => {
            await this.loadSales(properties.id);

            const { handleSelectedFeatureChange } = this.props;
            handleSelectedFeatureChange(this.state);
        })().catch((err) => {
            // eslint-disable-next-line no-console
            console.log(err);
        });
    }

    private displaySalePopup(e: mapbox.MapMouseEvent & {
        features?: mapbox.MapboxGeoJSONFeature[] | undefined;
    } & mapbox.EventData, popup: Popup): void {
        if (!this.map || !e.features?.length || !e.features[0].properties) {
            return;
        }

        popup.remove();

        const { coordinates } = e.features[0].geometry as Point;
        const { properties } = e.features[0];

        this.map.getCanvas().style.cursor = 'pointer';

        while (Math.abs(e.lngLat.lng - coordinates[0]) > 180) {
            coordinates[0] += e.lngLat.lng > coordinates[0] ? 360 : -360;
        }

        const HTML = `
            <div class="sale-popup">
                <div class="heading">
                    <span>${properties.streetNumber} ${properties.streetName}</span>
                    <small>${properties.postCode}</small>
                </div>

                <div class="content">
                    <div class="property-values">
                        <div class="item">
                            <span class="material-icons">chair</span>
                            ${properties.roomCount} pièce(s)
                        </div>

                        <div class="item">
                            <span class="material-icons">square_foot</span>
                            <div>${properties.buildingSurfaceArea} m<sup>2</sup></div>
                        </div>

                        <div class="item">
                            <span class="material-icons">park</span>
                            <div>${properties.landSurfaceArea} m<sup>2</sup></div>
                        </div>
                    </div>

                    <div class="sale-values">
                        ${this.numberFormat.format(Math.round(properties.value))} €
                        <small>${formatDate(new Date(properties.date))}</small>
                    </div>
                </div>
            </div>
        `;

        popup.setLngLat(coordinates as LngLatLike).setHTML(HTML).addTo(this.map);
    }

    private async loadSales(sectionId: string): Promise<void> {
        if (!this.map) {
            return;
        }

        const sales = await this.cadastreService.getSales(sectionId);

        this.map.addSource('property-sales', {
            type: 'geojson',
            data: sales,
        });

        this.map.addLayer({
            id: 'property-sales',
            type: 'symbol',
            source: 'property-sales',
            layout: {
                'icon-image': [
                    'match',
                    ['get', 'type'],
                    1,
                    'marker-house',
                    'marker-apartment',
                ],
            },
        });

        const popup = new Popup({
            closeButton: false,
            closeOnClick: false,
            maxWidth: 'none',
            offset: 30,
        });

        this.map.on('click', 'property-sales', (e) => {
            this.displaySalePopup(e, popup);
        });

        this.map.on('mouseenter', 'property-sales', (e) => {
            this.displaySalePopup(e, popup);
        });

        this.map.on('mouseleave', 'property-sales', () => {
            if (!this.map) {
                return;
            }

            this.map.getCanvas().style.cursor = '';
            popup.remove();
        });
    }

    private setLayerVisibility(id: string, isVisible: boolean): boolean {
        if (!this.map) {
            return false;
        }

        if (this.map.getLayer(id) as mapbox.AnyLayer | undefined) {
            this.map.setLayoutProperty(id, 'visibility', isVisible ? 'visible' : 'none');
            return true;
        }

        return false;
    }

    // eslint-disable-next-line react/no-unused-class-component-methods
    public async zoomToParentCollection(level: number): Promise<void> {
        if (!this.map) {
            return;
        }

        const {
            region, department, regionsBounds, departmentsBounds, townsBounds,
        } = this.state;
        const { handleSelectedFeatureChange } = this.props;

        if (level <= 2) {
            this.clearLayerAndSource('sections');
            this.clearLayerAndSource('property-sales');
        }

        if (level <= 1) {
            this.clearLayerAndSource('towns');
        }

        if (level === 0) {
            this.setState({
                region: null,
                department: null,
                town: null,
                section: null,
            });

            this.clearLayerAndSource('departments');

            if (this.setLayerVisibility('regions', true)) {
                this.map.setFilter('regions-clickable', null);
            } else {
                await this.loadRegions();
            }

            this.map.fitBounds(regionsBounds);
        } else if (level === 1 && region?.id) {
            this.setState({
                department: null,
                town: null,
                section: null,
            });

            if (this.setLayerVisibility('departments', true)) {
                this.map.setFilter('departments-clickable', null);
            } else {
                await this.loadDepartments(region.id);
            }

            if (departmentsBounds) {
                this.map.fitBounds(departmentsBounds);
            }
        } else if (level === 2 && department?.id) {
            this.setState({
                town: null,
                section: null,
            });

            if (this.setLayerVisibility('towns', true)) {
                this.map.setFilter('towns-clickable', null);
            } else {
                await this.loadTowns(department.id);
            }

            if (townsBounds) {
                this.map.fitBounds(townsBounds);
            }
        }

        setTimeout(() => {
            handleSelectedFeatureChange(this.state);
        });
    }

    // eslint-disable-next-line react/no-unused-class-component-methods
    public async moveToPlace(place: PlaceProperties): Promise<void> {
        if (!this.map) {
            return;
        }

        switch (place.type) {
        case PlaceType.REGION: {
            const departments = await this.cadastreService.getDepartments(place.id);

            if (departments.bbox) {
                this.setLayerVisibility('regions', false);
                this.clearLayerAndSource('sections');
                this.clearLayerAndSource('towns');

                this.fitToBoundingBox(departments.bbox);
                await this.loadDepartments(place.id, departments);

                this.map.setFilter('regions-clickable', ['!=', 'id', place.id]);

                const houseMinMaxAverage = this.getMinMaxAveragePropertyValues(departments, '1');
                const appartmentMinMaxAverage = this.getMinMaxAveragePropertyValues(departments, '2');

                this.setState({
                    region: {
                        id: place.id,
                        name: place.name,
                        averageValues: {
                            1: houseMinMaxAverage[2],
                            2: appartmentMinMaxAverage[2],
                        },
                        minValues: {
                            1: houseMinMaxAverage[0],
                            2: appartmentMinMaxAverage[0],
                        },
                        maxValues: {
                            1: houseMinMaxAverage[1],
                            2: appartmentMinMaxAverage[1],
                        },
                    },
                    department: null,
                    town: null,
                    section: null,
                    departmentsBounds: this.boundingBoxToLatLngBounds(departments.bbox),
                });
            }
            break;
        }
        case PlaceType.DEPARTMENT: {
            const towns = await this.cadastreService.getTowns(place.id);

            if (towns.bbox) {
                const hierarchy = await this.placeService.getPlaceHierarchy(place.id, place.type);

                if (hierarchy.parent?.id) {
                    const departments = await this.cadastreService.getDepartments(hierarchy.parent.id);

                    this.setState({
                        region: {
                            id: hierarchy.parent.id,
                            name: hierarchy.parent.name,
                            averageValues: null,
                            minValues: null,
                            maxValues: null,
                        },
                        department: null,
                        town: null,
                        section: null,
                        departmentsBounds: departments.bbox ? this.boundingBoxToLatLngBounds(departments.bbox) : null,
                    });

                    await this.loadDepartments(hierarchy.parent.id, departments);
                }

                this.clearLayerAndSource('regions');
                this.setLayerVisibility('departments', false);
                this.clearLayerAndSource('sections');
                this.clearLayerAndSource('towns');

                this.fitToBoundingBox(towns.bbox);

                await this.loadTowns(place.id, towns);

                this.map.setFilter('departments-clickable', ['!=', 'id', place.id]);

                const houseMinMaxAverage = this.getMinMaxAveragePropertyValues(towns, '1');
                const appartmentMinMaxAverage = this.getMinMaxAveragePropertyValues(towns, '2');

                this.setState({
                    department: {
                        id: place.id,
                        name: place.name,
                        averageValues: {
                            1: houseMinMaxAverage[2],
                            2: appartmentMinMaxAverage[2],
                        },
                        minValues: {
                            1: houseMinMaxAverage[0],
                            2: appartmentMinMaxAverage[0],
                        },
                        maxValues: {
                            1: houseMinMaxAverage[1],
                            2: appartmentMinMaxAverage[1],
                        },
                    },
                    town: null,
                    section: null,
                    townsBounds: this.boundingBoxToLatLngBounds(towns.bbox),
                });
            }
            break;
        }
        case PlaceType.TOWN: {
            const sections = await this.cadastreService.getSections(place.id);

            if (sections.bbox) {
                const hierarchy = await this.placeService.getPlaceHierarchy(place.id, place.type);

                if (hierarchy.parent?.parent?.id) {
                    const departments = await this.cadastreService.getDepartments(hierarchy.parent.parent.id);

                    this.setState({
                        region: {
                            id: hierarchy.parent.parent.id,
                            name: hierarchy.parent.parent.name,
                            averageValues: null,
                            minValues: null,
                            maxValues: null,
                        },
                        department: null,
                        town: null,
                        section: null,
                        departmentsBounds: departments.bbox ? this.boundingBoxToLatLngBounds(departments.bbox) : null,
                    });
                }

                if (hierarchy.parent?.id) {
                    const towns = await this.cadastreService.getTowns(hierarchy.parent.id);

                    this.setState({
                        department: {
                            id: hierarchy.parent.id,
                            name: hierarchy.parent.name,
                            averageValues: null,
                            minValues: null,
                            maxValues: null,
                        },
                        town: null,
                        section: null,
                        townsBounds: towns.bbox ? this.boundingBoxToLatLngBounds(towns.bbox) : null,
                    });

                    await this.loadTowns(hierarchy.parent.id, towns);
                }

                this.clearLayerAndSource('regions');
                this.clearLayerAndSource('departments');
                this.clearLayerAndSource('sections');
                this.setLayerVisibility('towns', false);

                this.fitToBoundingBox(sections.bbox);

                await this.loadSections(place.id, sections);

                this.map.setFilter('towns-clickable', ['!=', 'id', place.id]);

                const houseMinMaxAverage = this.getMinMaxAveragePropertyValues(sections, '1');
                const appartmentMinMaxAverage = this.getMinMaxAveragePropertyValues(sections, '2');

                this.setState({
                    town: {
                        id: place.id,
                        name: place.name,
                        postCode: place.postCode || '',
                        averageValues: {
                            1: houseMinMaxAverage[2],
                            2: appartmentMinMaxAverage[2],
                        },
                        minValues: {
                            1: houseMinMaxAverage[0],
                            2: appartmentMinMaxAverage[0],
                        },
                        maxValues: {
                            1: houseMinMaxAverage[1],
                            2: appartmentMinMaxAverage[1],
                        },
                    },
                    section: null,
                });
            }
            break;
        }
        default:
            break;
        }

        setTimeout(() => {
            const { handleSelectedFeatureChange } = this.props;
            handleSelectedFeatureChange(this.state);
        });
    }

    // eslint-disable-next-line react/no-unused-class-component-methods
    public async getEstimate(request: EstimateRequest): Promise<void> {
        if (!this.map) {
            return;
        }

        const places = await this.placeService.getPlacesAtCoordinates(request.coordinates);

        if (places.length === 0) {
            return;
        }

        places.sort((a, b) => ((a.type < b.type) ? 1 : -1));
        await this.moveToPlace(places[0]);

        const result = await this.estimateService.getEstimate(request);

        const numberFormat = new Intl.NumberFormat('fr-FR', {
            maximumFractionDigits: 0,
        });

        const popup = new mapbox.Popup({
            offset: 30,
        }).setHTML(`
            <div class="estimate-popup">
                <div class="mb">Estimation de votre bien :</div>
                <strong>${numberFormat.format(result.value)} €</strong>
            </div>
        `);

        new mapbox.Marker({ color: '#32a0ff' })
            .setLngLat([request.coordinates.longitude, request.coordinates.latitude])
            .setPopup(popup)
            .addTo(this.map)
            .togglePopup();
    }
}
