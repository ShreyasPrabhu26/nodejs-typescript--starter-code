import { DocumentReference, Timestamp, FieldValue } from 'firebase-admin/firestore';
import FirebaseConfig from '../config/firebase';
import { IUser, UserCreateData, UserUpdateData } from '../types/user';

// In-memory cache for frequently accessed users
interface UserCache {
    user: IUser;
    timestamp: number;
}


/**
 * User model for handling Firestore operations related to users
 */
class User {
    private static readonly collectionName = 'users';
    private static readonly db = FirebaseConfig.getFirestore();
    private static readonly collection = User.db.collection(User.collectionName);

    // Cache configuration
    private static readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes cache TTL
    private static userCache: Map<string, UserCache> = new Map();
    private static emailToIdCache: Map<string, string> = new Map();


    /**
     * Get a document reference to a user
     * @param id User document ID
     * @returns Firestore DocumentReference for the user
     */
    static getReference(id: string): DocumentReference {
        return User.collection.doc(id);
    }

    /**
     * Find a user by ID
     * @param id User ID
     * @param skipCache Whether to skip the cache and force a database read
     * @returns User object or null if not found
     */
    static async findById(id: string, skipCache = false): Promise<IUser | null> {
        try {
            // Check cache first if not skipping cache
            if (!skipCache) {
                const cachedUser = this.userCache.get(id);
                if (cachedUser && (Date.now() - cachedUser.timestamp) < this.CACHE_TTL) {
                    return cachedUser.user;
                }
            }

            // Cache miss or skip cache, fetch from database
            const doc = await User.collection.doc(id).get();

            if (!doc.exists) {
                return null;
            }

            const user = { id: doc.id, ...doc.data() } as IUser;

            // Update cache
            this.userCache.set(id, {
                user,
                timestamp: Date.now()
            });

            // Also update email to ID cache
            if (user.email) {
                this.emailToIdCache.set(user.email, id);
            }

            return user;
        } catch (error) {
            console.error('Error finding user by ID:', error);
            throw error;
        }
    }

    /**
     * Find a user by email
     * @param email User email
     * @param skipCache Whether to skip the cache and force a database read
     * @returns User object or null if not found
     */
    static async findByEmail(email: string, skipCache = false): Promise<IUser | null> {
        try {
            // Check email to ID cache first if not skipping cache
            if (!skipCache && this.emailToIdCache.has(email)) {
                const userId = this.emailToIdCache.get(email);
                if (userId) {
                    return this.findById(userId, false); // Use ID cache
                }
            }

            // Cache miss or skip cache, fetch from database
            const snapshot = await User.collection
                .where('email', '==', email)
                .limit(1)
                .get();

            if (snapshot.empty) {
                return null;
            }

            const doc = snapshot.docs[0];
            const user = { id: doc.id, ...doc.data() } as IUser;

            // Update caches
            this.userCache.set(doc.id, {
                user,
                timestamp: Date.now()
            });
            this.emailToIdCache.set(email, doc.id);

            return user;
        } catch (error) {
            console.error('Error finding user by email:', error);
            throw error;
        }
    }

