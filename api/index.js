import app from '../server/app.js';
import { connectDatabase } from '../server/config/db.js';

let connection;

export default async function handler(request, response) {
  try {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      throw new Error('JWT_SECRET must be configured with at least 32 characters.');
    }
    connection ??= connectDatabase();
    await connection;
    return app(request, response);
  } catch (error) {
    connection = undefined;
    console.error('Unable to connect to the configured MongoDB database:', error.message);
    return response.status(503).json({
      success: false,
      error: { message: 'Database connection unavailable.' }
    });
  }
}
