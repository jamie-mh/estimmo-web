import { Feature, Point } from 'geojson';
import React, { ChangeEvent, FormEvent } from 'react';
import { debounce } from 'ts-debounce';

import { AddressProperties } from '../data/addressProperties';
import { Coordinates } from '../data/coordinates';
import { EstimateRequest } from '../data/estimate';
import { PropertyType } from '../data/propertyType';
import { AddressService } from '../services/addressService';
import Modal from './Modal';

import './EstimateModal.scss';

interface EstimateModalProps {
    onClose: () => void;
    onSubmit: (request: EstimateRequest) => Promise<void>;
}

interface EstimateModalState {
    addressSuggestions: Feature<Point, AddressProperties>[];
    currentlyGeolocating: boolean;
    currentlyEstimating: boolean;

    address: string;
    type: PropertyType;
    coordinates: Coordinates | null;
    buildingSurfaceArea: number | null;
    landSurfaceArea: number | null;
    rooms: number | null;
}

export default class EstimateModal extends React.Component<EstimateModalProps, EstimateModalState> {
    private addressService: AddressService;

    public constructor(props: EstimateModalProps) {
        super(props);
        this.addressService = new AddressService();
        this.state = {
            addressSuggestions: [],
            currentlyGeolocating: false,
            currentlyEstimating: false,
            address: '',

            type: PropertyType.HOUSE,
            coordinates: null,
            buildingSurfaceArea: null,
            landSurfaceArea: null,
            rooms: null,
        };
    }

    private updateAddressSuggestions = debounce(async (): Promise<void> => {
        const { address } = this.state;

        if (address === '') {
            return;
        }

        const suggestions = await this.addressService.searchAddress(address);

        this.setState({
            addressSuggestions: suggestions.features,
        });
    }, 500);

    private async submit(event: FormEvent<HTMLFormElement>): Promise<void> {
        event.preventDefault();

        const {
            type, buildingSurfaceArea, landSurfaceArea, rooms,
        } = this.state;

        let { coordinates } = this.state;

        if (!buildingSurfaceArea || !rooms) {
            return;
        }

        if (!coordinates) {
            const { address } = this.state;
            const addressSearch = await this.addressService.searchAddress(address, 1);

            if (!addressSearch.features[0]) {
                // TODO: show error
                return;
            }

            const feature = addressSearch.features[0];

            coordinates = {
                longitude: feature.geometry.coordinates[0],
                latitude: feature.geometry.coordinates[1],
            };
        }

        const request: EstimateRequest = {
            type, coordinates, buildingSurfaceArea, landSurfaceArea: (landSurfaceArea ?? 0), rooms,
        };

        const { onSubmit } = this.props;

        this.setState({ currentlyEstimating: true });
        await onSubmit(request);
        this.setState({ currentlyEstimating: false });
    }

    private async geolocate(): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            this.setState({ currentlyGeolocating: true });

