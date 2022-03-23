import React from 'react';

import Modal from './Modal';

import './AboutModal.scss';

interface AboutModalProps {
    onClose: () => void;
}

interface AboutModalState {

}

export default class AboutModal extends React.Component<AboutModalProps, AboutModalState> {
    public constructor(props: AboutModalProps) {
        super(props);
    }

    public render(): React.ReactElement {
        const { onClose } = this.props;

        return (
            <Modal title="À Propos" onClose={onClose}>
                <img src="img/logo.svg" alt="Estimmo" />

                <p>
                    Nous sommes 4 étudiants en dernière année d&apos;école d&apos;ingénieurs à l&apos;ISEN Brest.
                    Nous avons pour projet de réaliser un site Web ainsi qu&apos;une application mobile qui nous
                    permet d&apos;identifier facilement le prix de l&apos;immobilier à un endroit donné.
                </p>

                <h3>Notre équipe</h3>

                <div className="row">
                    <div className="sm-col6">
                        <ul>
                            <li className="about-team-item">
                                <strong>Jamie HODGSON</strong>
                                <br />
                                <span className="material-icons">api</span>
                                Responsable API
                            </li>
                            <li className="about-team-item">
                                <strong>Nathan HODGSON</strong>
                                <br />
                                <span className="material-icons">computer</span>
                                Responsable Application Web
                            </li>
                        </ul>
                    </div>

                    <div className="sm-col6">
                        <ul>
                            <li className="about-team-item">
                                <strong>Paul SERRAS</strong>
                                <br />
                                <span className="material-icons">smartphone</span>
                                Responsable Mobile
                            </li>
                            <li className="about-team-item">
                                <strong>Alexis GILLET</strong>
                                <br />
                                <span className="material-icons">smartphone</span>
                                Responsable Mobile
                            </li>
                        </ul>
                    </div>
                </div>

                <h3>Nos données</h3>

                <div className="row">
                    <div className="sm-col6">
                        <ul className="mb0">
                            <li>
                                <strong>Régions et départements</strong>
                                <br />
                                <a href="https://github.com/gregoiredavid/france-geojson" rel="nofollow">Grégoire DAVID : France GeoJSON</a>
                            </li>
                            <li>
                                <strong>Communes</strong>
                                <br />
                                <a href="https://geo.api.gouv.fr/" rel="nofollow">Etalab Géo API</a>
                            </li>
                            <li>
                                <strong>Sections cadastrales</strong>
                                <br />
                                <a href="https://cadastre.data.gouv.fr/datasets/cadastre-etalab" rel="nofollow">Etalab Cadastre</a>
                            </li>
                        </ul>
                    </div>
                    <div className="sm-col6">
                        <ul className="mb0">
                            <li>
                                <strong>Adresses et lieux-dits</strong>
                                <br />
                                <a href="https://adresse.data.gouv.fr/" rel="nofollow">Base Adresse Nationale</a>
                            </li>
                            <li>
                                <strong>Transactions foncières</strong>
                                <br />
                                <a href="https://www.data.gouv.fr/fr/datasets/demandes-de-valeurs-foncieres-geolocalisees" rel="nofollow">
                                    Etalab DVF
                                </a>
                            </li>
                        </ul>
                    </div>
                </div>
            </Modal>
        );
    }
}
