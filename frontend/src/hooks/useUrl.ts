import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { urlService } from '@/services/url.service'
import type { CreateURLRequest } from '@/types'

export function useCreateUrl() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateURLRequest) => urlService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['urls'] })
    },
  })
}

export function useListUrls(page: number = 1, limit: number = 10) {
  return useQuery({
    queryKey: ['urls', page, limit],
    queryFn: () => urlService.list(page, limit),
    staleTime: 1000 * 60, // 1 minute
  })
}

export function useGetUrl(id: number) {
  return useQuery({
    queryKey: ['url', id],
    queryFn: () => urlService.get(id),
    enabled: !!id,
  })
}

export function useDeleteUrl() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => urlService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['urls'] })
    },
  })
}
