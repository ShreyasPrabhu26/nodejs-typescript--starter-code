import * as admin from 'firebase-admin';
import { App } from 'firebase-admin/app';
import { Firestore } from 'firebase-admin/firestore';

/**
 * Firebase configuration and initialization
 * Provides access to Firebase/Firestore services
 */
class FirebaseConfig {
    private static instance: App;
    private static firestoreInstance: Firestore;

    /**
     * Initialize Firebase Admin SDK
     * Should be called once at application startup
     */
    static initialize(): void {
        try {
            if (this.instance) {
                return;
            }

            const projectId = process.env.FIREBASE_PROJECT_ID;

            // Initialize with application default credentials
            this.instance = admin.initializeApp({
                // Use Application Default Credentials (ADC)
                // This will automatically use credentials from the environment
                // when deployed to Google Cloud or when using gcloud CLI locally
                credential: admin.credential.applicationDefault(),
                // Specify the database name and region explicitly to match the Firebase console
                projectId,
            });

            console.log('Firebase initialized successfully');
        } catch (error) {
            console.error('Firebase initialization error:', error);
            throw error;
        }
    }

    /**
     * Get the Firestore database instance
     * @returns Firestore database instance
     */
    static getFirestore(): FirebaseFirestore.Firestore {
        // Return cached instance if it exists
        if (this.firestoreInstance) {
            return this.firestoreInstance;
        }

        // Ensure Firebase app is initialized
        if (!this.instance) {
            this.initialize();
        }

        // Initialize Firestore and apply settings once
        this.firestoreInstance = admin.firestore();

        // Set the database ID explicitly - only called once now
        const settings = {
            databaseId: process.env.FIREBASE_DATABASE_ID
        };
        this.firestoreInstance.settings(settings);

        console.log(`Firestore connected to project: ${admin.app().options.projectId} with database: ${settings.databaseId}`);

        return this.firestoreInstance;
    }
}

export default FirebaseConfig;
