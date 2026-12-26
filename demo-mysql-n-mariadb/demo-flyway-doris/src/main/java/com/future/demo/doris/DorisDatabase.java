package com.future.demo.doris;

import org.flywaydb.core.api.MigrationType;
import org.flywaydb.core.api.configuration.Configuration;
import org.flywaydb.core.internal.database.base.Database;
import org.flywaydb.core.internal.database.base.Table;
import org.flywaydb.core.internal.jdbc.JdbcConnectionFactory;
import org.flywaydb.core.internal.jdbc.StatementInterceptor;
import org.flywaydb.core.internal.util.AbbreviationUtils;

/**
 * Doris 侧的 Flyway Database 实现：历史表使用 Unique Key 模型，而不是 MySQL 的 InnoDB + PRIMARY KEY。
 */
public class DorisDatabase extends Database<DorisConnection> {

    public DorisDatabase(Configuration configuration,
                         JdbcConnectionFactory jdbcConnectionFactory,
                         StatementInterceptor statementInterceptor) {
        super(configuration, jdbcConnectionFactory, statementInterceptor);
    }

    @Override
    protected DorisConnection doGetConnection(java.sql.Connection connection) {
        return new DorisConnection(this, connection);
    }

    @Override
    public void ensureSupported() {
        // Doris JDBC 对外版本号是 5.7.99，这里不做 MySQL 版本门槛校验
    }

    @Override
    public boolean supportsDdlTransactions() {
        return false;
    }

    @Override
    public boolean supportsChangingCurrentSchema() {
        return true;
    }

    @Override
    public String getBooleanTrue() {
        return "1";
    }

    @Override
    public String getBooleanFalse() {
        return "0";
    }

    @Override
    protected String getOpenQuote() {
        return "`";
    }

    @Override
    protected String getCloseQuote() {
        return "`";
    }

    @Override
    public boolean catalogIsSchema() {
        return true;
    }

    @Override
    public String getRawCreateScript(Table table, boolean baseline) {
        String create = "CREATE TABLE " + table + " (\n" +
                "  `installed_rank` INT NOT NULL,\n" +
                "  `version` VARCHAR(50) NULL,\n" +
                "  `description` VARCHAR(200) NOT NULL,\n" +
                "  `type` VARCHAR(20) NOT NULL,\n" +
                "  `script` VARCHAR(1000) NOT NULL,\n" +
                "  `checksum` INT NULL,\n" +
                "  `installed_by` VARCHAR(100) NOT NULL,\n" +
                "  `installed_on` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,\n" +
                "  `execution_time` INT NOT NULL,\n" +
                "  `success` BOOLEAN NOT NULL\n" +
                ")\n" +
                "UNIQUE KEY(`installed_rank`)\n" +
                "DISTRIBUTED BY HASH(`installed_rank`) BUCKETS 1\n" +
                "PROPERTIES (\n" +
                "  \"replication_num\" = \"1\",\n" +
                "  \"enable_unique_key_merge_on_write\" = \"true\"\n" +
                ")";
        if (!baseline) {
            return create + ";";
        }
        // Doris 不走 MySQL 的 CREATE TABLE ... AS SELECT 基线写法，改为建表后再插入基线记录
        return create + ";\n" + getDorisBaselineStatement(table);
    }

    private String getDorisBaselineStatement(Table table) {
        return "INSERT INTO " + table
                + " (`installed_rank`, `version`, `description`, `type`, `script`, `checksum`,"
                + " `installed_by`, `execution_time`, `success`) VALUES ("
                + "1, "
                + "'" + configuration.getBaselineVersion() + "', "
                + "'" + AbbreviationUtils.abbreviateDescription(configuration.getBaselineDescription()) + "', "
                + "'" + MigrationType.BASELINE + "', "
                + "'" + AbbreviationUtils.abbreviateScript(configuration.getBaselineDescription()) + "', "
                + "NULL, "
                + "'" + getInstalledBy() + "', "
                + "0, "
                + getBooleanTrue()
                + ");";
    }
}
