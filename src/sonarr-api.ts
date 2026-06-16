import type { HomeAssistant } from './ha-types.js';
import type { Series, QualityProfile, RootFolder, MonitorScope } from './types.js';

interface GetSeriesOptions {
  filter?: string;
  sort?: string;
  search?: string;
}

export async function getSeries(
  hass: HomeAssistant,
  entryId: string,
  options: GetSeriesOptions = {}
): Promise<Series[]> {
  const msg: Record<string, unknown> = {
    type: 'sonarr_hacs/get_series',
    entry_id: entryId,
  };
  if (options.filter && options.filter !== 'all') msg['filter'] = options.filter;
  if (options.sort) msg['sort'] = options.sort;
  if (options.search) msg['search'] = options.search;
  const resp = await hass.connection.sendMessagePromise<{ series: Series[] }>(msg);
  return resp.series;
}

export async function searchSeries(
  hass: HomeAssistant,
  entryId: string,
  term: string
): Promise<Series[]> {
  const resp = await hass.connection.sendMessagePromise<{ results: Series[] }>({
    type: 'sonarr_hacs/search_series',
    entry_id: entryId,
    term,
  });
  return resp.results.map(s => {
    const inLibrary = (s.id ?? 0) > 0;
    return { ...s, inLibrary, id: inLibrary ? s.id : -(s.tvdbId ?? 0) };
  });
}

export async function getConfig(
  hass: HomeAssistant,
  entryId: string
): Promise<{ quality_profiles: QualityProfile[]; root_folders: RootFolder[] }> {
  return hass.connection.sendMessagePromise({
    type: 'sonarr_hacs/get_config',
    entry_id: entryId,
  });
}

export async function addSeries(
  hass: HomeAssistant,
  entryId: string,
  series: Series,
  qualityProfileId: number,
  rootFolder: string,
  monitor: MonitorScope,
  monitored = true
): Promise<void> {
  await hass.callService('sonarr_hacs', 'add_series', {
    entry_id: entryId,
    tvdb_id: series.tvdbId,
    title: series.title,
    quality_profile_id: qualityProfileId,
    root_folder: rootFolder,
    monitor,
    monitored,
  });
}

export async function deleteSeries(
  hass: HomeAssistant,
  entryId: string,
  seriesId: number,
  deleteFiles = false
): Promise<void> {
  await hass.callService('sonarr_hacs', 'delete_series', {
    entry_id: entryId,
    series_id: seriesId,
    delete_files: deleteFiles,
  });
}

export async function toggleMonitored(
  hass: HomeAssistant,
  entryId: string,
  seriesId: number,
  monitored: boolean,
  seasonNumber?: number
): Promise<void> {
  const data: Record<string, unknown> = {
    entry_id: entryId,
    series_id: seriesId,
    monitored,
  };
  if (seasonNumber !== undefined) data['season_number'] = seasonNumber;
  await hass.callService('sonarr_hacs', 'toggle_monitored', data);
}

export async function triggerSearch(
  hass: HomeAssistant,
  entryId: string,
  seriesId: number,
  seasonNumber?: number
): Promise<void> {
  const data: Record<string, unknown> = {
    entry_id: entryId,
    series_id: seriesId,
  };
  if (seasonNumber !== undefined) data['season_number'] = seasonNumber;
  await hass.callService('sonarr_hacs', 'trigger_search', data);
}
