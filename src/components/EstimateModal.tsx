import React, { ChangeEvent, FormEvent } from 'react';
import { debounce } from 'ts-debounce';

import { AddressLike } from '../data/addressLike';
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
    addressSuggestions: AddressLike[];
    currentlyGeolocating: boolean;
    currentlyEstimating: boolean;

    addressName: string;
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
            addressName: '',

            type: PropertyType.HOUSE,
            coordinates: null,
            buildingSurfaceArea: null,
            landSurfaceArea: null,
            rooms: null,
        };
    }

    private updateAddressSuggestions = debounce(async (): Promise<void> => {
        const { addressName } = this.state;

        if (addressName === '') {
            return;
        }

        const suggestions = await this.addressService.searchAddress(addressName);

        this.setState({
            addressSuggestions: suggestions,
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
            const { addressName } = this.state;
            const addressSearch = await this.addressService.searchAddress(addressName, 1);

            if (!addressSearch[0]) {
                // TODO: show error
                return;
            }

            const feature = addressSearch[0];

            coordinates = {
                longitude: feature.coordinates.longitude,
                latitude: feature.coordinates.latitude,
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
                    const suggestion = suggestions[0];
                    this.setState({
                        currentlyGeolocating: false,
                        addressName: suggestion.name,
                        coordinates: {
                            longitude: suggestion.coordinates.longitude,
                            latitude: suggestion.coordinates.latitude,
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
            addressName: event.target.value,
        });
        await this.updateAddressSuggestions();
    }

    private onAddressSuggestionClick(address: AddressLike): void {
        this.setState({
            coordinates: {
                longitude: address.coordinates.longitude,
                latitude: address.coordinates.latitude,
            },
            addressName: address.name,
        });
    }

    public render(): React.ReactElement {
        const { onClose } = this.props;
        const {
            type, addressName, currentlyGeolocating, currentlyEstimating, addressSuggestions, buildingSurfaceArea, landSurfaceArea, rooms,
        } = this.state;

        const suggestionItems = addressSuggestions.map(
            (address): React.ReactElement => (
                <div
                    className="item"
                    role="button"
                    tabIndex={0}
                    key={address.id}
                    onClick={(): void => { this.onAddressSuggestionClick(address); }}
                    onKeyDown={(event): void => { if (event.key === 'Enter') { this.onAddressSuggestionClick(address); } }}
                >
                    {address.name}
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
                                    value={addressName}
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
