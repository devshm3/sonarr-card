export interface SeasonStatistics {
  episodeCount: number;
  episodeFileCount: number;
  totalEpisodeCount: number;
  sizeOnDisk: number;
  percentOfEpisodes: number;
}

export interface Season {
  seasonNumber: number;
  monitored: boolean;
  statistics?: SeasonStatistics;
}

export interface SeriesStatistics {
  seasonCount: number;
  episodeCount: number;
  episodeFileCount: number;
  totalEpisodeCount: number;
  sizeOnDisk: number;
  percentOfEpisodes: number;
}

export interface Series {
  id: number;
  tvdbId: number;
  title: string;
  year: number;
  overview: string;
  network?: string;
  status?: string;
  genres?: string[];
  ratings?: { value: number; votes: number };
  images: Array<{ coverType: string; remoteUrl: string }>;
  monitored: boolean;
  added: string;
  statistics?: SeriesStatistics;
  seasons: Season[];
  qualityProfileId?: number;
  inLibrary?: boolean;
  inQueue?: boolean;
  missingCount?: number;
  available?: boolean;
  queueItem?: {
    size: number;
    sizeleft: number;
    timeleft?: string;
    status: string;
    episodes: number;
  };
}

export interface QualityProfile {
  id: number;
  name: string;
}

export interface RootFolder {
  path: string;
  freeSpace: number;
}

export type MonitorScope =
  | 'all' | 'future' | 'missing' | 'existing'
  | 'firstSeason' | 'latestSeason' | 'none';

export interface CardConfig {
  entry_id: string;
  columns?: number;
  default_sort?: 'title' | 'added' | 'year' | 'status';
  default_filter?: string;
  show_status_badges?: boolean;
  poster_radius?: number;
  card_title?: string;
  page_size?: number;
  show_quality?: boolean;
  show_file_info?: boolean;
  show_filter_counts?: boolean;
  show_refresh_button?: boolean;
  appearance?: 'glass' | 'material';
}
