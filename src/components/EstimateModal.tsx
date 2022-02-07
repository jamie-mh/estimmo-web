import React from 'react';

import Modal from './Modal';

import './EstimateModal.scss';

interface EstimateModalProps {
    onClose: () => void;
}

interface EstimateModalState {

}

export default class EstimateModal extends React.Component<EstimateModalProps, EstimateModalState> {
    public constructor(props: EstimateModalProps) {
        super(props);
    }

    public render(): React.ReactElement {
        const { onClose } = this.props;

        return (
            <Modal title="Estimer mon bien" onClose={onClose}>
                <p className="mt0 mb2">
                    Grâce à notre base de données de transactions foncières, nous vous proposons un outil qui vous
                    permet d&apos;estimer la valeur de votre bien selon certains critères.
                </p>

                <label className="mb">Type de bien</label>
                <div className="row gaps mb2">
                    <div className="sm-col6">
                        <div className="estimate-type-radio">
                            <input type="radio" name="estimate-type" id="estimate-house" value="house" checked />
                            <label htmlFor="estimate-house">
                                <span className="material-icons">house</span>
                                Maison
                            </label>
                        </div>
                    </div>
                    <div className="sm-col6">
                        <div className="estimate-type-radio">
                            <input type="radio" name="estimate-type" id="estimate-apartment" value="apartment" />
                            <label htmlFor="estimate-apartment">
                                <span className="material-icons"> apartment</span>
                                Appartment
                            </label>
                        </div>
                    </div>
                </div>

                <label htmlFor="estimate-address">Adresse</label>
                <div className="row mb2">
                    <div className="sm-col12 sm-mb md-col9">
                        <input id="estimate-address" type="text" placeholder="&#xe8b6;&nbsp;&nbsp;Tapez pour rechercher" />
                    </div>
                    <div className="sm-col12 md-col3 md-pl">
                        <button type="button" className="button w100">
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
                        <input id="estimate-building-surface" type="number" placeholder="ex: 110" />
                    </div>
                    <div className="sm-col12 sm-mb2 md-col4">
                        <label htmlFor="estimate-land-surface">
                            Surface terrain (m
                            <sup>2</sup>
                            )
                        </label>
                        <input id="estimate-land-surface" type="number" placeholder="ex: 1000" />
                    </div>
                    <div className="sm-col12 md-col4">
                        <label htmlFor="estimate-room-count">Nombre de pièces</label>
                        <input id="estimate-room-count" type="number" placeholder="ex: 5" />
                    </div>
                </div>

                <button className="button primary right" type="submit">Estimer mon bien</button>
            </Modal>
        );
    }
}
