import React from 'react';

import Modal from './Modal';

import './HelpModal.scss';

interface HelpModalProps {
    onClose: () => void;
    onPermanentlyDismiss: () => void;
}

interface HelpModalState {

}

export default class HelpModal extends React.Component<HelpModalProps, HelpModalState> {
    public constructor(props: HelpModalProps) {
        super(props);
    }

    public render(): React.ReactElement {
        const { onClose, onPermanentlyDismiss } = this.props;

        return (
            <Modal title="Bievenue sur Estimmo" onClose={onClose}>
                <div className="row sm-mb md-mb3 help-features">
                    <div className="item sm-col12 sm-mb md-col4">
                        <span className="material-icons mb">map</span>
                        Carte de prix
                    </div>

                    <div className="item sm-col12 sm-mb md-col4">
                        <span className="material-icons mb">sell</span>
                        Estimation
                    </div>

                    <div className="item sm-col12 sm-mb md-col4">
                        <span className="material-icons mb">timeline</span>
                        Évolution du prix
                    </div>
                </div>

                <p className="mt0">
                    Grâce à notre site, vous pouvez estimer votre bien en complétant les informations du bien à
                    estimer sur le bouton bleu se nommant &quot;Estimer mon bien&quot;.
                </p>

                <p className="mb3">
                    Vous pouvez rechercher une région, département, commune ou adresse dans la barre de recherche située en haut.
                    De plus, pour tout renseignement ou question, n&apos;hésitez pas nous contacter via l&apos;onglet
                    &quot;Nous Contacter&quot; présent en haut à droite du site.
                </p>

                <button type="button" className="button right" onClick={(): void => { onPermanentlyDismiss(); }}>
                    <span className="material-icons">close</span>
                    Ne plus afficher
                </button>
            </Modal>
        );
    }
}
