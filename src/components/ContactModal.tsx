import React, { FormEvent } from 'react';
import { ToastOptions } from 'react-toastify';

import { Message } from '../data/message';
import { MessageService } from '../services/messageService';
import Modal from './Modal';

import './ContactModal.scss';

interface ContactModalProps {
    onClose: () => void;
    toast: (message: string, type: 'info' | 'success' | 'warning' | 'error' | 'default', options: ToastOptions) => void;
}

interface ContactModalState {
    name: string | null;
    email: string | null;
    subject: string | null;
    content: string | null;
}

export default class ContactModal extends React.Component<ContactModalProps, ContactModalState> {
    private readonly messageService: MessageService;

    public constructor(props: ContactModalProps) {
        super(props);
        this.state = {
            name: null,
            email: null,
            subject: null,
            content: null,
        };

        this.messageService = new MessageService();
    }

    private async onSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
        event.preventDefault();

        const {
            name, email, subject, content,
        } = this.state;

        const { onClose, toast } = this.props;

        if (!name || !email || !subject || !content) {
            return;
        }

        const message: Message = {
            name, email, subject, content,
        };

        try {
            await this.messageService.sendMessage(message);
        } catch {
            toast('Une erreur est survenue, veuillez réessayer ultérieurement', 'error', {});
            return;
        }

        toast('Votre message a été envoyé', 'success', {});
        onClose();
    }

    public render(): React.ReactElement {
        const { onClose } = this.props;
        const {
            name, email, subject, content,
        } = this.state;

        return (
            <Modal title="Nous Contacter" onClose={onClose}>
                <div className="row reverse gaps3">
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

                        <h3 className="mb">Nos réseaux</h3>
                        <ul className="mb0">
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
                        <form onSubmit={async (event): Promise<void> => { await this.onSubmit(event); }}>
                            <div className="mb2">
                                <label htmlFor="contact-name">Nom</label>
                                <input
                                    type="text"
                                    id="contact-name"
                                    value={name ?? ''}
                                    onChange={(e): void => { this.setState({ name: e.target.value }); }}
                                    maxLength={100}
                                    required
                                />
                            </div>

                            <div className="mb2">
                                <label htmlFor="contact-email">Adresse Mail</label>
                                <input
                                    type="email"
                                    id="contact-email"
                                    value={email ?? ''}
                                    onChange={(e): void => { this.setState({ email: e.target.value }); }}
                                    required
                                />
                            </div>

                            <div className="mb2">
                                <label htmlFor="contact-subject">Sujet</label>
                                <input
                                    type="text"
                                    id="contact-subject"
                                    value={subject ?? ''}
                                    onChange={(e): void => { this.setState({ subject: e.target.value }); }}
                                    maxLength={200}
                                />
                            </div>

                            <div className="mb2">
                                <label htmlFor="contact-content">Message</label>
                                <textarea
                                    id="contact-content"
                                    maxLength={5000}
                                    onChange={(e): void => { this.setState({ content: e.target.value }); }}
                                    required
                                >
                                    {content}
                                </textarea>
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
