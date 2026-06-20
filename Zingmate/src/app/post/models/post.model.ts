import { UserSummary } from '../../users/user.service';

export type ReactionType = 'LIKE' | 'LOVE' | 'HAHA' | 'WOW' | 'SAD' | 'ANGRY';
export type Visibility = 'PUBLIC' | 'FRIENDS' | 'PRIVATE';

export interface Post {
  id: string;
  user: UserSummary;
  text: string;
  imageUrl?: string | null;
  videoUrl?: string | null;
  ago: string;
  createdAt: string;
  visibility: Visibility;
  originalPost?: Post;
  reactionCounts: { [key in ReactionType]: number };
  myReaction?: ReactionType | null;
  reactors: { [key in ReactionType]?: UserSummary[] };
  comments: Comment[];
  commentCount: number;
  shareCount: number;
  taggedUsers?: UserSummary[];
  hashtags?: string[];
}

export interface Comment {
  id: string;
  user: UserSummary;
  text: string;
  ago: string;
  edited?: boolean;
  parentCommentId?: string | null;
  replies?: Comment[];
  showReplies?: boolean;
}

export interface PostRequest {
  text: string;
  visibility: Visibility;
  originalPostId?: string;
  taggedUserHandles?: string[];
  hashtags?: string[];
}

export interface CommentRequest {
  text: string;
  parentCommentId?: string | null;
}

export interface ReactionRequest {
  type: ReactionType | null;
}

export interface ApiResponse<T> {
  timestamp: string;
  message: string;
  data: T;
  status: 'OK' | 'ERROR';
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface ErrorResponse {
  success: false;
  message: string;
  errors?: string[];
}

export type { UserSummary };
