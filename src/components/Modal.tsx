import React from 'react';

import './Modal.scss';

interface ModalProps {
    title: string;
}

interface ModalState {
    isOpen: boolean;
}

export default class Modal extends React.Component<ModalProps, ModalState> {
    public constructor(props: ModalProps) {
        super(props);
        this.state = {
            isOpen: true,
        };
    }

    public render(): React.ReactElement | null {
        const { isOpen } = this.state;

        if (!isOpen) {
            return null;
        }

        const { title, children } = this.props;

        return (
            <div className="modal-wrap">
                <div className="overlay" onClick={(): void => { this.close(); }} aria-hidden="true" />
                <div className="modal">
                    <div className="header">
                        <span className="title">{title}</span>
                        <button className="close" type="button" onClick={(): void => { this.close(); }}>
                            <span className="material-icons">close</span>
                        </button>
                    </div>
                    <div className="content">
                        { children }
                    </div>
                </div>
            </div>
        );
    }

    public close(): void {
        this.setState({
            isOpen: false,
        });
    }
}
