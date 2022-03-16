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
                <img src="img/logo.svg" alt="Estimmo" className="mb" />
                <p>
                    Nous sommes actuellement 4 étudiants en dernière année d&apos;école d&apos;ingénieurs à l&apos;ISEN Brest.
                    Nous avons pour projet de réaliser un site Web ainsi qu&apos;une application mobile qui nous
                    permet d&apos;identifier facilement le coût de l&apos;immobilier à un endroit donné.
                </p>

                <p>
                    Notre équipe est composée de Jamie HODGSON qui est le responsable API, Nathan HODGSON responsable
                    Web, Paul SERRAS et Alexis GILLET qui sont les responsables de l&apos;application mobile.
                </p>
            </Modal>
        );
    }
}
