-- GhostShift Database Schema

-- Users table for authentication and impact signaling
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'engineer',
    impact_score INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Missions table for digital inefficiencies
CREATE TABLE IF NOT EXISTS missions (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    difficulty VARCHAR(20) DEFAULT 'Medium',
    reward_points INT DEFAULT 100,
    status VARCHAR(20) DEFAULT 'open',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Repairs table for submissions
CREATE TABLE IF NOT EXISTS repairs (
    id SERIAL PRIMARY KEY,
    mission_id INT REFERENCES missions(id),
    user_id INT REFERENCES users(id),
    submission_url TEXT,
    description TEXT,
    status VARCHAR(20) DEFAULT 'pending', -- pending, verified, rejected
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Initial Mock Missions
INSERT INTO missions (title, description, difficulty, reward_points) VALUES
('Optimize Slow API Endpoint', 'The /api/v1/data endpoint is taking > 2s to respond. Identify the bottleneck and optimize the database query.', 'Hard', 500),
('Fix Accessibility in Login Form', 'The login form lacks ARIA labels and keyboard navigation support.', 'Easy', 150),
('Patch SQL Injection Vulnerability', 'A potential SQL injection point was found in the search component. Implement parameterized queries.', 'Medium', 350);
