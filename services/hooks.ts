import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { api, errMsg } from './api';
import type { Product } from '@/components/ProductCard';

export const useRestaurant = () => useQuery({ queryKey: ['restaurant'], queryFn: async () => (await api.get('/restaurant')).data, staleTime: 60_000, refetchInterval: 60_000 });
export const useCategories = () => useQuery({ queryKey: ['categories'], queryFn: async () => (await api.get('/categories')).data as { id: string; name: string; imageUrl?: string }[], staleTime: 5 * 60_000 });
export const useProducts = (params: Record<string, string | undefined> = {}) =>
  useQuery({ queryKey: ['products', params], queryFn: async () => (await api.get('/products', { params })).data as Product[], staleTime: 45_000, placeholderData: (previous) => previous });
const fetchCart = async () => (await api.get('/cart')).data;
export const useCart = () => useQuery({ queryKey: ['cart'], queryFn: fetchCart, staleTime: 10_000 });
export const useCartCount = () => useQuery({ queryKey: ['cart'], queryFn: fetchCart, staleTime: 10_000, select: (cart: any) => cart?.itemCount ?? 0 });
export const useFavorites = () => useQuery({ queryKey: ['favorites'], queryFn: async () => (await api.get('/users/me/favorites')).data as { product: Product }[], staleTime: 30_000 });

export function useAddToCart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { productId: string; quantity: number; variationId?: string; extraIds?: string[]; instructions?: string }) => (await api.post('/cart/items', body)).data,
    onSuccess: (data) => qc.setQueryData(['cart'], data),
    onError: (e) => Alert.alert('Could not add to cart', errMsg(e)),
  });
}
/** Quick add from a card: products that need a size choice open the details screen instead. */
export function useQuickAdd() {
  const add = useAddToCart();
  return useCallback((p: Product) => {
    if (p.variations.length) return router.push(`/product/${p.id}`);
    add.mutate({ productId: p.id, quantity: 1 });
  }, [add.mutate]);
}
export function useToggleFavorite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, on }: { id: string; on: boolean }) => on ? api.put(`/users/me/favorites/${id}`) : api.delete(`/users/me/favorites/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['favorites'] }),
  });
}