    /**
     * Create a new user
     * @param data User data without ID, createdAt, and updatedAt
     * @param skipExistenceCheck Whether to skip checking if a user with the same email already exists
     * @returns Created user object with ID
     */
    static async create(data: UserCreateData, skipExistenceCheck = false): Promise<IUser> {
        try {
            // Check if user with this email already exists if not skipping check
            if (!skipExistenceCheck) {
                const existingUser = await this.findByEmail(data.email, true);
                if (existingUser) {
                    throw new Error(`User with email ${data.email} already exists`);
                }
            }
            
            // Use server timestamp for consistency
            const newUser: Omit<IUser, 'id'> = {
                ...data,
                createdAt: FieldValue.serverTimestamp() as unknown as Timestamp,
                updatedAt: FieldValue.serverTimestamp() as unknown as Timestamp,
                reputation: data.reputation || 0
            };
            
            // Use a transaction to ensure atomic operations
            const docRef = await User.db.runTransaction(async (transaction) => {
                // Use auto-generated ID
                const userDocRef = User.collection.doc();
                transaction.set(userDocRef, newUser);
                return userDocRef;
            });

            // Get the created document with actual server timestamps
            const createdDoc = await docRef.get();
            if (!createdDoc.exists) {
                throw new Error('User document was not created properly');
            }

            const createdUser = { id: docRef.id, ...createdDoc.data() } as IUser;

            // Update cache
            this.userCache.set(docRef.id, {
                user: createdUser,
                timestamp: Date.now()
            });
            this.emailToIdCache.set(data.email, docRef.id);

            return createdUser;
        } catch (error) {
            console.error('Error creating user:', error);
            throw error;
        }
    }

    /**
     * Update an existing user
     * @param id User ID
     * @param data Partial user data to update
     * @param skipExistenceCheck Whether to skip checking if the user exists (use when caller has already verified)
     * @returns Updated user object
     */
    static async update(id: string, data: UserUpdateData, skipExistenceCheck = false): Promise<IUser> {
        try {
            const updatedData = {
                ...data,
                updatedAt: FieldValue.serverTimestamp()
            };

            // Check if document exists first - use cache for performance
            if (!skipExistenceCheck) {
                const existingUser = await this.findById(id);
                if (!existingUser) {
                    console.error(`User document with ID ${id} does not exist before update`);
                    throw new Error(`User with id ${id} not found for update`);
                }
            }

            // Use a transaction for the update
            const docRef = User.collection.doc(id);
            await User.db.runTransaction(async (transaction) => {
                transaction.update(docRef, updatedData);
            });

            // Get the updated document to return
            const updatedDoc = await docRef.get();
            if (!updatedDoc.exists) {
                throw new Error(`User with id ${id} not found after update`);
            }

            const updatedUser = { id: updatedDoc.id, ...updatedDoc.data() } as IUser;

            // Update cache
            this.userCache.set(id, {
                user: updatedUser,
                timestamp: Date.now()
            });
            if (updatedUser.email) {
                this.emailToIdCache.set(updatedUser.email, id);
            }

            return updatedUser;
        } catch (error) {
            console.error('Error updating user:', error);
            throw error;
        }
    }

    /**
     * Delete a user
     * @param id User ID
     * @returns True if deletion was successful
     */
    static async delete(id: string): Promise<boolean> {
        try {
            // Get user before deletion to access email for cache invalidation
            const user = await this.findById(id);
            if (!user) {
                throw new Error(`User with ID ${id} not found`);
            }

            const docRef = User.collection.doc(id);
            await docRef.delete();

            // Invalidate cache
            this.userCache.delete(id);
            if (user.email) {
                this.emailToIdCache.delete(user.email);
            }

            return true;
        } catch (error) {
            console.error('Error deleting user:', error);
            throw error;
        }
    }


    /**
     * Save a user (create new or update existing)
     * @param userData User data to save
     * @returns The saved user document
     */
    static async save(
        userData: Partial<IUser> & { email: string }
    ): Promise<IUser> {
        try {
            const existingUser = await User.findByEmail(userData.email);

            if (existingUser) {
                // Pass true to skipExistenceCheck since we already confirmed the user exists
                return User.update(existingUser.id as string, userData, true);
            } else {
                // Pass true to skipExistenceCheck since we already confirmed the user doesn't exist
                return User.create(userData as UserCreateData, true);
            }
        } catch (error) {
            console.error('Error saving user:', error);
            throw error;
        }
    }

    /**
     * Clear the in-memory cache
     * Useful for testing or when memory usage needs to be reduced
     */
    static clearCache(): void {
        this.userCache.clear();
        this.emailToIdCache.clear();
    }
}

export default User;
