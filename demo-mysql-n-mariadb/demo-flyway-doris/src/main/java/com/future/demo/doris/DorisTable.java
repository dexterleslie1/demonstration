package com.future.demo.doris;

import org.flywaydb.core.internal.database.base.Table;
import org.flywaydb.core.internal.jdbc.JdbcTemplate;

import java.sql.SQLException;

public class DorisTable extends Table<DorisDatabase, DorisSchema> {

    public DorisTable(JdbcTemplate jdbcTemplate, DorisDatabase database, DorisSchema schema, String name) {
        super(jdbcTemplate, database, schema, name);
    }

    @Override
    protected void doDrop() throws SQLException {
        jdbcTemplate.execute("DROP TABLE " + database.quote(schema.getName(), name));
    }

    @Override
    protected boolean doExists() throws SQLException {
        return exists(schema, null, name);
    }

    @Override
    protected void doLock() throws SQLException {
        // Doris 没有 MySQL GET_LOCK / SELECT ... FOR UPDATE 这套锁语义，演示环境单进程迁移无需表锁
    }
}
