import { ReactionType } from "./post.model";

export interface ReactionRequest {
  type: ReactionType;
}

export interface Reaction {
  id: string;
  postId: string;
  userId: string;
  type: ReactionType;
}