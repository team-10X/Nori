import type { Request, Response } from 'express';
import type { User } from '../users/user.model.js';

export type GraphQLContext = {
  req: Request;
  res: Response;
  // LoginGuard를 지난 요청에만 있다.
  user?: User;
};
