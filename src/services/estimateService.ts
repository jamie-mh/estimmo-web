import { ApiService } from './apiService';
import { type EstimateRequest, type EstimateResult } from '../data/estimate';

export class EstimateService extends ApiService {
    public getEstimate(request: EstimateRequest): Promise<EstimateResult> {
        return this.makePostRequest<EstimateResult, EstimateRequest>('/estimate', request);
    }
}
