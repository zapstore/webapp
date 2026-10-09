/** One search result row. */
export interface SearchHit {
  ident: string;
  name: string;
  icon: string;
  summary: string;
}

/** One page of the catalog. */
export interface AppList {
  apps: SearchHit[];
  total: number;
  page: number;
  pages: number;
}

export interface Category {
  slug: string;
  count: number;
}

/** The newest release and its APK, when the catalog has one. */
export interface ReleaseFacts {
  version: string;
  count: number;
  sizeLabel: string;
  minAndroid: string;
  certificate: string;
  apkUrl: string;
}

/** A kind-32267 listing plus the release facts joined onto it. */
export interface AppDetail {
  ident: string;
  name: string;
  icon: string;
  summary: string;
  /** Rendered HTML from the listing's markdown description. */
  about: string;
  images: string[];
  repository: string;
  website: string;
  license: string;
  categories: string[];
  arches: string[];
  release: ReleaseFacts | null;
}

/** Who signed the listing: the developer's own key, or the Zapstore indexer. */
export interface Publisher {
  name: string;
  about: string;
  indexed: boolean;
}

export interface ReleaseNote {
  version: string;
  date: number;
  /** Rendered HTML from the release's markdown notes. */
  notes: string;
}

export interface AppComment {
  author: string;
  text: string;
  version: string;
  date: number;
  replies: AppComment[];
}

/** Everything the app page shows beyond the listing itself. */
export interface AppPage extends AppDetail {
  publisher: Publisher;
  certificates: number;
  releases: ReleaseNote[];
  zaps: number;
  comments: AppComment[];
  commentCount: number;
  sources: string[];
  related: SearchHit[];
}
