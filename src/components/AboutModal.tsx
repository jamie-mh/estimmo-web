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
                à propos
            </Modal>
        );
    }
}
