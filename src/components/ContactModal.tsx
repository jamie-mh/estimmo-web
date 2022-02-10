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
                <div className="row reverse gaps2">
                    <div className="sm-col12 sm-mb2 md-col4">
                        <h3 className="mb">Nos coordonnées</h3>
                        <div className="mb2">
                            Estimmo SARL
                            <br />
                            CS 42807
                            <br />
                            20 rue Cuirassé Bretagne
                            <br />
                            29200 Brest
                            <br />
                            00 33 2 98 03 84 00
                        </div>

                        <h3 className="mb2">Nos réseaux</h3>
                        <ul>
                            <li>
                                <a href="https://twitter.com" target="_blank" rel="nofollow noreferrer">Twitter</a>
                            </li>
                            <li>
                                <a href="https://facebook.com" target="_blank" rel="nofollow noreferrer">Facebook</a>
                            </li>
                            <li>
                                <a href="https://linkedin.com" target="_blank" rel="nofollow noreferrer">LinkedIn</a>
                            </li>
                        </ul>
                    </div>

                    <div className="sm-col12 md-col8">
                        <form>
                            <div className="mb2">
                                <label htmlFor="contact-name">Nom et Prénom</label>
                                <input type="text" id="contact-name" />
                            </div>

                            <div className="mb2">
                                <label htmlFor="contact-email">Adresse Mail</label>
                                <input type="email" id="contact-email" />
                            </div>

                            <div className="mb2">
                                <label htmlFor="contact-subject">Sujet</label>
                                <input type="text" id="contact-subject" />
                            </div>

                            <div className="mb2">
                                <label htmlFor="contact-message">Message</label>
                                <textarea id="contact-message" />
                            </div>

                            <button type="submit" className="button primary">
                                <span className="material-icons">send</span>
                                Envoyer
                            </button>
                        </form>
                    </div>
                </div>
            </Modal>
        );
    }
}
