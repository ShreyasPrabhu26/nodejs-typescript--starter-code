import express from 'express';
import dotenv from 'dotenv';
import helloWorldRouter from './routes/helloWorldRouter';
import userRouter from './routes/userRouter';
import FirebaseConfig from './config/firebase';

// Load environment variables
dotenv.config();

// Initialize Firebase
FirebaseConfig.initialize();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

// Routes
app.use('/api/hello', helloWorldRouter);
app.use('/api/users', userRouter);

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
