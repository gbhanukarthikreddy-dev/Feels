import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchNationwideShifts, fetchWeatherForecast } from '@/lib/api';
import { useAppStore } from '@/store/useAppStore';
import type { WeatherData } from '@/lib/types';

export function useWeather() {
  const selectedCity = useAppStore((s) => s.selectedCity);
  const cachedEntry = useAppStore((s) => s.cachedWeatherByCity[selectedCity.id]);
  const setCachedWeather = useAppStore((s) => s.setCachedWeather);

  const cachedData = cachedEntry?.payload as WeatherData | undefined;

  const query = useQuery<WeatherData>({
    queryKey: ['weather', selectedCity.id, selectedCity.latitude, selectedCity.longitude],
    queryFn: () => fetchWeatherForecast(selectedCity.latitude, selectedCity.longitude),
    staleTime: 1000 * 60 * 10, // 10 min fresh
    gcTime: 1000 * 60 * 60 * 24, // 24h in memory
    refetchOnMount: false,
    retry: 2,
    placeholderData: (prev) => cachedData ?? prev,
    initialData: cachedData,
    initialDataUpdatedAt: cachedEntry?.fetchedAt,
  });

  useEffect(() => {
    if (query.data && query.dataUpdatedAt > (cachedEntry?.fetchedAt ?? 0)) {
      setCachedWeather(selectedCity.id, query.data);
    }
  }, [query.data, query.dataUpdatedAt, selectedCity.id, cachedEntry?.fetchedAt, setCachedWeather]);

  return {
    ...query,
    data: query.data ?? cachedData,
    isShowingCached: Boolean(cachedData && (query.isFetching || query.isError)),
    city: selectedCity,
  };
}

export function useNationwideShifts() {
  return useQuery({
    queryKey: ['nationwide-shifts'],
    queryFn: fetchNationwideShifts,
    staleTime: 1000 * 60 * 20,
    gcTime: 1000 * 60 * 60 * 6,
    retry: 1,
  });
}
