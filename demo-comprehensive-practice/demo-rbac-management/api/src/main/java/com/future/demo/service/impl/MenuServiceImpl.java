package com.future.demo.service.impl;

import com.future.demo.entity.Menu;
import com.future.demo.mapper.MenuMapper;
import com.future.demo.service.MenuService;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;
import java.util.List;

@Service
public class MenuServiceImpl implements MenuService {

    @Resource
    MenuMapper menuMapper;

    @Override
    public List<Menu> list() {
        return menuMapper.selectList(null);
    }
}
