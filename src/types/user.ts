import { Timestamp } from 'firebase-admin/firestore';

/**
 * User interface representing a user document in Firestore
 */
export interface IUser {
  id?: string;
  email: string;
  name: string;
  picture: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  reputation?: number;
  username?: string;
  profilePicture?: string;
  userStatsId?: any; // DocumentReference in practice
}

/**
 * User creation data type (omits system-generated fields)
 */
export type UserCreateData = Omit<IUser, 'id' | 'createdAt' | 'updatedAt'>;

/**
 * User update data type (all fields optional except id)
 */
export type UserUpdateData = Partial<Omit<IUser, 'id'>>;