            navigator.geolocation.getCurrentPosition((position) => {
                this.addressService.searchPosition(position.coords.latitude, position.coords.longitude).then((suggestions) => {
                    const suggestion = suggestions.features[0];
                    this.setState({
                        currentlyGeolocating: false,
                        address: suggestion.properties.label,
                        coordinates: {
                            longitude: suggestion.geometry.coordinates[0],
                            latitude: suggestion.geometry.coordinates[1],
                        },
                    });
                    resolve();
                }).catch((err) => {
                    reject(err);
                });
            }, (error) => {
                this.setState({ currentlyGeolocating: false });
                reject(error);
            }, {
                enableHighAccuracy: true,
                timeout: 6000,
            });
        });
    }

    private async onAddressChanged(event: ChangeEvent<HTMLInputElement>): Promise<void> {
        this.setState({
            address: event.target.value,
        });
        await this.updateAddressSuggestions();
    }

    private onAddressSuggestionClick(feature: Feature<Point, AddressProperties>): void {
        this.setState({
            coordinates: {
                longitude: feature.geometry.coordinates[0],
                latitude: feature.geometry.coordinates[1],
            },
            address: feature.properties.label,
        });
    }

    public render(): React.ReactElement {
        const { onClose } = this.props;
        const {
            type, address, currentlyGeolocating, currentlyEstimating, addressSuggestions, buildingSurfaceArea, landSurfaceArea, rooms,
        } = this.state;

        const suggestionItems = addressSuggestions.map(
            (feature): React.ReactElement => (
                <div
                    className="item"
                    role="button"
                    tabIndex={0}
                    key={feature.properties.id}
                    onClick={(): void => { this.onAddressSuggestionClick(feature); }}
                    onKeyDown={(event): void => { if (event.key === 'Enter') { this.onAddressSuggestionClick(feature); } }}
                >
                    {feature.properties.label}
                </div>
            ),
        );

        return (
            <Modal title="Estimer mon bien" onClose={onClose}>
                <p className="mt0 mb2">
                    Grâce à notre base de données de transactions foncières, nous vous proposons un outil qui vous
                    permet d&apos;estimer la valeur de votre bien selon certains critères.
                </p>

                <form onSubmit={async (event): Promise<void> => { await this.submit(event); }}>
                    <label className="mb">Type de bien</label>
                    <div className="row gaps mb2">
                        <div className="sm-col6">
                            <div className="estimate-type-radio">
                                <input
                                    type="radio"
                                    name="estimate-type"
                                    id="estimate-house"
                                    value="house"
                                    onChange={(): void => { this.setState({ type: PropertyType.HOUSE }); }}
                                    checked={type === PropertyType.HOUSE}
                                />
                                <label htmlFor="estimate-house">
                                    <span className="material-icons">house</span>
                                    Maison
                                </label>
                            </div>
                        </div>
                        <div className="sm-col6">
                            <div className="estimate-type-radio">
                                <input
                                    type="radio"
                                    name="estimate-type"
                                    id="estimate-apartment"
                                    value="apartment"
                                    onChange={(): void => { this.setState({ type: PropertyType.APARTMENT }); }}
                                    checked={type === PropertyType.APARTMENT}
                                />
                                <label htmlFor="estimate-apartment">
                                    <span className="material-icons"> apartment</span>
                                    Appartement
                                </label>
                            </div>
                        </div>
                    </div>

                    <label htmlFor="estimate-address">Adresse</label>
                    <div className="row mb2">
                        <div className="sm-col12 sm-mb md-col9">
                            <div className="address-autocomplete">
                                <input
                                    id="estimate-address"
                                    type="text"
                                    placeholder="&#xe8b6;&nbsp;&nbsp;Tapez pour rechercher"
                                    value={address}
                                    className={addressSuggestions.length > 0 ? 'has-suggestions' : ''}
                                    disabled={currentlyGeolocating}
                                    onChange={async (event): Promise<void> => this.onAddressChanged(event)}
                                    required
                                />
                                <div className="suggestions">
                                    {suggestionItems}
                                </div>
                            </div>
                        </div>
                        <div className="sm-col12 md-col3 md-pl">
                            <button
                                type="button"
                                className="button w100"
                                disabled={currentlyGeolocating}
                                onClick={async (): Promise<void> => { await this.geolocate(); }}
                            >
                                <span className="material-icons">my_location</span>
                                Me localiser
                            </button>
                        </div>
                    </div>

                    <div className="row gaps mb2">
                        <div className="sm-col12 sm-mb2 md-col4">
                            <label htmlFor="estimate-building-surface">
                                Surface bâtiment (m
                                <sup>2</sup>
                                )
                            </label>
                            <input
                                id="estimate-building-surface"
                                type="number"
                                placeholder="ex: 110"
                                value={buildingSurfaceArea?.toString()}
                                onChange={(event): void => { this.setState({ buildingSurfaceArea: +event.target.value }); }}
                                min={1}
                                required
                            />
                        </div>
                        <div className="sm-col12 sm-mb2 md-col4">
                            <label htmlFor="estimate-land-surface">
                                Surface terrain (m
                                <sup>2</sup>
                                )
                            </label>
                            <input
                                id="estimate-land-surface"
                                type="number"
                                placeholder="ex: 1000"
                                value={landSurfaceArea?.toString()}
                                onChange={(event): void => { this.setState({ landSurfaceArea: +event.target.value }); }}
                                min={0}
                            />
                        </div>
                        <div className="sm-col12 md-col4">
                            <label htmlFor="estimate-room-count">Nombre de pièces</label>
                            <input
                                id="estimate-room-count"
                                type="number"
                                placeholder="ex: 5"
                                value={rooms?.toString()}
                                onChange={(event): void => { this.setState({ rooms: +event.target.value }); }}
                                min={1}
                                required
                            />
                        </div>
                    </div>

                    <button
                        className="button primary right"
                        type="submit"
                        disabled={currentlyEstimating}
                    >
                        Estimer mon bien
                    </button>
                </form>
            </Modal>
        );
    }
}
