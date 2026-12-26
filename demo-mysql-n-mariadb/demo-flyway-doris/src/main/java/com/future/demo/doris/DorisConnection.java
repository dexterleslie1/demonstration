package com.future.demo.doris;

import org.flywaydb.core.internal.database.base.Connection;
import org.flywaydb.core.internal.database.base.Schema;
import org.flywaydb.core.internal.util.StringUtils;

import java.sql.SQLException;

/**
 * 不读取 MySQL 专有会话变量，避免 {@code SELECT @@foreign_key_checks} 在 Doris 上失败。
 */
public class DorisConnection extends Connection<DorisDatabase> {

    public DorisConnection(DorisDatabase database, java.sql.Connection connection) {
        super(database, connection);
    }

    @Override
    protected String getCurrentSchemaNameOrSearchPath() throws SQLException {
        return jdbcTemplate.queryForString("SELECT DATABASE()");
    }

    @Override
    public void doChangeCurrentSchemaOrSearchPathTo(String schema) throws SQLException {
        if (StringUtils.hasLength(schema)) {
            jdbcTemplate.getConnection().setCatalog(schema);
        }
    }

    @Override
    public Schema getSchema(String name) {
        return new DorisSchema(jdbcTemplate, database, name);
    }
}
