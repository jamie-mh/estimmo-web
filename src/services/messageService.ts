import { Message } from '../data/message';
import { ApiService } from './apiService';

export class MessageService extends ApiService {
    public async sendMessage(message: Message): Promise<void> {
        await this.makePostRequest('/messages', message);
    }
}
