-- 给 files 表添加 created_by 字段
-- 用于记录文件创建者

-- 添加 created_by 字段，允许为空（兼容历史数据）
ALTER TABLE files
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id);

-- 为新字段添加索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_files_created_by ON files(created_by);

-- 添加注释
COMMENT ON COLUMN files.created_by IS '文件创建者的用户ID';
