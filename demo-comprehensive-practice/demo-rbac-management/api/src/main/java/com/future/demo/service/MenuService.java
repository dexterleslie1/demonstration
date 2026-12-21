package com.future.demo.service;

import com.future.demo.entity.Menu;

import java.util.List;

public interface MenuService {

    /**
     * 查询菜单列表
     *
     * @return
     */
    List<Menu> list();
}
