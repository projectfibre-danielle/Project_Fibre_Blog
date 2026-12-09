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

export interface BlogVideoData {
  id: string;
  embedUrl: string;
  contentUrl: string;
  thumbnailUrl: string[];
  title: string;
  description: string;
  uploadDate: string;
  duration?: string;
  isInlineInMarkdown: boolean;
}

export interface BlogFaqItem {
  question: string;
  answer: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  dossierExcerpt: string;
  quickAnswer?: string;
  category: CraftCategory;
  publishedDate: string;
  updatedDate?: string;
  publishedAt: string;
  isoDate: string;
  updatedIsoDate?: string;
  readTimeMinutes: number;
  author: AuthorProfile;
  coverImage?: string;
  thumbnailImage?: string;
  coverCaption?: string;
  featuredTier: 'lead' | 'featured' | 'dispatch';
  specs: GaugeSpec[];
  tags?: string[];
  video?: BlogVideoData;
  faqs?: BlogFaqItem[];
  butterTip?: string;
  sageCheck?: string;
  markdownBody: string;
}
