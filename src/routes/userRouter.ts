import { Router } from 'express';
import { handleUserProfile, getUserById, updateUser, deleteUser } from '../controller/userController';
import { asyncHandler } from '../utils/asyncHandler';

const userRouter = Router();

/**
 * POST /users - Create or update user profile
 * Used for handling user profile data from frontend
 */
userRouter.post('/', asyncHandler(handleUserProfile));

/**
 * GET /users/:id - Get user by ID
 */
userRouter.get('/:id', asyncHandler(getUserById));

/**
 * PUT /users/:id - Update user by ID
 */
userRouter.put('/:id', asyncHandler(updateUser));

/**
 * DELETE /users/:id - Delete user by ID
 */
userRouter.delete('/:id', asyncHandler(deleteUser));

export default userRouter;
