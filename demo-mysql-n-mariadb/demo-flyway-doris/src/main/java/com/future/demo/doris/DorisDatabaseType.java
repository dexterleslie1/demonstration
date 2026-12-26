package com.future.demo.doris;

import org.flywaydb.core.api.ResourceProvider;
import org.flywaydb.core.api.configuration.Configuration;
import org.flywaydb.core.internal.database.base.BaseDatabaseType;
import org.flywaydb.core.internal.database.base.Database;
import org.flywaydb.core.internal.jdbc.JdbcConnectionFactory;
import org.flywaydb.core.internal.jdbc.StatementInterceptor;
import org.flywaydb.core.internal.parser.Parser;
import org.flywaydb.core.internal.parser.ParsingContext;
import org.flywaydb.database.mysql.MySQLParser;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Types;

/**
 * Flyway 8.5 没有官方 Doris 支持。Doris 走 MySQL 协议，但缺少
 * {@code foreign_key_checks}、{@code GET_LOCK} 以及 InnoDB 建表语法，
 * 因此需要优先于 MySQL 的独立 DatabaseType。
 */
public class DorisDatabaseType extends BaseDatabaseType {

    @Override
    public String getName() {
        return "Doris";
    }

    @Override
    public int getNullType() {
        return Types.VARCHAR;
    }

    @Override
    public int getPriority() {
        // 高于默认 MySQL（0），保证 jdbc:mysql URL 先匹配到 Doris 探测逻辑
        return 1;
    }

    @Override
    public boolean handlesJDBCUrl(String url) {
        return url.startsWith("jdbc:mysql:");
    }

    @Override
    public String getDriverClass(String url, ClassLoader classLoader) {
        return "com.mysql.cj.jdbc.Driver";
    }

    @Override
    public boolean handlesDatabaseProductNameAndVersion(String databaseProductName,
                                                        String databaseProductVersion,
                                                        Connection connection) {
        if (databaseProductName == null || !databaseProductName.contains("MySQL")) {
            return false;
        }
        Statement statement = null;
        ResultSet resultSet = null;
        try {
            statement = connection.createStatement();
            resultSet = statement.executeQuery("SELECT @@version_comment");
            if (resultSet.next()) {
                String comment = resultSet.getString(1);
                return comment != null && comment.toLowerCase().contains("doris");
            }
            return false;
        } catch (SQLException e) {
            return false;
        } finally {
            closeQuietly(resultSet);
            closeQuietly(statement);
        }
    }

    @Override
    public Database createDatabase(Configuration configuration,
                                   JdbcConnectionFactory jdbcConnectionFactory,
                                   StatementInterceptor statementInterceptor) {
        return new DorisDatabase(configuration, jdbcConnectionFactory, statementInterceptor);
    }

    @Override
    public Parser createParser(Configuration configuration,
                               ResourceProvider resourceProvider,
                               ParsingContext parsingContext) {
        // Doris SQL 注释、反引号与 MySQL 接近，复用 MySQL 解析器即可拆分迁移脚本
        return new MySQLParser(configuration, parsingContext);
    }

    private static void closeQuietly(AutoCloseable closeable) {
        if (closeable == null) {
            return;
        }
        try {
            closeable.close();
        } catch (Exception ignored) {
            // 探测失败时按“不是 Doris”处理
        }
    }
}
