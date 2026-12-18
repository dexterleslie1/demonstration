# 用于从源代码编译openresty docker镜像
FROM debian:bullseye AS builder

RUN rm -f /etc/localtime && cp /usr/share/zoneinfo/Asia/Shanghai /etc/localtime

# bullseye 官方源部分包 404，改用归档源
RUN sed -i \
        -e 's|http://deb.debian.org/debian|http://archive.debian.org/debian|g' \
        -e 's|http://security.debian.org/debian-security|http://archive.debian.org/debian-security|g' \
        /etc/apt/sources.list \
    && echo 'Acquire::Check-Valid-Until "false";' > /etc/apt/apt.conf.d/99no-check-valid-until

RUN apt update
# ModSecurity 编译依赖已暂时去掉：git ca-certificates autoconf automake libtool pkg-config
# libcurl4-openssl-dev libxml2-dev libyajl-dev libgeoip-dev liblmdb-dev flex bison
RUN apt install make libreadline-dev libpcre3-dev libssl-dev zlib1g-dev gcc g++ perl wget -y
# debian:bullseye报告make已经存在，centOS8不会报告这个错误
# RUN ln -s /usr/bin/make /usr/bin/gmake

ARG varNaxsiVersion=1.3
ARG varOpenrestyVersion=1.19.9.1
# ARG varModsecurityVersion=v3.0.12
# ARG varModsecurityNginxVersion=v1.0.3

RUN cd /tmp && wget https://fut001.oss-cn-hangzhou.aliyuncs.com/nginx/naxsi-$varNaxsiVersion.tar.gz
RUN cd /tmp && wget https://fut001.oss-cn-hangzhou.aliyuncs.com/nginx/openresty-$varOpenrestyVersion.tar.gz

# 从 GitHub 拉取 ModSecurity 与 nginx connector（暂时注释）
# RUN cd /tmp && git clone -b $varModsecurityVersion --depth 1 https://github.com/owasp-modsecurity/ModSecurity.git
# RUN cd /tmp/ModSecurity && git submodule update --init --recursive
# RUN cd /tmp && git clone -b $varModsecurityNginxVersion --depth 1 https://github.com/owasp-modsecurity/ModSecurity-nginx.git

RUN rm -rf /usr/local/openresty
RUN rm -rf /usr/local/openresty.tar
RUN cd /tmp && rm -rf openresty-$varOpenrestyVersion && tar -xzf openresty-$varOpenrestyVersion.tar.gz
RUN cd /tmp && rm -rf naxsi-$varNaxsiVersion && tar -xzf naxsi-$varNaxsiVersion.tar.gz

# 编译安装 libmodsecurity（暂时注释）
# RUN cd /tmp/ModSecurity && ./build.sh
# RUN cd /tmp/ModSecurity && ./configure --prefix=/usr/local/modsecurity
# RUN cd /tmp/ModSecurity && make -j$(nproc) && make install

# https://github.com/knyar/nginx-lua-prometheus/issues/67
# --with-http_stub_status_module为了lua脚本支持读取ngx.var.connections_reading变量
# 否则nginx-lua-prometheus插件不能正常运行
# ModSecurity 相关已暂时去掉：PKG_CONFIG_PATH、--add-module=/tmp/ModSecurity-nginx
RUN cd /tmp/openresty-$varOpenrestyVersion \
    && ./configure \
        --add-module=/tmp/naxsi-$varNaxsiVersion/naxsi_src \
        --with-http_stub_status_module \
        --with-http_v2_module
RUN cd /tmp/openresty-$varOpenrestyVersion && gmake -j$(nproc) && gmake install

RUN cp /tmp/naxsi-$varNaxsiVersion/naxsi_config/naxsi_core.rules /usr/local/openresty/nginx/conf
# RUN mkdir -p /usr/local/modsecurity/etc \
#     && cp /tmp/ModSecurity/modsecurity.conf-recommended /usr/local/modsecurity/etc/modsecurity.conf \
#     && cp /tmp/ModSecurity/unicode.mapping /usr/local/modsecurity/etc/unicode.mapping

RUN cd /usr/local && tar -czf openresty.tar openresty

FROM debian:bullseye

COPY --from=builder /usr/local/openresty.tar /usr/local
# COPY --from=builder /usr/local/modsecurity /usr/local/modsecurity

RUN cd /usr/local && tar -xvzf openresty.tar

RUN rm -f openresty.tar

# 支持日志通过docker compose logs查看
RUN ln -sf /dev/stdout /usr/local/openresty/nginx/logs/access.log
RUN ln -sf /dev/stderr /usr/local/openresty/nginx/logs/error.log

# bullseye 官方源部分包 404，改用归档源
RUN sed -i \
        -e 's|http://deb.debian.org/debian|http://archive.debian.org/debian|g' \
        -e 's|http://security.debian.org/debian-security|http://archive.debian.org/debian-security|g' \
        /etc/apt/sources.list \
    && echo 'Acquire::Check-Valid-Until "false";' > /etc/apt/apt.conf.d/99no-check-valid-until

RUN apt update
RUN apt install vim -y
# run apt install logrotate -y
# run apt install systemd -y
# run systemctl enable cron
# run systemctl restart cron
# add logrotate.conf /etc/logrotate.d/openresty
# run chmod 0644 /etc/logrotate.d/openresty

# 否则报告error while loading shared libraries: libssl.so.1.1: cannot open shared object file: No such file or directory错误
# ModSecurity 运行时依赖已暂时去掉：libcurl4 libxml2 libyajl2 libgeoip1 liblmdb0
RUN apt install openssl -y

# ENV LD_LIBRARY_PATH=/usr/local/modsecurity/lib

CMD /usr/local/openresty/nginx/sbin/nginx -c /usr/local/openresty/nginx/conf/nginx.conf  -g "daemon off;"
