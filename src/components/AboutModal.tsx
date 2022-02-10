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
                    Lorem ipsum dolor sit amet, consectetur adipiscing elit. Etiam scelerisque leo metus,
                    ac ullamcorper arcu efficitur sit amet. Nullam vehicula nunc est, ac cursus mi tempus et.
                </p>
                <p>
                    Sed vel sollicitudin sem. Aenean vulputate, lorem eu condimentum placerat, libero nulla
                    ornare arcu, at porttitor leo nisl at est. Etiam vitae ipsum nec arcu tincidunt auctor a
                    eget dolor. Suspendisse vitae ante pulvinar enim tempor pellentesque vitae a odio.
                </p>
            </Modal>
        );
    }
}
