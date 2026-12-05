export type CraftCategory =
  | 'Weaving'
  | 'Handspun'
  | 'Knitwear'
  | 'Crochet'
  | 'Cross Stitch'
  | 'Embroidery'
  | 'Natural Dye'
  | 'Pattern Notes'
  | (string & {});

export interface GaugeSpec {
  label: string;
  value: string;
}

export interface AuthorProfile {
  name: string;
  role: string;
  avatar?: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  dossierExcerpt: string;
  category: CraftCategory;
  publishedAt: string;
  isoDate: string;
  readTimeMinutes: number;
  author: AuthorProfile;
  coverImage?: string;
  thumbnailImage?: string;
  coverCaption?: string;
  featuredTier: 'lead' | 'featured' | 'dispatch';
  specs: GaugeSpec[];
  tags?: string[];
  butterTip?: string;
  sageCheck?: string;
  markdownBody: string;
}
