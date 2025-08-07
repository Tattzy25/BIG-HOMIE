import { neon } from '@neondatabase/serverless';

export async function getData() {
  try {
    const sql = neon(process.env.DATABASE_URL!);
    const result = await sql`SELECT NOW()`;
    
    return {
      success: true,
      message: "Database connection successful",
      data: {
        currentTime: result[0].now,
        timestamp: new Date().toISOString()
      }
    };
  } catch (error) {
    console.error("Database error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown database error",
      message: "Failed to connect to database"
    };
  }
}