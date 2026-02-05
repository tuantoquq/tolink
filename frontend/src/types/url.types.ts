export interface ShortURL {
  id: number
  short_code: string
  short_url: string
  original_url: string
  custom_alias?: string
  expires_at?: string
  click_count: number
  qr_code_url?: string
  created_at: string
  updated_at: string
}

export interface CreateURLRequest {
  original_url: string
  custom_alias?: string
  expires_at?: string
}

export interface URLListResponse {
  success: boolean
  data: {
    urls: ShortURL[]
    total: number
    page: number
    limit: number
  }
}

export interface URLResponse {
  success: boolean
  data: ShortURL
  message?: string
}
