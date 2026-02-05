import api from './api'
import type { CreateURLRequest, ShortURL } from '@/types'

interface URLListResponse {
  urls: ShortURL[]
  total: number
  page: number
  limit: number
}

interface URLResponse {
  data: ShortURL
}

export const urlService = {
  create: (data: CreateURLRequest): Promise<URLResponse> =>
    api.post('/urls', data),

  list: (page: number = 1, limit: number = 10): Promise<URLListResponse> =>
    api.get('/urls', { params: { page, limit } }).then((res: { data: URLListResponse }) => res.data),

  get: (id: number): Promise<ShortURL> =>
    api.get(`/urls/${id}`).then((res: { data: ShortURL }) => res.data),

  delete: (id: number): Promise<void> =>
    api.delete(`/urls/${id}`),

  getQRCode: (id: number): Promise<Blob> =>
    api.get(`/urls/${id}/qr`, { responseType: 'blob' }),
}
