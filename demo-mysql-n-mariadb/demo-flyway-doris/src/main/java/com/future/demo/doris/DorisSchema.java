package com.future.demo.doris;

import org.flywaydb.core.internal.database.base.Schema;
import org.flywaydb.core.internal.database.base.Table;
import org.flywaydb.core.internal.jdbc.JdbcTemplate;

import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

public class DorisSchema extends Schema<DorisDatabase, DorisTable> {

    public DorisSchema(JdbcTemplate jdbcTemplate, DorisDatabase database, String name) {
        super(jdbcTemplate, database, name);
    }

    @Override
    protected boolean doExists() throws SQLException {
        return jdbcTemplate.queryForInt(
                "SELECT COUNT(1) FROM information_schema.schemata WHERE schema_name=?", name) > 0;
    }

    @Override
    protected boolean doEmpty() throws SQLException {
        return jdbcTemplate.queryForInt(
                "SELECT COUNT(1) FROM information_schema.tables WHERE table_schema=?", name) == 0;
    }

    @Override
    protected void doCreate() throws SQLException {
        jdbcTemplate.execute("CREATE DATABASE " + database.quote(name));
    }

    @Override
    protected void doDrop() throws SQLException {
        jdbcTemplate.execute("DROP DATABASE " + database.quote(name));
    }

    @Override
    protected void doClean() throws SQLException {
        List<String> viewNames = jdbcTemplate.queryForStringList(
                "SELECT table_name FROM information_schema.views WHERE table_schema=?", name);
        for (String viewName : viewNames) {
            jdbcTemplate.execute("DROP VIEW " + database.quote(name, viewName));
        }
        for (Table table : allTables()) {
            table.drop();
        }
    }

    @Override
    protected DorisTable[] doAllTables() throws SQLException {
        List<String> tableNames = jdbcTemplate.queryForStringList(
                "SELECT table_name FROM information_schema.tables WHERE table_schema=?"
                        + " AND table_type = 'BASE TABLE'", name);
        List<DorisTable> tables = new ArrayList<DorisTable>(tableNames.size());
        for (String tableName : tableNames) {
            tables.add(new DorisTable(jdbcTemplate, database, this, tableName));
        }
        return tables.toArray(new DorisTable[0]);
    }

    @Override
    public Table getTable(String tableName) {
        return new DorisTable(jdbcTemplate, database, this, tableName);
    }
}
