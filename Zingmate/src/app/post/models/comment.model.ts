import { UserSummary } from './post.model';

export interface Comment {
  id: string;
  user: UserSummary;
  text: string;
  ago: string;
}

export interface CreateCommentRequest {
  text: string;
}