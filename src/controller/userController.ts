import { Request, Response } from 'express';
import User from '../models/User';
import { userSchema, userUpdateSchema } from '../zod/userSchema';

/**
 * Handle user profile creation or update
 * @param req Express request
 * @param res Express response
 */
export const handleUserProfile = async (req: Request, res: Response) => {
  try {
    const validationResult = userSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        issues: validationResult.error.issues
      });
    }
    
    const userData = validationResult.data;
    // Use the save method which efficiently handles both create and update
    const user = await User.save(userData);
    
    return res.status(200).json({
      success: true,
      data: user,
      message: 'User profile processed successfully'
    });
  } catch (error) {
    console.error('Error handling user profile:', error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
};

/**
 * Get user by ID
 * @param req Express request
 * @param res Express response
 */
export const getUserById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }
    
    const user = await User.findById(id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: `User with ID ${id} not found`
      });
    }
    
    return res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Error getting user by ID:', error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
};

/**
 * Update user by ID
 * @param req Express request
 * @param res Express response
 */
export const updateUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }
    
    const validationResult = userUpdateSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        issues: validationResult.error.issues
      });
    }
    
    const updateData = validationResult.data;
    
    // Check if there's anything to update
    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No update data provided'
      });
    }
    
    const updatedUser = await User.update(id, updateData);
    
    return res.status(200).json({
      success: true,
      data: updatedUser,
      message: 'User updated successfully'
    });
  } catch (error) {
    console.error('Error updating user:', error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
};

/**
 * Delete user by ID
 * @param req Express request
 * @param res Express response
 */
export const deleteUser = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }
    
    await User.delete(id);
    
    return res.status(200).json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
};
