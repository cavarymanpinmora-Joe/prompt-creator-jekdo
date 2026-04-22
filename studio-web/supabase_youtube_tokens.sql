-- Run this in Supabase SQL Editor (https://supabase.com/dashboard → SQL Editor)
-- สร้างตาราง youtube_tokens สำหรับเก็บ OAuth tokens ของแต่ละ user

CREATE TABLE IF NOT EXISTS youtube_tokens (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    access_token TEXT NOT NULL,
    refresh_token TEXT,
    expires_at TIMESTAMPTZ,
    scope TEXT DEFAULT '',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- เปิด RLS (Row Level Security)
ALTER TABLE youtube_tokens ENABLE ROW LEVEL SECURITY;

-- Policy: ให้ user อ่าน/เขียนได้เฉพาะ row ของตัวเอง
CREATE POLICY "Users can manage own youtube tokens"
    ON youtube_tokens
    FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);
