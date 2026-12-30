import { useCallback, useEffect, useState } from 'react';
import { fetchHealth, fetchMe, fetchStats, fetchUnread } from '../api';
import type { HealthData, MeData, StatsData } from '../auth/types';

export interface HomeScreenData {
  health: HealthData | null;
  me: MeData | null;
  stats: StatsData | null;
  unread: number | null;
  loading: boolean;
}

const EMPTY: HomeScreenData = { health: null, me: null, stats: null, unread: null, loading: false };

export function useHomeData(token: string | null) {
  const [data, setData] = useState<HomeScreenData>(EMPTY);

  const load = useCallback(async () => {
    setData((prev) => ({ ...prev, loading: true }));
    const [health, me, stats, unread] = await Promise.allSettled([
      fetchHealth(),
      token ? fetchMe(token) : Promise.reject(new Error('no token')),
      token ? fetchStats(token) : Promise.reject(new Error('no token')),
      token ? fetchUnread(token) : Promise.reject(new Error('no token')),
    ]);
    setData({
      health: health.status === 'fulfilled' ? health.value : null,
      me: me.status === 'fulfilled' ? me.value : null,
      stats: stats.status === 'fulfilled' ? stats.value : null,
      unread: unread.status === 'fulfilled' ? unread.value.unread : null,
      loading: false,
    });
  }, [token]);

  useEffect(() => {
    setData(EMPTY);
    if (token) {
      load();
    }
  }, [token, load]);

  return data;
}
