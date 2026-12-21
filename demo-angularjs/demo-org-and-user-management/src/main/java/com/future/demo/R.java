package com.future.demo;

import lombok.Data;

/**
 * Api响应类
 */
@Data
public class R {
    private int code;
    private String msg;
    private Object data;
    private Integer totalPages;
    private Integer totalRecords;
    private Integer pageNum;
    private Integer pageSize;

    public static R success(Object data,
                            Integer totalPages,
                            Integer totalRecords,
                            Integer pageNum,
                            Integer pageSize) {
        R r = new R();
        r.setCode(0);
        r.setData(data);
        r.setTotalPages(totalPages);
        r.setTotalRecords(totalRecords);
        r.setPageNum(pageNum);
        r.setPageSize(pageSize);
        return r;
    }

    public static R success(Object data) {
        R r = new R();
        r.setCode(0);
        r.setData(data);
        return r;
    }

    public static R success(String message) {
        R r = new R();
        r.setCode(0);
        r.setMsg(message);
        return r;
    }

    public static R success() {
        return success(null);
    }
    
    public static R error(String message) {
        R r = new R();
        r.setCode(1);
        r.setMsg(message);
        return r;
    }
    
    public static R error(int code, String message) {
        R r = new R();
        r.setCode(code);
        r.setMsg(message);
        return r;
    }
}
