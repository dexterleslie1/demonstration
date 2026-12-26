-- 版本化迁移：创建 user 表
-- Doris 使用 Unique Key 模型，不支持 MySQL 的 PRIMARY KEY / TIMESTAMP 写法；AUTO_INCREMENT 须为 BIGINT
CREATE TABLE IF NOT EXISTS `user` (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    created_at DATETIME NULL DEFAULT CURRENT_TIMESTAMP
)
UNIQUE KEY(id)
DISTRIBUTED BY HASH(id) BUCKETS 1
PROPERTIES (
    "replication_num" = "1",
    "enable_unique_key_merge_on_write" = "true"
);
