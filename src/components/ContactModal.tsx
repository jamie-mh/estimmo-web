import React from 'react';

import Modal from './Modal';

import './ContactModal.scss';

interface ContactModalProps {
    onClose: () => void;
}

interface ContactModalState {

}

export default class ContactModal extends React.Component<ContactModalProps, ContactModalState> {
    public constructor(props: ContactModalProps) {
        super(props);
    }

    public render(): React.ReactElement {
        const { onClose } = this.props;

        return (
            <Modal title="Nous Contacter" onClose={onClose}>
                contact
            </Modal>
        );
    }
}
