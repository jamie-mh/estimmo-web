import { EstimateRequest, EstimateResult } from '../data/estimate';
import { ApiService } from './apiService';

export class EstimateService extends ApiService {
    public getEstimate(request: EstimateRequest): Promise<EstimateResult> {
        return this.makePostRequest<EstimateResult, EstimateRequest>('/estimate', request);
    }
}
