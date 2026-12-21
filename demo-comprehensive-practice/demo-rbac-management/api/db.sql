CREATE TABLE IF NOT EXISTS `menu`(
 id             BIGINT NOT NULL PRIMARY KEY AUTO_INCREMENT COMMENT '菜单id',
 parent_id		BIGINT NOT NULL DEFAULT 0 COMMENT '上级菜单id',
 `name`		    VARCHAR(64) NOT NULL COMMENT '菜单名称',
 order_num		INT NOT NULL DEFAULT 1 COMMENT '菜单显示顺序',
 icon           VARCHAR(16) NOT NULL DEFAULT 'el-icon-menu' COMMENT '菜单图标',
 create_time	DATETIME NOT NULL DEFAULT CURRENT_TIME() COMMENT '创建时间'
) ENGINE=INNODB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 顶级菜单
INSERT INTO `menu`(id,parent_id,`name`,order_num) VALUES(1,0,'系统管理',1);
INSERT INTO `menu`(id,parent_id,`name`,order_num) VALUES(2,0,'系统监控',2);
INSERT INTO `menu`(id,parent_id,`name`,order_num) VALUES(3,0,'演示模块',3);

-- 系统管理下的子菜单
INSERT INTO `menu`(parent_id,`name`,order_num) VALUES(1,'菜单管理',1);
INSERT INTO `menu`(parent_id,`name`,order_num) VALUES(1,'角色管理',2);

-- 系统监控下的子菜单
INSERT INTO `menu`(parent_id,`name`,order_num) VALUES(2,'在线用户',1);
INSERT INTO `menu`(parent_id,`name`,order_num) VALUES(2,'缓存管理',2);

-- 演示模块下的子菜单
INSERT INTO `menu`(parent_id,`name`,order_num) VALUES(3,'菜单1',1);
INSERT INTO `menu`(parent_id,`name`,order_num) VALUES(3,'菜单2',2);
